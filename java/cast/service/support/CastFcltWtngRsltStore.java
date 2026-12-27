package aoms.pm.cast.service.support;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import aoms.pm.cast.domains.chkn.ChknWtngSecBuilder;
import aoms.pm.cast.domains.dsbd.DepQueueDay;
import aoms.pm.cast.domains.dsbd.DepWtngSecBuilder;
import aoms.pm.cast.domains.wtng.FcltWtngDay;
import aoms.pm.cast.domains.wtng.FcltWtngSec;
import aoms.pm.cast.dto.FcltWtngRsltDto;
import aoms.pm.cast.dto.SmltStngDto;
import aoms.pm.cast.enums.FcltType;
import aoms.pm.cast.enums.TerminalKind;
import aoms.pm.cast.mapper.CastFcltWtngRsltMapper;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * @Classname : CastFcltWtngRsltStore.java
 * @Description : 체크인 · 출국장 10분 대기 결과 공통 조회 / 계산 / 저장
 *
 * @Copyright (c) 인천국제공항 통합정보시스템 아시아나IDT 컨소시엄 All right reserved.
 * <pre>
 * -----------------------------------------------------------------------------------
 * Modification Information
 * -----------------------------------------------------------------------------------
 * 수정일 / 수정자 / 수정내용
 * 2026. 10. 24. / 노세찬 / 최초작성
 * -----------------------------------------------------------------------------------
 *
 * </pre>
 */
@Slf4j
@Component
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CastFcltWtngRsltStore {
	private static final String YMD_FORMAT = "yyyyMMdd";
	private static final List<FcltType> FCLT_TYPE_LIST = List.of(FcltType.CHKN, FcltType.DEP, FcltType.SC);
	// 행당 바인드 20개 — Oracle 바인드 상한(65535) 아래로 나눈다
	private static final int INSERT_CHUNK_SIZE = 500;

	private final CastFcltWtngRsltMapper castFcltWtngRsltMapper;
	private final CastSmltReader castSmltReader;
	private final CastChknQueueCalculator castChknQueueCalculator;
	private final CastDepQueueCalculator castDepQueueCalculator;
	private final CastCgnGradeReader castCgnGradeReader;

	/**
	 * 원천 수신 실행 · 모델의 체크인 / 출국장 10분 대기 결과를 저장 단위(터미널 · 시설유형)마다 한 번 만든다.
	 * 계산 · DB 실패는 호출자에게 전파하며 원천 저장과 모든 대기 결과를 함께 롤백한다.
	 */
	@Transactional(rollbackFor = Exception.class)
	public void saveFcltWtngRslt(String smltId, int smltMdlSn, String loginIpAddr) {
		SmltStngDto smltStng = castSmltReader.retrieveSmltStngByModel(smltId, smltMdlSn);

		for (TerminalKind tmnlId : TerminalKind.getList()) {
			for (FcltType fcltType : FCLT_TYPE_LIST) {
				String context = "smltId=" + smltId + ", smltMdlSn=" + smltMdlSn + ", tmnlId=" + tmnlId.getValue() + ", fcltType=" + fcltType.getValue();

				int rowCnt = createSlice(smltStng, tmnlId, fcltType, loginIpAddr);

				log.info("시설 대기 결과 최초 저장: {}, rowCount={}", context, rowCnt);
			}
		}
	}

	private int createSlice(SmltStngDto smltStng, TerminalKind tmnlId, FcltType fcltType, String loginIpAddr) {
		Map<String, List<FcltWtngSec>> secMap = calculateSlice(smltStng, tmnlId, fcltType);
		List<FcltWtngRsltDto> rowList = FcltWtngRsltRowConverter.toRowList(smltStng.getSmltId(), smltStng.getSmltMdlSn(), tmnlId, fcltType, secMap);

		insertSlice(rowList, loginIpAddr);

		return rowList.size();
	}

	/**
	 * 저장 단위 하나의 전체 행을 호출자의 트랜잭션에 넣는다. 기존 행을 지우거나 덮어쓰지 않는다
	 * 원천 수신 트랜잭션에 참여한다. 중복 키면 PK 위반으로 원천 저장까지 전체가 롤백된다
	 */
	private void insertSlice(List<FcltWtngRsltDto> rowList, String loginIpAddr) {
		for (int fromIndex = 0; fromIndex < rowList.size(); fromIndex += INSERT_CHUNK_SIZE) {
			castFcltWtngRsltMapper.insertFcltWtngRsltList(rowList.subList(fromIndex, Math.min(fromIndex + INSERT_CHUNK_SIZE, rowList.size())), loginIpAddr);
		}
	}

	/**
	 * 저장된 10분 통계. 저장 결과가 없으면 시설이 없는 빈 통계, 잘못된 행이 있으면 IllegalStateException.
	 * 혼잡등급 기준표는 조회 시점 값이다.
	 * @param smltStng 조회할 실행 · 모델의 설정 (CastSmltReader.retrieveUniqueSmltStng)
	 */
	public FcltWtngDay retrieveFcltWtngDay(SmltStngDto smltStng, TerminalKind tmnlId, FcltType fcltType) {
		String context = contextOf(smltStng, tmnlId, fcltType);
		List<FcltWtngRsltDto> rowList = castFcltWtngRsltMapper.retrieveFcltWtngRsltList(
            smltStng.getSmltId(), smltStng.getSmltMdlSn(), tmnlId.getFcltTmnlId(), fcltType.getValue()
        );

		// 결과 수신과 같은 트랜잭션에서 저장하므로 행이 없으면 저장 도입 전 결과이거나 DDL 로 지운 결과다
		if (rowList.isEmpty()) {
			log.warn("시설 대기 저장 결과가 없어 빈 통계로 조회합니다. {}", context);

			return new FcltWtngDay(tmnlId, fcltType, baseDateOf(smltStng), Map.of(), castCgnGradeReader.retrieveGradeScale(fcltType, context));
		}

		String invalidRow = FcltWtngRsltRowConverter.findInvalidRow(rowList);

		if (invalidRow != null) {
			throw new IllegalStateException("시설 대기 저장 결과가 잘못됐습니다. " + context + ", " + invalidRow);
		}

		return new FcltWtngDay(tmnlId, fcltType, baseDateOf(smltStng), FcltWtngRsltRowConverter.toSecMap(rowList), castCgnGradeReader.retrieveGradeScale(fcltType, context));
	}

	/** smltStng 의 모델 원천으로 계산한 저장 단위 10분 통계 (시설별) */
	private Map<String, List<FcltWtngSec>> calculateSlice(SmltStngDto smltStng, TerminalKind tmnlId, FcltType fcltType) {
		if (fcltType == FcltType.CHKN) {
			return ChknWtngSecBuilder.build(castChknQueueCalculator.calculateChknQueue(smltStng, tmnlId));
		}

		LocalDate baseDate = baseDateOf(smltStng);
		DepQueueDay day = castDepQueueCalculator.calculateDepQueueDay(smltStng, tmnlId, fcltType);
		List<String> unitCdList = depUnitCdList(day.unitCdList(), day.oprUnitCdList());
		LocalDateTime rangeStart = DepWtngSecBuilder.rangeStartOf(baseDate, day.firstResultDt());
		LocalDateTime rangeEnd = DepWtngSecBuilder.rangeEndOf(baseDate);

		return DepWtngSecBuilder.build(day, unitCdList, rangeStart, rangeEnd);
	}

	private List<String> depUnitCdList(Collection<String> srcUnitCdList, Collection<String> oprUnitCdList) {
		TreeSet<String> result = new TreeSet<>();

		srcUnitCdList.stream().map(this::normalize).filter(unitCd -> !unitCd.isEmpty()).forEach(result::add);
		oprUnitCdList.stream().map(this::normalize).filter(unitCd -> !unitCd.isEmpty()).forEach(result::add);

		return new ArrayList<>(result);
	}

	private LocalDate baseDateOf(SmltStngDto smltStng) {
		return LocalDate.parse(smltStng.getExcnYmd(), DateTimeFormatter.ofPattern(YMD_FORMAT));
	}

	private String normalize(String unitCd) {
		return unitCd != null ? unitCd.trim() : "";
	}

	private String contextOf(SmltStngDto smltStng, TerminalKind tmnlId, FcltType fcltType) {
		return "smltId=" + smltStng.getSmltId() + ", smltMdlSn=" + smltStng.getSmltMdlSn()
				+ ", tmnlId=" + tmnlId.getValue() + ", fcltType=" + fcltType.getValue();
	}
}

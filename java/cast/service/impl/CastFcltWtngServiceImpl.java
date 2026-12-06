package aoms.pm.cast.service.impl;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;

import org.springframework.stereotype.Service;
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
import aoms.pm.cast.service.CastCgnGradeService;
import aoms.pm.cast.service.CastChknQueueService;
import aoms.pm.cast.service.CastDepQueueService;
import aoms.pm.cast.service.CastFcltWtngService;

import lombok.RequiredArgsConstructor;

/**
 * @Classname : CastFcltWtngServiceImpl.java
 * @Description : 체크인 · 출국장 10분 대기 결과 공통 조회 / 계산 ServiceImpl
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
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CastFcltWtngServiceImpl implements CastFcltWtngService {
	private static final String YMD_FORMAT = "yyyyMMdd";

	private final CastFcltWtngRsltMapper castFcltWtngRsltMapper;
	private final CastChknQueueService castChknQueueService;
	private final CastDepQueueService castDepQueueService;
	private final CastCgnGradeService castCgnGradeService;

	@Override
	public FcltWtngDay retrieveFcltWtngDay(SmltStngDto smltStng, TerminalKind tmnlId, FcltType fcltType) {
		String context = contextOf(smltStng, tmnlId, fcltType);
		List<FcltWtngRsltDto> rowList = castFcltWtngRsltMapper.retrieveFcltWtngRsltList(
            smltStng.getSmltId(), smltStng.getSmltMdlSn(), tmnlId.getValue(), fcltType.getValue()
        );

		// 결과 수신과 같은 트랜잭션에서 저장하므로 행이 없으면 저장 도입 전 결과이거나 DDL 로 지운 결과다
		if (rowList.isEmpty()) {
			throw new IllegalStateException("시설 대기 저장 결과가 없습니다. " + context);
		}

		String invalidRow = FcltWtngRsltRows.findInvalidRow(rowList);

		if (invalidRow != null) {
			throw new IllegalStateException("시설 대기 저장 결과가 잘못됐습니다. " + context + ", " + invalidRow);
		}

		return new FcltWtngDay(tmnlId, fcltType, baseDateOf(smltStng), FcltWtngRsltRows.toSecMap(rowList), castCgnGradeService.retrieveGradeScale(fcltType, context));
	}

	@Override
	public Map<String, List<FcltWtngSec>> calculateSlice(SmltStngDto smltStng, TerminalKind tmnlId, FcltType fcltType) {
		if (fcltType == FcltType.CHKN) {
			return ChknWtngSecBuilder.build(castChknQueueService.calculateChknQueue(smltStng, tmnlId));
		}

		LocalDate baseDate = baseDateOf(smltStng);
		DepQueueDay day = castDepQueueService.calculateDepQueueDay(smltStng, tmnlId, fcltType);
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

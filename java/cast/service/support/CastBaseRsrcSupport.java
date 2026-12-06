package aoms.pm.cast.service.support;

import static java.util.stream.Collectors.toList;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import aoms.pm.adtoper.dto.AdtOperHrMngDto;
import aoms.pm.adtoper.dto.AdtOperHrMngSearchDto;
import aoms.pm.adtoper.mapper.AdtOperHrMngMapper;
import aoms.pm.cast.dto.ChknRawDto;
import aoms.pm.cast.dto.DepFcltRawDto;
import aoms.pm.cast.dto.DepGateDto;
import aoms.pm.cast.dto.DepOperHrRawDto;
import aoms.pm.cast.dto.OprTimeDto;
import aoms.pm.cast.dto.ScCntRawDto;
import aoms.pm.cast.dto.SlfDeviceCntRawDto;
import aoms.pm.cast.dto.UserConfigChknDto;
import aoms.pm.cast.mapper.CastChknMapper;
import aoms.pm.cast.mapper.CastDepMapper;
import aoms.pm.cast.mapper.CastSlfchknMapper;
import aoms.pm.utils.SmltUtils;

import lombok.RequiredArgsConstructor;

/**
 * @Classname : CastBaseRsrcSupport.java
 * @Description : 일일 운영자료 기준 조건 공용 조회 — 출국장 운영시간 · 셀프체크인 기기 대수 · 체크인 배정 · 출국장 기본 조건
 *
 * @Copyright (c) 인천국제공항 통합정보시스템 아시아나IDT 컨소시엄 All right reserved.
 * <pre>
 * -----------------------------------------------------------------------------------
 * Modification Information
 * -----------------------------------------------------------------------------------
 * 수정일 / 수정자 / 수정내용
 * 2026. 03. 12. / 노세찬 / 최초작성 (CastSlfchknServiceImpl)
 *                          셀프체크인/백드랍은 체크인 카운터 탭에 흡수됐고(DELTA 1.2),
 *                          그 화면이 쓰는 기기 대수 조회만 남는다
 * 2026. 08. 20. / 노세찬 / 최초작성 (CastOperHrServiceImpl)
 * 2026. 12. 07. / 노세찬 / CastOperHrService · CastSlfchknService 통합,
 *                          CastChknService · CastDepService 의 일일 운영자료 조회 이동
 * -----------------------------------------------------------------------------------
 *
 * </pre>
 */
@Component
@RequiredArgsConstructor
@Transactional(rollbackFor = Exception.class)
public class CastBaseRsrcSupport {
	private static final String FCLT_SE_CD_DEP = "D"; // A:입국 / D:출국 / T:환승
	private static final int HM_LENGTH = 4;

	private static final List<String> ISLAND_CD_LIST =
			List.of("A", "B", "C", "D", "E", "F", "G", "H", "J", "K", "L", "M", "N");

	private final AdtOperHrMngMapper adtOperHrMngMapper;
	private final CastSlfchknMapper castSlfchknMapper;
	private final CastChknMapper castChknMapper;
	private final CastDepMapper castDepMapper;

	/*
	 * 운영시간은 출국장 1곳당 최대 3구간까지 갈라진다 (OPER_BGNG_1_HR ~ OPER_END_3_HR).
	 * 2 / 3구간은 대부분 비어 있으므로 채워진 구간만 펼쳐 담는다.
	 */
	public Map<String, List<DepOperHrRawDto>> retrieveDepOperHrMap(String fcltTmnlId, String ymd) {
		AdtOperHrMngSearchDto searchDto = new AdtOperHrMngSearchDto();
		searchDto.setTmnlSeCd(fcltTmnlId);
		searchDto.setFcltSeCd(FCLT_SE_CD_DEP);
		searchDto.setCrtrYmd(ymd);

		Map<String, List<DepOperHrRawDto>> result = new LinkedHashMap<>();

		for (AdtOperHrMngDto raw : adtOperHrMngMapper.retrieveOperHr(searchDto)) {
			String dptgtNo = toDptgtNo(raw.getFcltyTypeId());

			if (dptgtNo.isEmpty()) {
				continue;
			}

			List<DepOperHrRawDto> operHrList = result.computeIfAbsent(dptgtNo, key -> new ArrayList<>());

			addOperHr(operHrList, dptgtNo, raw.getOperBgng1Hr(), raw.getOperEnd1Hr());
			addOperHr(operHrList, dptgtNo, raw.getOperBgng2Hr(), raw.getOperEnd2Hr());
			addOperHr(operHrList, dptgtNo, raw.getOperBgng3Hr(), raw.getOperEnd3Hr());
		}

		return result;
	}

	/*
	 * FCLTY_TYPE_ID 는 VARCHAR2(4) 인데 실제 값은 출국장 한 자리 번호다. 공백이 섞여 들어오면
	 * TN_PM_SMLT_PSG_FCLT 쪽 키(SUBSTR(PSG_FCLT_CD, 4, 1))와 어긋나 전 출국장이 조용히 빈 값이 된다.
	 */
	private String toDptgtNo(String fcltyTypeId) {
		return fcltyTypeId != null ? fcltyTypeId.trim() : "";
	}

	private void addOperHr(List<DepOperHrRawDto> operHrList, String dptgtNo, String bgnHm, String endHm) {
		String bgn = toHm(bgnHm);
		String end = toHm(endHm);

		if (bgn.isEmpty() || end.isEmpty()) {
			return;
		}

		DepOperHrRawDto operHr = new DepOperHrRawDto();
		operHr.setDptgtNo(dptgtNo);
		operHr.setBgnHm(bgn);
		operHr.setEndHm(end);

		operHrList.add(operHr);
	}

	private String toHm(String hhmm) {
		String value = hhmm != null ? hhmm.trim() : "";
		return value.length() == HM_LENGTH ? value : "";
	}

	public List<SlfDeviceCntRawDto> retrieveSlfDeviceCntList(String tmnlId) {
		return castSlfchknMapper.retrieveSlfDeviceCntList(tmnlId);
	}

	public Map<String, List<UserConfigChknDto>> retrieveChknMapGroupByIsland(String ymd, String tmnlId) {
		List<ChknRawDto> chknList = castChknMapper.retrieveChknList(ymd, tmnlId);
		Map<String, List<UserConfigChknDto>> result = new LinkedHashMap<>();

		for (String islandCd : ISLAND_CD_LIST) {
			List<ChknRawDto> islandChknList = chknList.stream()
					.filter(chkn -> islandCd.equals(chkn.getIsland()))
					.collect(toList());

			List<Integer> counterNumList = islandChknList.stream()
					.map(ChknRawDto::getCounterNum)
					.distinct()
					.sorted()
					.collect(toList());

			List<UserConfigChknDto> boothList = new ArrayList<>();

			for (Integer counterNum : counterNumList) {
				List<ChknRawDto> counterChknList = islandChknList.stream()
						.filter(chkn -> counterNum.equals(chkn.getCounterNum()))
						.collect(toList());

				boothList.add(new UserConfigChknDto().factory(counterChknList));
			}

			result.put(islandCd, boothList);
		}

		return result;
	}

	// LGT 시설은 출국장 아래 레인 단위로 등록돼 같은 DPTGT_NO 가 여러 행 나온다. 출국장 화면과 같이 첫 행을 쓴다.
	public List<DepFcltRawDto> retrieveDepFcltList(String fcltTmnlId) {
		return new ArrayList<>(castDepMapper.retrieveDepFcltList(fcltTmnlId).stream()
				.collect(Collectors.toMap(DepFcltRawDto::getDptgtNo, fclt -> fclt, (first, ignored) -> first, LinkedHashMap::new))
				.values());
	}

	/** 일일 운영자료 출국장 조건 — 운영계 운영시간 + SecurityControl001 보안검색대 수 + 001 레인 */
	public List<DepGateDto> retrieveBaseGateList(String ymd, String fcltTmnlId) {
		List<DepFcltRawDto> fcltList = retrieveDepFcltList(fcltTmnlId);
		Map<String, List<DepOperHrRawDto>> operHrMap = retrieveDepOperHrMap(fcltTmnlId, ymd);
		Map<String, Integer> scCntMap = castDepMapper
				.retrieveScCntList(fcltTmnlId, "FacilityOpeningTable_SecurityControl001")
				.stream().collect(Collectors.toMap(ScCntRawDto::getDptgtNo, ScCntRawDto::getScshCntom, (first, ignored) -> first));
		Map<String, DepGateDto> laneCntMap = castDepMapper.retrieveBaseLaneCntList(fcltTmnlId)
				.stream().collect(Collectors.toMap(DepGateDto::getDptgtNo, lane -> lane, (first, ignored) -> first));

		for (DepFcltRawDto facility : fcltList) {
			if (operHrMap.containsKey(facility.getDptgtNo()) && !scCntMap.containsKey(facility.getDptgtNo())) throw new IllegalStateException("출국장 " + facility.getDptgtNo() + " 기본 보안검색대 운영자료가 없습니다.");
			if (operHrMap.containsKey(facility.getDptgtNo()) && !laneCntMap.containsKey(facility.getDptgtNo())) throw new IllegalStateException("출국장 " + facility.getDptgtNo() + " 기본 레인 운영자료가 없습니다.");
		}
		return toGateList(fcltList, operHrMap, scCntMap, laneCntMap);
	}

	private List<DepGateDto> toGateList(
			List<DepFcltRawDto> fcltList,
			Map<String, List<DepOperHrRawDto>> operHrMap,
			Map<String, Integer> scCntMap,
			Map<String, DepGateDto> laneCntMap
	) {
		List<DepGateDto> result = new ArrayList<>();

		for (DepFcltRawDto fclt : fcltList) {
			String dptgtNo = fclt.getDptgtNo();
			List<OprTimeDto> oprTimeList = toOprTimeList(operHrMap.getOrDefault(dptgtNo, new ArrayList<>()));
			int scshCntom = scCntMap.getOrDefault(dptgtNo, 0);
			DepGateDto laneCnt = laneCntMap.get(dptgtNo);

			DepGateDto gate = new DepGateDto();
			gate.setDptgtNo(dptgtNo);
			gate.setDptgtNm(fclt.getDptgtNm());
			gate.setOprYn(fclt.getUseYn());
			gate.setScshCntom(scshCntom);

			gate.setGnrlSrchCntom(laneCnt == null ? 0 : laneCnt.getGnrlSrchCntom());
			gate.setSmartPassSrchCntom(laneCnt == null ? 0 : laneCnt.getSmartPassSrchCntom());
			gate.setOprTimeList(oprTimeList);

			result.add(gate);
		}

		return result;
	}

	private List<OprTimeDto> toOprTimeList(List<DepOperHrRawDto> operHrList) {
		return operHrList.stream()
				.map(operHr -> new OprTimeDto()
						.withOperBgngHour(SmltUtils.toBgnHour(operHr.getBgnHm()))
						.withOperEndHour(SmltUtils.toEndHour(operHr.getBgnHm(), operHr.getEndHm())))
				.sorted(Comparator.comparingInt(OprTimeDto::getOperBgngHour))
				.collect(toList());
	}
}

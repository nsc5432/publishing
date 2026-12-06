package aoms.pm.cast.service.impl;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Component;

import aoms.pm.cast.dto.DepGateDto;
import aoms.pm.cast.dto.SmltExcnDto;
import aoms.pm.cast.dto.SmltExcnExclFltDto;
import aoms.pm.cast.dto.SmltExcnRptDto;
import aoms.pm.cast.dto.SmltExcnTmnlDto;
import aoms.pm.cast.dto.SmltStngDto;
import aoms.pm.cast.enums.SmltType;
import aoms.pm.cast.enums.TerminalKind;
import aoms.pm.cast.mapper.CastSmltExcnRptMapper;
import aoms.pm.cast.mapper.CastSmltMapper;
import aoms.pm.cast.service.support.CastBaseRsrcSupport;
import aoms.pm.cast.service.support.CastExecutionSupport;
import aoms.pm.cast.service.support.CastResourceConditionSupport;

import lombok.RequiredArgsConstructor;

/**
 * 요약보기 '실행경과' — 실행이 CAST 에 보낸 운항편 · 체크인 배정, 빠진 출발편과 사유, 출국장 · 보안검색 조건 (CastSmryServiceImpl 전용).
 * 일일 실행은 금일 일자만, 운항편 · 체크인 배정을 운영 원천에서 실행 일자로 다시 읽고(FS001 · CA001 과 같은 조각), 사용자 실행은 발행 원천을 읽는다.
 * 제외 편은 둘 다 저장하지 않고 지금 운항 원천으로 판정한다(실행 당시가 아니라 조회 시점 기준).
 * 출국장 운영시간 · 보안검색대 수는 일일이 운영자료(운영계 운영시간 + SecurityControl001)를 지금 다시 읽고,
 * 사용자는 실행이 발행한 리소스를 읽는다(사용자 조건 화면 mode=view 와 같은 조회).
 */
@Component
@RequiredArgsConstructor
class CastSmltExcnRptAssembler {
	private static final String RESOURCE_TERMINAL = "P01";

	private final CastSmltMapper castSmltMapper;
	private final CastSmltExcnRptMapper excnRptMapper;
	private final CastExecutionSupport executionSupport;
	private final CastResourceConditionSupport resourceConditionSupport;
	private final CastBaseRsrcSupport castBaseRsrcSupport;

	public SmltExcnRptDto retrieveSmltExcnRpt(String smltId) {
		SmltExcnRptDto result = new SmltExcnRptDto();

		if (smltId == null || smltId.isBlank()) {
			result.error("시뮬레이션 실행 ID가 필요합니다.");
			return result;
		}

		SmltExcnDto execution = castSmltMapper.retrieveSmltFlfmt(smltId);
		if (execution == null) {
			result.error("시뮬레이션 수행 이력을 찾을 수 없습니다. smltId=" + smltId);
			return result;
		}

		SmltType smltType = SmltType.ofDbCode(execution.getSmltType());
		if (smltType == SmltType.DAILY && !LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE).equals(execution.getExcnYmd())) {
			result.error("일일 시뮬레이션 실행경과는 금일 일자만 조회할 수 있습니다.");
			return result;
		}

		SmltStngDto refs = executionSupport.resources(smltId, RESOURCE_TERMINAL);

		result.setSmltId(smltId);
		result.setSmltType(smltType);
		result.setExcnYmd(execution.getExcnYmd());
		result.setPlanBgngDt(execution.getSmltFlfmtBgngDt());
		result.setPlanEndDt(execution.getSmltFlfmtEndDt());
		result.setRsrcIdList(rsrcIdList(refs));

		if (smltType == SmltType.DAILY) {
			applyRows(result, true, execution.getExcnYmd(), null, null, null);
		} else {
			applyRows(result, false, refs.getExcnYmd(), refs.getFltSchdlRsrcId(), refs.getCknctAlctnRsrcId(),
					refs.getFcltyOpngDptcnySrngRsrcId());
		}

		result.setTmnlList(tmnlList(smltType, execution.getExcnYmd(), refs));

		return result;
	}

	private void applyRows(SmltExcnRptDto result, boolean daily, String excnYmd, String fsId, String caId, String depId) {
		List<SmltExcnExclFltDto> exclFltList = excnRptMapper.retrieveExclFltList(daily, excnYmd, fsId, depId);

		result.setExclFltCnt(exclFltList.size());
		result.setFltList(excnRptMapper.retrieveFltList(daily, excnYmd, fsId));
		result.setExclFltList(exclFltList);
		result.setChknHourList(excnRptMapper.retrieveChknHourList(daily, excnYmd, caId));
	}

	private List<SmltExcnTmnlDto> tmnlList(SmltType smltType, String excnYmd, SmltStngDto refs) {
		List<SmltExcnTmnlDto> result = new ArrayList<>();

		for (TerminalKind tmnlId : TerminalKind.getList()) {
			String fcltTmnlId = tmnlId.getFcltTmnlId();
			List<DepGateDto> dptgtList = smltType == SmltType.DAILY
					? castBaseRsrcSupport.retrieveBaseGateList(excnYmd, fcltTmnlId)
					: resourceConditionSupport.gates(refs, fcltTmnlId);

			SmltExcnTmnlDto tmnl = new SmltExcnTmnlDto();
			tmnl.setTmnlId(tmnlId);
			tmnl.setDptgtList(dptgtList);
			result.add(tmnl);
		}

		return result;
	}

	private List<String> rsrcIdList(SmltStngDto refs) {
		List<String> result = new ArrayList<>();

		for (String rsrcId : new String[] {
				refs.getFltSchdlRsrcId(), refs.getCknctAlctnRsrcId(), refs.getSbdCntrlAlctnId(),
				refs.getFcltyOpngDptcnySrngRsrcId(), refs.getFcltyOpngScrtyCntrlRsrcId(), refs.getMdlRsrcId() }) {
			if (rsrcId != null && !rsrcId.isBlank() && !result.contains(rsrcId)) {
				result.add(rsrcId);
			}
		}

		return result;
	}
}

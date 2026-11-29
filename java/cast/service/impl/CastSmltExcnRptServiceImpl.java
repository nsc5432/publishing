package aoms.pm.cast.service.impl;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import aoms.pm.cast.dto.DepGateDto;
import aoms.pm.cast.dto.SmltExcnDto;
import aoms.pm.cast.dto.SmltExcnExclFltDto;
import aoms.pm.cast.dto.SmltExcnRptDto;
import aoms.pm.cast.dto.SmltExcnRsrcSnapDto;
import aoms.pm.cast.dto.SmltExcnTmnlDto;
import aoms.pm.cast.dto.SmltStngDto;
import aoms.pm.cast.enums.SmltType;
import aoms.pm.cast.enums.TerminalKind;
import aoms.pm.cast.mapper.CastSmltExcnRptMapper;
import aoms.pm.cast.mapper.CastSmltMapper;
import aoms.pm.cast.service.CastDepService;
import aoms.pm.cast.service.CastSmltExcnRptService;

import lombok.RequiredArgsConstructor;

/**
 * 일일 실행은 금일 일자만, 리소스별 마지막 응답 기록(FS001 · CA001)을 읽고, 사용자 실행은 발행 원천을 읽는다.
 * 사용자 실행의 제외 편은 저장하지 않고 지금 운항 원천과 사용자 FS 를 비교해 계산한다(실행 당시가 아니라 조회 시점 기준).
 * 출국장 운영시간 · 보안검색대 수는 일일이 운영자료(운영계 운영시간 + SecurityControl001)를 지금 다시 읽고,
 * 사용자는 실행이 발행한 리소스를 읽는다(사용자 조건 화면 mode=view 와 같은 조회).
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true, rollbackFor = Exception.class)
public class CastSmltExcnRptServiceImpl implements CastSmltExcnRptService {
	private static final String Y = "Y";
	private static final String N = "N";
	private static final String DAILY_FS_RSRC_ID = "FS001";
	private static final String DAILY_CA_RSRC_ID = "CA001";
	private static final String RESOURCE_TERMINAL = "P01";

	private final CastSmltMapper castSmltMapper;
	private final CastSmltExcnRptMapper excnRptMapper;
	private final CastExecutionService executionService;
	private final CastResourceConditionService resourceConditionService;
	private final CastDepService castDepService;

	@Override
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
		// 일일 응답 기록은 리소스별 마지막 1건뿐이라 지난 일자 실행이 받은 자료는 남아 있지 않다
		if (smltType == SmltType.DAILY && !LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE).equals(execution.getExcnYmd())) {
			result.error("일일 시뮬레이션 실행경과는 금일 일자만 조회할 수 있습니다.");
			return result;
		}

		SmltStngDto refs = executionService.resources(smltId, RESOURCE_TERMINAL);

		result.setSmltId(smltId);
		result.setSmltType(smltType);
		result.setExcnYmd(execution.getExcnYmd());
		result.setPlanBgngDt(execution.getSmltFlfmtBgngDt());
		result.setPlanEndDt(execution.getSmltFlfmtEndDt());
		result.setRsrcIdList(rsrcIdList(refs));

		if (smltType == SmltType.DAILY) {
			applyDaily(result, smltId);
		} else {
			applyUser(result, refs);
		}

		result.setTmnlList(tmnlList(smltType, execution.getExcnYmd(), refs));

		return result;
	}

	private void applyDaily(SmltExcnRptDto result, String smltId) {
		SmltExcnRsrcSnapDto fs = excnRptMapper.retrieveDalyRsrcSnap(smltId, DAILY_FS_RSRC_ID);
		SmltExcnRsrcSnapDto ca = excnRptMapper.retrieveDalyRsrcSnap(smltId, DAILY_CA_RSRC_ID);

		result.setFltRcrdYn(fs == null ? N : Y);
		result.setAlotRcrdYn(ca == null ? N : Y);
		result.setExclRcrdYn(fs == null || fs.getExclRowCnt() == null ? N : Y);

		if (fs != null) {
			result.setFltRcrdCrtrYmd(fs.getCrtrYmd());
			result.setFltRcrdDt(fs.getRegDt());
			result.setRsltRegDt(fs.getRsltRegDt());
			result.setExclFltCnt(fs.getExclRowCnt());
			result.setFltList(excnRptMapper.retrieveFltList(fs.getRsrcSnapId(), null));
			result.setExclFltList(excnRptMapper.retrieveExclFltList(fs.getRsrcSnapId()));
		}

		if (ca != null) {
			result.setChknHourList(excnRptMapper.retrieveChknHourList(ca.getRsrcSnapId(), null, ca.getCrtrYmd()));
		}
	}

	private void applyUser(SmltExcnRptDto result, SmltStngDto refs) {
		List<SmltExcnExclFltDto> exclFltList = excnRptMapper.retrieveUserExclFltList(refs.getExcnYmd(),
				refs.getFltSchdlRsrcId(), refs.getFcltyOpngDptcnySrngRsrcId());

		result.setFltRcrdYn(Y);
		result.setAlotRcrdYn(Y);
		result.setExclRcrdYn(Y);
		result.setFltRcrdCrtrYmd(refs.getExcnYmd());
		result.setExclFltCnt(exclFltList.size());
		result.setFltList(excnRptMapper.retrieveFltList(null, refs.getFltSchdlRsrcId()));
		result.setExclFltList(exclFltList);
		result.setChknHourList(excnRptMapper.retrieveChknHourList(null, refs.getCknctAlctnRsrcId(), refs.getExcnYmd()));
	}

	private List<SmltExcnTmnlDto> tmnlList(SmltType smltType, String excnYmd, SmltStngDto refs) {
		List<SmltExcnTmnlDto> result = new ArrayList<>();

		for (TerminalKind tmnlId : TerminalKind.getList()) {
			String fcltTmnlId = tmnlId.getFcltTmnlId();
			List<DepGateDto> dptgtList = smltType == SmltType.DAILY
					? castDepService.retrieveBaseGateList(excnYmd, fcltTmnlId)
					: resourceConditionService.gates(refs, fcltTmnlId);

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

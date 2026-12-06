package aoms.pm.cast.service.impl;

import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import aoms.pm.cast.domains.wtng.FcltWtngSec;
import aoms.pm.cast.dto.FcltWtngRsltDto;
import aoms.pm.cast.dto.SmltStngDto;
import aoms.pm.cast.enums.FcltType;
import aoms.pm.cast.enums.TerminalKind;
import aoms.pm.cast.service.CastFcltWtngRsltCreateService;
import aoms.pm.cast.service.CastFcltWtngRsltWriter;
import aoms.pm.cast.service.CastFcltWtngService;
import aoms.pm.cast.service.CastSmltService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * @Classname : CastFcltWtngRsltCreateServiceImpl.java
 * @Description : 시뮬레이션 결과 수신 후 시설 대기 결과 저장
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
@Service
@RequiredArgsConstructor
public class CastFcltWtngRsltCreateServiceImpl implements CastFcltWtngRsltCreateService {
	private static final List<FcltType> FCLT_TYPE_LIST = List.of(FcltType.CHKN, FcltType.DEP, FcltType.SC);

	private final CastSmltService castSmltService;
	private final CastFcltWtngService castFcltWtngService;
	private final CastFcltWtngRsltWriter castFcltWtngRsltWriter;

	@Override
	@Transactional(rollbackFor = Exception.class)
	public void saveFcltWtngRslt(String smltId, int smltMdlSn, String loginIpAddr) {
		SmltStngDto smltStng = castSmltService.retrieveSmltStngByModel(smltId, smltMdlSn);

		for (TerminalKind tmnlId : TerminalKind.getList()) {
			for (FcltType fcltType : FCLT_TYPE_LIST) {
				String context = "smltId=" + smltId + ", smltMdlSn=" + smltMdlSn + ", tmnlId=" + tmnlId.getValue() + ", fcltType=" + fcltType.getValue();

				int rowCnt = createSlice(smltStng, tmnlId, fcltType, loginIpAddr);

				log.info("시설 대기 결과 최초 저장: {}, rowCount={}", context, rowCnt);
			}
		}
	}

	private int createSlice(SmltStngDto smltStng, TerminalKind tmnlId, FcltType fcltType, String loginIpAddr) {
		Map<String, List<FcltWtngSec>> secMap = castFcltWtngService.calculateSlice(smltStng, tmnlId, fcltType);
		List<FcltWtngRsltDto> rowList = FcltWtngRsltRows.toRowList(smltStng.getSmltId(), smltStng.getSmltMdlSn(), tmnlId, fcltType, secMap);

		castFcltWtngRsltWriter.insertSlice(rowList, loginIpAddr);

		return rowList.size();
	}
}

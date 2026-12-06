package aoms.pm.cast.service;

import java.util.List;

import aoms.pm.cast.dto.ChknCounterDto;
import aoms.pm.cast.dto.ChknCounterSearchDto;
import aoms.pm.cast.dto.DepHallDto;
import aoms.pm.cast.dto.DepHallSearchDto;
import aoms.pm.cast.dto.DsbdBaseInfoDto;
import aoms.pm.cast.dto.DsbdFcltCardDto;
import aoms.pm.cast.dto.DsbdHeaderDto;
import aoms.pm.cast.dto.DsbdRsltDto;
import aoms.pm.cast.dto.DsbdSearchDto;
import aoms.pm.cast.dto.FcltQueueScenarioDto;
import aoms.pm.cast.dto.FcltQueueScenarioSearchDto;
import aoms.pm.cast.dto.MapSearchDto;
import aoms.pm.cast.dto.SmltExcnRptDto;
import aoms.pm.cast.dto.SmltMapDto;
import aoms.pm.cast.dto.TmnlSmryDto;

/**
 * @Classname : CastSmryService.java
 * @Description : 일일 시뮬레이션 결과 조회 - 요약보기(대시보드 · 혼잡해소 시나리오 · 실행경과) · 맵형태보기 · 체크인카운터 · 출국장 Service
 *
 * @Copyright (c) 인천국제공항 통합정보시스템 아시아나IDT 컨소시엄 All right reserved.
 * <pre>
 * -----------------------------------------------------------------------------------
 * Modification Information
 * -----------------------------------------------------------------------------------
 * 수정일 / 수정자 / 수정내용
 * 2026. 08. 09. / 노세찬 / 최초작성
 * 2026. 11. 15. / 노세찬 / CastDsbdService 에서 이름 변경
 * 2026. 12. 07. / 노세찬 / CastSmryDtlService · CastFcltQueueScenarioService · CastSmltExcnRptService 통합
 * -----------------------------------------------------------------------------------
 *
 * </pre>
 */
public interface CastSmryService {
	DsbdBaseInfoDto retrieveDailySmltBaseInfo(DsbdSearchDto searchDto);

	DsbdBaseInfoDto retrieveUserSmltBaseInfo(DsbdSearchDto searchDto);

	DsbdHeaderDto retrieveDailySmltHeader(DsbdSearchDto searchDto);

	TmnlSmryDto retrieveDailySmltTmnlSmry(DsbdSearchDto searchDto);

	List<DsbdRsltDto> retrieveDailySmltTmnlRsltByTime(DsbdSearchDto searchDto);

	List<DsbdFcltCardDto> retrieveDailySmltFcltCard(DsbdSearchDto searchDto);

	FcltQueueScenarioDto retrieveFcltQueueScenario(FcltQueueScenarioSearchDto searchDto);

	/** 요약보기 '실행경과' — 실행이 CAST 에 보낸 운항편 · 체크인 배정, 빠진 출발편과 사유, 출국장 · 보안검색 조건 */
	SmltExcnRptDto retrieveSmltExcnRpt(String smltId);

	SmltMapDto retrieveSmltMap(MapSearchDto searchDto);

	ChknCounterDto retrieveChknCounter(ChknCounterSearchDto searchDto);

	DepHallDto retrieveDepHall(DepHallSearchDto searchDto);
}

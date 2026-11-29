package aoms.pm.cast.service;

import aoms.pm.cast.dto.SmltExcnRptDto;

/**
 * 요약보기 '실행경과' — 실행이 CAST 에 보낸 운항편 · 체크인 배정, 빠진 출발편과 사유, 출국장 · 보안검색 조건.
 */
public interface CastSmltExcnRptService {
	SmltExcnRptDto retrieveSmltExcnRpt(String smltId);
}

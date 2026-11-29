package aoms.pm.cast.dto;

import java.util.ArrayList;
import java.util.List;

import aoms.pm.cast.enums.SmltType;

import lombok.Getter;
import lombok.Setter;

/**
 * 요약보기 '실행경과' 팝업 — 실행이 CAST 에 보낸 운항편 · 체크인 배정, 빠진 출발편과 사유, 출국장 · 보안검색 조건.
 * 일일은 응답 기록(TN_PM_SMLT_DALY_*)의 결과 등록 이전 마지막 기록, 사용자는 발행 원천(ATRB)과 실행 ID 의 제외 기록을 읽는다.
 */
@Getter
@Setter
public class SmltExcnRptDto extends JsonResponse {
	private static final long serialVersionUID = 1L;

	private String smltId;
	private SmltType smltType;
	private String excnYmd; // 실행(대상) 일자 yyyyMMdd
	private String planBgngDt; // CAST 실행 시작 yyyyMMddHHmmss
	private String planEndDt; // CAST 실행 종료 yyyyMMddHHmmss
	private List<String> rsrcIdList = new ArrayList<>(); // FS · CA · SBD · DepartureGate · SecurityControl · 모델

	private String fltRcrdYn; // 운항편 · 체크인 배정 기록 유무 (일일: 응답 기록, 사용자: 항상 Y)
	private String fltRcrdCrtrYmd; // 기록의 기준일자. 실행 일자와 다르면 CAST 가 이전 기준일자 자료로 계산했다
	private String fltRcrdDt; // 일일 FS001 응답 시각 yyyyMMddHHmmss
	private String rsltRegDt; // 일일 결과 등록 시각 yyyyMMddHHmmss. fltRcrdDt 가 더 늦으면 다음 계산용으로 다시 받은 자료다
	private String alotRcrdYn; // 체크인 배정 기록 유무
	private String exclRcrdYn; // 제외 운항편 기록 유무
	private Integer exclFltCnt; // 제외 운항편 수 (기록 없으면 null)

	private List<SmltExcnFltDto> fltList = new ArrayList<>();
	private List<SmltExcnExclFltDto> exclFltList = new ArrayList<>();
	private List<SmltExcnChknHourDto> chknHourList = new ArrayList<>();
	private List<SmltExcnTmnlDto> tmnlList = new ArrayList<>();
}

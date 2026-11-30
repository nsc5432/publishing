package aoms.pm.cast.dto;

import java.util.ArrayList;
import java.util.List;

import aoms.pm.cast.enums.SmltType;

import lombok.Getter;
import lombok.Setter;

/**
 * 요약보기 '실행경과' 팝업 — 실행이 CAST 에 보낸 운항편 · 체크인 배정, 빠진 출발편과 사유, 출국장 · 보안검색 조건.
 * 일일은 운영 원천을 실행 일자로 다시 읽고, 사용자는 발행 원천(ATRB)을 읽는다. 제외 편은 둘 다 지금 운항 원천으로 판정한다.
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

	private Integer exclFltCnt; // 제외 운항편 수

	private List<SmltExcnFltDto> fltList = new ArrayList<>();
	private List<SmltExcnExclFltDto> exclFltList = new ArrayList<>();
	private List<SmltExcnChknHourDto> chknHourList = new ArrayList<>();
	private List<SmltExcnTmnlDto> tmnlList = new ArrayList<>();
}

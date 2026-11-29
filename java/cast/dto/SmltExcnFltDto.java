package aoms.pm.cast.dto;

import lombok.Getter;
import lombok.Setter;

/** 실행경과 — CAST 에 보낸 출발편 1편 */
@Getter
@Setter
public class SmltExcnFltDto {
	private String tmnlId; // 운항 원천 터미널 P01 · P02 · P03
	private String domIntlSeCd; // I · D
	private String alnCd;
	private String alnNm;
	private String fltNm;
	private String schdlDt; // 계획 yyyyMMddHHmm
	private String predcDt; // 예측 yyyyMMddHHmm, 없으면 null
	private Integer seatCnt;
	private Integer psgCnt; // PaxCount (환승 포함)
	private Integer trnsPsgCnt;
	private String cknctRangeCn; // CheckinRange
}

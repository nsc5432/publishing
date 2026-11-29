package aoms.pm.cast.dto;

import lombok.Getter;
import lombok.Setter;

/** 실행경과 — 발행에서 빠진 출발편과 사유 플래그 */
@Getter
@Setter
public class SmltExcnExclFltDto {
	private String tmnlId; // 운항 원천 터미널 P01 · P02 · P03
	private String domIntlSeCd;
	private String alnCd;
	private String alnNm;
	private String fltNm;
	private String schdlDt; // yyyyMMddHHmm
	private String predcDt; // yyyyMMddHHmm, 없으면 null
	private Integer seatCnt;
	private Integer brdgPsgCnt; // 실탑승
	private Integer rsvtPsgCnt; // 예약
	private String seatMsngYn; // 좌석수 0 또는 없음
	private String psgMsngYn; // 실탑승 · 예약 모두 없음
	private String cknctAlotMsngYn; // 출발 −3시간 ~ −1시간과 겹치는 같은 터미널 · 항공사 배정 없음
	private String alnCknctAlotYn; // 그 항공사의 같은 터미널 그룹 배정이 D-1 ~ D 에 있음 (시간대만 어긋남)
}

package aoms.pm.cast.dto;

import lombok.Getter;
import lombok.Setter;

/**
 * 실행경과 — 아일랜드 · 시간대별 배정 카운터 수. alnCd 가 null 이면 아일랜드 합(카운터 중복 제외),
 * 값이 있으면 그 항공사에 배정된 카운터 수다. 한 시간 안에 항공사가 바뀐 카운터는 두 항공사 모두에 센다.
 */
@Getter
@Setter
public class SmltExcnChknHourDto {
	private String tmnlId; // P01 · P03
	private String island;
	private int hour; // 0 ~ 23
	private String alnCd;
	private int cknctCnt;
}

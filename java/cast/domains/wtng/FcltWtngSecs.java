package aoms.pm.cast.domains.wtng;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;

/**
 * @Classname : FcltWtngSecs.java
 * @Description : 10분 구간 경계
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
public final class FcltWtngSecs {
	public static final int SEC_MIN = 10;

	private FcltWtngSecs() {
		throw new UnsupportedOperationException("FcltWtngSecs Class is Utility class.");
	}

	public static boolean isSecBoundary(LocalDateTime dateTime) {
		return dateTime.getSecond() == 0 && dateTime.getNano() == 0 && dateTime.getMinute() % SEC_MIN == 0;
	}

	/** 화면 조회 시각 HHmm 이 00~23시의 10분 경계인지 */
	public static boolean isSecHhmm(String hhmm) {
		if (hhmm == null || !hhmm.matches("\\d{4}")) {
			return false;
		}

		int hour = Integer.parseInt(hhmm.substring(0, 2));
		int minute = Integer.parseInt(hhmm.substring(2, 4));

		return hour < 24 && minute < 60 && minute % SEC_MIN == 0;
	}

	public static LocalDateTime floorSec(LocalDateTime dateTime) {
		LocalDateTime minute = dateTime.truncatedTo(ChronoUnit.MINUTES);

		return minute.minusMinutes(minute.getMinute() % SEC_MIN);
	}

	public static int floorSecMinute(int minute) {
		return Math.floorDiv(minute, SEC_MIN) * SEC_MIN;
	}
}

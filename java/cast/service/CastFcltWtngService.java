package aoms.pm.cast.service;

import java.util.List;
import java.util.Map;

import aoms.pm.cast.domains.wtng.FcltWtngDay;
import aoms.pm.cast.domains.wtng.FcltWtngSec;
import aoms.pm.cast.dto.SmltStngDto;
import aoms.pm.cast.enums.FcltType;
import aoms.pm.cast.enums.TerminalKind;

public interface CastFcltWtngService {
	/**
	 * 저장된 10분 통계. 저장 결과가 없거나 잘못된 행이 있으면 IllegalStateException.
	 * 혼잡등급 기준표는 조회 시점 값이다.
	 * @param smltStng 조회할 실행 · 모델의 설정 (CastSmltService.retrieveUniqueSmltStng)
	 */
	FcltWtngDay retrieveFcltWtngDay(SmltStngDto smltStng, TerminalKind tmnlId, FcltType fcltType);

	/** smltStng 의 모델 원천으로 계산한 저장 단위 10분 통계 (시설별) */
	Map<String, List<FcltWtngSec>> calculateSlice(SmltStngDto smltStng, TerminalKind tmnlId, FcltType fcltType);
}

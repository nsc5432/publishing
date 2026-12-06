package aoms.pm.cast.service.support;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import aoms.pm.cast.domains.CgnGradeScale;
import aoms.pm.cast.enums.FcltType;
import aoms.pm.cast.mapper.CastDsbdMapper;

import lombok.RequiredArgsConstructor;

/**
 * @Classname : CastCgnGradeSupport.java
 * @Description : 혼잡등급 기준정보
 *
 * @Copyright (c) 인천국제공항 통합정보시스템 아시아나IDT 컨소시엄 All right reserved.
 * <pre>
 * -----------------------------------------------------------------------------------
 * Modification Information
 * -----------------------------------------------------------------------------------
 * 수정일 / 수정자 / 수정내용
 * 2026. 09. 04. / 노세찬 / 최초작성
 * 2026. 12. 07. / 노세찬 / CastCgnGradeService · CastCgnGradeServiceImpl 을 공용 컴포넌트로 통합
 * -----------------------------------------------------------------------------------
 *
 * </pre>
 */
@Component
@RequiredArgsConstructor
@Transactional(rollbackFor = Exception.class)
public class CastCgnGradeSupport {
	private static final String CHKN_GROUP_CD = "02";
	private static final String DEP_GROUP_CD = "04";

	private final CastDsbdMapper castDsbdMapper;

	public CgnGradeScale retrieveGradeScale(FcltType fcltType, String context) {
		String fcltGroupCd = fcltType == FcltType.DEP || fcltType == FcltType.SC ? DEP_GROUP_CD : CHKN_GROUP_CD;

		return new CgnGradeScale(
				fcltGroupCd,
				castDsbdMapper.retrievePsgPrcsGradeList(fcltGroupCd),
				context + ", fcltGroupCd=" + fcltGroupCd);
	}
}

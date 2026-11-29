package aoms.pm.cast.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Param;
import org.egovframe.rte.psl.dataaccess.mapper.Mapper;

import aoms.pm.cast.dto.SmltExcnChknHourDto;
import aoms.pm.cast.dto.SmltExcnExclFltDto;
import aoms.pm.cast.dto.SmltExcnFltDto;
import aoms.pm.cast.dto.SmltExcnRsrcSnapDto;

/**
 * 요약보기 '실행경과' 조회. 일일은 rsrcSnapId(응답 기록), 사용자는 실행이 발행한 리소스 ID 로 고른다 — 한쪽만 넘긴다.
 * 일일 기록 테이블은 ddl/2026-11-29-daly-rsrc-snap.sql
 */
@Mapper
public interface CastSmltExcnRptMapper {
    /** 일일 실행이 받은 리소스 = 결과 등록(STNG.FRST_REG_DT) 이전의 그 리소스 마지막 응답 기록 */
    SmltExcnRsrcSnapDto retrieveDalyRsrcSnap(@Param("smltId") String smltId, @Param("rsrcId") String rsrcId);

    /** 사용자 실행 제외 운항편 수 — 지금 운항 원천과 사용자 FS 비교 */
    int retrieveUserExclFltCnt(@Param("excnYmd") String excnYmd, @Param("fsId") String fsId, @Param("depId") String depId);

    List<SmltExcnFltDto> retrieveFltList(@Param("rsrcSnapId") Long rsrcSnapId, @Param("fsId") String fsId);

    /** 일일 실행 제외 운항편 — FS001 응답 때 기록 */
    List<SmltExcnExclFltDto> retrieveExclFltList(@Param("rsrcSnapId") Long rsrcSnapId);

    /** 사용자 실행 제외 운항편 — 지금 운항 원천과 사용자 FS 비교 */
    List<SmltExcnExclFltDto> retrieveUserExclFltList(@Param("excnYmd") String excnYmd, @Param("fsId") String fsId,
            @Param("depId") String depId);

    List<SmltExcnChknHourDto> retrieveChknHourList(@Param("rsrcSnapId") Long rsrcSnapId, @Param("caId") String caId,
            @Param("excnYmd") String excnYmd);
}

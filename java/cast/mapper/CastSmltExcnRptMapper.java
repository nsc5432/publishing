package aoms.pm.cast.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Param;
import org.egovframe.rte.psl.dataaccess.mapper.Mapper;

import aoms.pm.cast.dto.SmltExcnChknHourDto;
import aoms.pm.cast.dto.SmltExcnExclFltDto;
import aoms.pm.cast.dto.SmltExcnFltDto;

/**
 * 요약보기 '실행경과' 조회. daily 이면 운영 원천을 실행 일자로 다시 읽고(리소스 ID 는 null),
 * 아니면 실행이 발행한 리소스 ID 로 고른다. 제외 편은 둘 다 지금 운항 원천으로 판정한다.
 */
@Mapper
public interface CastSmltExcnRptMapper {
    int retrieveExclFltCnt(@Param("daily") boolean daily, @Param("excnYmd") String excnYmd,
            @Param("fsId") String fsId, @Param("depId") String depId);

    List<SmltExcnFltDto> retrieveFltList(@Param("daily") boolean daily, @Param("excnYmd") String excnYmd,
            @Param("fsId") String fsId);

    List<SmltExcnExclFltDto> retrieveExclFltList(@Param("daily") boolean daily, @Param("excnYmd") String excnYmd,
            @Param("fsId") String fsId, @Param("depId") String depId);

    List<SmltExcnChknHourDto> retrieveChknHourList(@Param("daily") boolean daily, @Param("excnYmd") String excnYmd,
            @Param("caId") String caId);
}

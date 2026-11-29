package aoms.pm.castapi.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Param;
import org.egovframe.rte.psl.dataaccess.mapper.Mapper;

import aoms.pm.cmmn.dto.CastCounterAllocationDto;
import aoms.pm.cmmn.dto.CastFlightScheduleDto;
import aoms.pm.cmmn.dto.CastSelfCheckInCountAndBagDropDto;

/** 일일 CAST 리소스(FS001 · CA001 · SBD001) 응답 기록. 리소스별 마지막 응답 1건만 둔다. 테이블은 ddl/2026-11-29-daly-rsrc-snap.sql */
@Mapper
public interface CastDalyRsrcSnapMapper {
    long nextRsrcSnapId();

    int deleteRsrcSnap(@Param("rsrcId") String rsrcId);

    int insertRsrcSnap(@Param("rsrcSnapId") long rsrcSnapId, @Param("rsrcId") String rsrcId,
            @Param("crtrYmd") String crtrYmd, @Param("rowCnt") int rowCnt, @Param("loginIpAddr") String loginIpAddr);

    int insertFltSnap(@Param("rsrcSnapId") long rsrcSnapId, @Param("rowSnBase") int rowSnBase,
            @Param("list") List<CastFlightScheduleDto> rows, @Param("loginIpAddr") String loginIpAddr);

    int insertFltExcl(@Param("rsrcSnapId") long rsrcSnapId, @Param("baseYmd") String baseYmd,
            @Param("loginIpAddr") String loginIpAddr);

    int updateExclRowCnt(@Param("rsrcSnapId") long rsrcSnapId, @Param("exclRowCnt") int exclRowCnt);

    int insertCknctAlotSnap(@Param("rsrcSnapId") long rsrcSnapId, @Param("rowSnBase") int rowSnBase,
            @Param("list") List<CastCounterAllocationDto> rows, @Param("loginIpAddr") String loginIpAddr);

    int insertSbdAlotSnap(@Param("rsrcSnapId") long rsrcSnapId, @Param("rowSnBase") int rowSnBase,
            @Param("list") List<CastSelfCheckInCountAndBagDropDto> rows, @Param("loginIpAddr") String loginIpAddr);
}

package aoms.pm.cast.mapper;

import org.apache.ibatis.annotations.Param;
import org.egovframe.rte.psl.dataaccess.mapper.Mapper;

import aoms.pm.cast.dto.UserSmltCurrentDto;
import aoms.pm.cast.dto.UserSmltReqDto;

@Mapper
public interface CastUserSmltMapper {
    String retrieveSaveDt(UserSmltCurrentDto scope);

    int hasCurrentConditions(@Param("scope") UserSmltCurrentDto scope, @Param("area") String area);

    void insertUserReq(UserSmltReqDto dto);
}

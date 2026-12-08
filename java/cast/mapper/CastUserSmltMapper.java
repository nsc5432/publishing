package aoms.pm.cast.mapper;

import org.apache.ibatis.annotations.Param;
import org.egovframe.rte.psl.dataaccess.mapper.Mapper;

import aoms.pm.cast.dto.UserSmltCurrentDto;
import aoms.pm.cast.dto.UserSmltReqDto;
import aoms.pm.cast.dto.UserSmltRsrcSnapshotDto;

@Mapper
public interface CastUserSmltMapper {
    String retrieveSaveDt(UserSmltCurrentDto scope);

    int hasCurrentConditions(@Param("scope") UserSmltCurrentDto scope, @Param("area") String area);

    void insertUserReq(UserSmltReqDto dto);

    void insertRsrcMstr(
            @Param("rsrcTable") String rsrcTable,
            @Param("snapshot") UserSmltRsrcSnapshotDto snapshot
    );

    void insertSchdlAtrbFromDaily(UserSmltRsrcSnapshotDto dto);

    void insertSchdlAtrbFromSrc(UserSmltRsrcSnapshotDto dto);

    void insertCknctAtrb(UserSmltRsrcSnapshotDto dto);

    void updateSchdlAtrbCknctRange(UserSmltRsrcSnapshotDto dto);

    void insertSbdAtrb(UserSmltRsrcSnapshotDto dto);

    void insertSbdAtrbKiosk(UserSmltRsrcSnapshotDto dto);

    void insertDptgtAtrb(UserSmltRsrcSnapshotDto dto);

    int countScrtyCntrlDiffFromDaily(UserSmltRsrcSnapshotDto dto);

    void insertScrtyCntrlAtrb(UserSmltRsrcSnapshotDto dto);
}

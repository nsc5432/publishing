package aoms.pm.cast.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Param;
import org.egovframe.rte.psl.dataaccess.mapper.Mapper;

import aoms.pm.cast.dto.FcltWtngRsltDto;

@Mapper
public interface CastFcltWtngRsltMapper {
	int insertFcltWtngRsltList(@Param("list") List<FcltWtngRsltDto> list, @Param("loginIpAddr") String loginIpAddr);

	List<FcltWtngRsltDto> retrieveFcltWtngRsltList(
			@Param("smltId") String smltId,
			@Param("smltMdlSn") int smltMdlSn,
			@Param("tmnlId") String tmnlId,
			@Param("fcltTypeCd") String fcltTypeCd
	);
}

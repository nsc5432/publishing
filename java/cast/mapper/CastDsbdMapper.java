package aoms.pm.cast.mapper;

import java.time.LocalDateTime;
import java.util.List;

import org.apache.ibatis.annotations.Param;
import org.egovframe.rte.psl.dataaccess.mapper.Mapper;

import aoms.pm.cast.dto.BdpsgAnceRawDto;
import aoms.pm.cast.dto.ChknAlnAssignmentRawDto;
import aoms.pm.cast.dto.FcltUnitRawDto;
import aoms.pm.cast.dto.FltSmryRawDto;
import aoms.pm.cast.dto.PsgDptcnyTrnsPrfmncRawDto;
import aoms.pm.cast.dto.PsgPrcsGradeRawDto;
import aoms.pm.cast.dto.PsgWtngRawDto;
import aoms.pm.cast.dto.SmltRsltRawDto;
import aoms.pm.cast.dto.WeatherDto;

@Mapper
public interface CastDsbdMapper {
	String retrieveSmltIdByYmd(@Param("ymd") String ymd, @Param("smltType") String smltType);

	String retrieveLastCalcDt(@Param("smltId") String smltId);

	List<String> retrieveAvlTimeList(@Param("smltId") String smltId);

	FltSmryRawDto retrieveFltSmry(
			@Param("ymd") String ymd,
			@Param("tmnlIdList") List<String> tmnlIdList,
			@Param("bgnHhmm") String bgnHhmm,
			@Param("endHhmm") String endHhmm
	);

	// 상단 일일 운항계획 카드 · 터미널 패널 — 체크인 배정 조건 없는 대상 편 전체. tmnlIdList 가 null 이면 전 터미널
	FltSmryRawDto retrieveFltPlanSmry(@Param("ymd") String ymd, @Param("tmnlIdList") List<String> tmnlIdList);

	List<BdpsgAnceRawDto> retrieveHourlyBdpsgAnceList(
			@Param("ymd") String ymd,
			@Param("tmnlIdList") List<String> tmnlIdList
	);

	List<PsgDptcnyTrnsPrfmncRawDto> retrieveHourlyPsgDptcnyTrnsPrfmncList(
			@Param("ymd") String ymd,
			@Param("tmnlIdList") List<String> tmnlIdList
	);

	List<SmltRsltRawDto> retrieveRsltByHourList(
			@Param("smltId") String smltId,
			@Param("tmnlId") String tmnlId,
			@Param("upPsgFcltCdList") List<String> upPsgFcltCdList
	);

	List<SmltRsltRawDto> retrieveRsltHourSnapshotList(
			@Param("smltId") String smltId,
			@Param("tmnlId") String tmnlId,
			@Param("bgnDt") LocalDateTime bgnDt,
			@Param("endDt") LocalDateTime endDt,
			@Param("upPsgFcltCdList") List<String> upPsgFcltCdList,
			@Param("smltMdlSn") Integer smltMdlSn
	);

	List<PsgWtngRawDto> retrievePsgWtngByHourList(
			@Param("ymd") String ymd,
			@Param("tmnlId") String tmnlId,
			@Param("fcltTypeCdList") List<String> fcltTypeCdList
	);

	List<PsgWtngRawDto> retrievePsgWtngIslSumByHourList(
			@Param("ymd") String ymd,
			@Param("tmnlId") String tmnlId
	);

	List<PsgWtngRawDto> retrieveDepFcstWtngByHourList(
			@Param("smltId") String smltId,
			@Param("tmnlId") String tmnlId
	);

	List<PsgWtngRawDto> retrievePsgWtngDptgtSumByHourList(
			@Param("ymd") String ymd,
			@Param("tmnlId") String tmnlId
	);

	List<SmltRsltRawDto> retrieveRsltByUnitList(
			@Param("smltId") String smltId,
			@Param("tmnlId") String tmnlId,
			@Param("bgnDt") LocalDateTime bgnDt,
			@Param("endDt") LocalDateTime endDt,
			@Param("smltActlDt") LocalDateTime smltActlDt,
			@Param("upPsgFcltCdList") List<String> upPsgFcltCdList,
			@Param("smltMdlSn") Integer smltMdlSn
	);

	List<PsgPrcsGradeRawDto> retrievePsgPrcsGradeList(@Param("fcltGroupCd") String fcltGroupCd);

	List<ChknAlnAssignmentRawDto> retrieveChknAlnAssignmentList(
			@Param("excnYmd") String excnYmd,
			@Param("tmnlId") String tmnlId,
			@Param("bgnDt") LocalDateTime bgnDt,
			@Param("cknctAlctnRsrcId") String cknctAlctnRsrcId
	);

	List<FcltUnitRawDto> retrieveScrtyOpenCountList(
			@Param("tmnlId") String tmnlId,
			@Param("scrtyCntrlRsrcId") String scrtyCntrlRsrcId
	);

	List<FcltUnitRawDto> retrieveFcltUnitList(
			@Param("tmnlId") String tmnlId,
			@Param("upPsgFcltCdList") List<String> upPsgFcltCdList
	);

	WeatherDto retrieveWeather(@Param("ymd") String ymd);
}

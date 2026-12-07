package aoms.pm.cast.service.impl.usersmlt;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Consumer;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;

import aoms.framework.cmmn.service.SessionService;
import aoms.pm.cast.dto.ChknBoothAltmntDto;
import aoms.pm.cast.dto.ChknBoothDto;
import aoms.pm.cast.dto.ChknIslandDto;
import aoms.pm.cast.dto.DepGateDto;
import aoms.pm.cast.dto.FltPsgHourDto;
import aoms.pm.cast.dto.OprTimeDto;
import aoms.pm.cast.dto.UserSmltCustomCondDto;
import aoms.pm.cast.dto.UserSmltRsrcSnapshotDto;
import aoms.pm.cast.dto.UserSmltRsrcSnapshotDto.ChknBoothAltmntRow;
import aoms.pm.cast.dto.UserSmltRsrcSnapshotDto.ChknIslRow;
import aoms.pm.cast.dto.UserSmltRsrcSnapshotDto.DptgtRow;
import aoms.pm.cast.dto.UserSmltRsrcSnapshotDto.FltAjmtRow;
import aoms.pm.cast.dto.UserSmltRsrcSnapshotDto.OperHrRow;
import aoms.pm.cast.mapper.CastDepMapper;
import aoms.pm.cast.mapper.CastExecutionMapper;
import aoms.pm.cast.mapper.CastUserSnapshotMapper;
import aoms.pm.utils.SessionUtils;

import lombok.RequiredArgsConstructor;

/**
 * @Classname : CastUserSnapshotPublisher.java
 * @Description : 사용자 조건 → CAST 입력 리소스 snapshot 발행 (CastUserSmltServiceImpl 전용)
 *
 * @Copyright (c) 인천국제공항 통합정보시스템 아시아나IDT 컨소시엄 All right reserved.
 * <pre>
 * -----------------------------------------------------------------------------------
 * Modification Information
 * -----------------------------------------------------------------------------------
 * 수정일 / 수정자 / 수정내용
 * 2026. 08. 27. / 노세찬 / 최초작성
 * 2026. 12. 07. / 노세찬 / CastUserSnapshotService · CastUserSnapshotServiceImpl 을 CastUserSmltService 아래로 통합
 * -----------------------------------------------------------------------------------
 *
 * </pre>
 */
@Component
@RequiredArgsConstructor
public class CastUserSnapshotPublisher {
    private static final String DAILY_FLT_SCHDL_RSRC_ID = "FS001";
    private static final String FS = "FS";
    private static final String CA = "CA";
    private static final String SBD = "SBD";
    private static final String DEPARTURE_GATE = "FacilityOpeningTable_DepartureGate";
    private static final String SECURITY_CONTROL = "FacilityOpeningTable_SecurityControl";
    private static final String PS = "PS";
    private static final String OPR_YN_Y = "Y";

    // 사용자 결과를 일일 결과와 KPI 비교하므로 편집하지 않는 리소스는 일일 시뮬레이션과 같은 001 원천을 쓴다
    private static final String DAILY_RSRC_NO = "001";
    private static final String MDL_RSRC_ID = "ICN001";
    private static final String DAILY_CKNCT_SRVC_HR_RSRC_ID = "CheckinCounterServiceTime" + DAILY_RSRC_NO;
    private static final String DAILY_CHKN_TYPE_RSRC_ID = "CheckinType" + DAILY_RSRC_NO;
    private static final String DAILY_EMIGRATION_RSRC_ID = "FacilityOpeningTable_Emigration" + DAILY_RSRC_NO;
    private static final String DAILY_RPT_STNG_ATRB_ID = "ReportingProfilesTimeGroups" + DAILY_RSRC_NO;
    // 운영시간 기간은 실행일자가 아니라 CAST 조회 시점의 일일 기준일자로 고른다 (dplOperHrRows)
    private static final String DAILY_IMMIGRATION_RSRC_ID = "FacilityOpeningTable_Immigration" + DAILY_RSRC_NO;
    private static final String DAILY_TRANSFER_SECURITY_CONTROL_RSRC_ID = "FacilityOpeningTable_TransferSecurityControl" + DAILY_RSRC_NO;

    private final CastUserSnapshotMapper castUserSnapshotMapper;
    private final SessionService sessionService;
    private final CastExecutionMapper executionMapper;
    private final CastDepMapper castDepMapper;

    public UserSmltRsrcSnapshotDto publish(String smltId, String excnYmd, List<UserSmltCustomCondDto> customCondList) {
        UserSmltRsrcSnapshotDto snapshot = getSnapshot(smltId, excnYmd);
        for (UserSmltCustomCondDto cond : customCondList) addRows(snapshot, cond);
        checkDptgtLaneTemplate(snapshot);

        publishRsrc(RsrcTable.FLT_SCHDL, snapshot, this::insertSchdlAtrb);
        publishRsrc(RsrcTable.CKNCT, snapshot, castUserSnapshotMapper::insertCknctAtrb);
        castUserSnapshotMapper.updateSchdlAtrbCknctRange(snapshot);
        publishRsrc(RsrcTable.SBD, snapshot, this::insertSbdAtrb);
        publishRsrc(RsrcTable.DPTGT, snapshot, castUserSnapshotMapper::insertDptgtAtrb);
        publishScrtyCntrl(snapshot);

        return snapshot;
    }

    private void publishScrtyCntrl(UserSmltRsrcSnapshotDto snapshot) {
        if (castUserSnapshotMapper.countScrtyCntrlDiffFromDaily(snapshot) == 0) {
            snapshot.setFcltyOpngScrtyCntrlRsrcId(SECURITY_CONTROL + DAILY_RSRC_NO);
            return;
        }
        publishRsrc(RsrcTable.SCRTY_CNTRL, snapshot, castUserSnapshotMapper::insertScrtyCntrlAtrb);
    }

    private UserSmltRsrcSnapshotDto getSnapshot(String smltId, String excnYmd) {
        UserSmltRsrcSnapshotDto result = new UserSmltRsrcSnapshotDto();
        SessionUtils.setUserContext(result, sessionService);

        String rsrcNo = reserve(RsrcPool.FS);
        String psNo = reserve(RsrcPool.PS);

        result.setRsrcNo(rsrcNo);
        result.setSmltId(smltId);
        result.setExcnYmd(excnYmd);

        result.setFltSchdlRsrcId(FS + rsrcNo);
        result.setCknctAlctnRsrcId(CA + rsrcNo);
        result.setSbdCntrlAlctnId(SBD + rsrcNo);
        result.setFcltyOpngDptcnySrngRsrcId(DEPARTURE_GATE + rsrcNo);
        result.setFcltyOpngScrtyCntrlRsrcId(SECURITY_CONTROL + rsrcNo);
        result.setPrptStngRsrcId(PS + psNo);

        result.setMdlRsrcId(MDL_RSRC_ID);
        result.setCknctSrvcHrRsrcId(DAILY_CKNCT_SRVC_HR_RSRC_ID);
        result.setChknTypeRsrcId(DAILY_CHKN_TYPE_RSRC_ID);
        result.setRptStngAtrbId(DAILY_RPT_STNG_ATRB_ID);
        result.setFcltyOpngDptcnyRsrcId(DAILY_EMIGRATION_RSRC_ID);
        result.setFcltyOpngEntcnyRsrcId(DAILY_IMMIGRATION_RSRC_ID);
        result.setFcltyOpngTrScrtyCntrlRsrcId(DAILY_TRANSFER_SECURITY_CONTROL_RSRC_ID);

        result.setSrcFltSchdlRsrcId(DAILY_FLT_SCHDL_RSRC_ID);

        return result;
    }

    private String reserve(RsrcPool pool) {
        String no = executionMapper.reserveRsrcNo(pool.name(), pool.minNo, pool.maxNo);
        if (no == null) throw new IllegalStateException(pool.name() + " 리소스 번호를 모두 사용했습니다. 오래된 실행을 정리한 뒤 다시 실행해주세요.");
        return no;
    }

    private void addRows(UserSmltRsrcSnapshotDto snapshot, UserSmltCustomCondDto cond) {
        String tmnlId = cond.getTmnlId().getFcltTmnlId();
        snapshot.getTmnlGrpIdList().add(tmnlId);
        for (FltPsgHourDto hour : list(cond.getFlt().getHourList())) {
            snapshot.getFltAjmtList().add(new FltAjmtRow(tmnlId, hour.getBgnTime().substring(0, 2), hour.getAjmtRt()));
        }
        for (ChknIslandDto island : list(cond.getChkn().getIslandList())) {
            snapshot.getChknIslList().add(new ChknIslRow(tmnlId, island.getIsland(), island.getKioskCnt(), island.getBagDropCnt()));
            for (ChknBoothDto booth : list(island.getBoothList())) {
                List<ChknBoothAltmntDto> altmntList = list(booth.getAltmntList());
                for (int i = 0; i < altmntList.size(); i++) {
                    ChknBoothAltmntDto altmnt = altmntList.get(i);
                    snapshot.getChknBoothAltmntList().add(new ChknBoothAltmntRow(tmnlId, island.getIsland(), booth.getBoothNo(), i + 1,
                            altmnt.getAlnCd(), altmnt.getOperBgngHour(), altmnt.getOperEndHour()));
                }
            }
        }
        for (DepGateDto gate : list(cond.getDep().getDptgtList())) {
            snapshot.getDptgtList().add(new DptgtRow(tmnlId, gate.getDptgtNo(), gate.getOprYn(), gate.getScshCntom(), gate.getGnrlSrchCntom(), gate.getSmartPassSrchCntom()));
            addOperHrRows(snapshot.getDptgtOperHrList(), tmnlId, gate.getDptgtNo(), gate.getOprTimeList());
        }
    }

    private void checkDptgtLaneTemplate(UserSmltRsrcSnapshotDto snapshot) {
        Map<String, Set<String>> baseGateMap = new HashMap<>();
        for (DptgtRow row : snapshot.getDptgtList()) {
            if (!OPR_YN_Y.equals(row.getOprYn())) continue;
            Set<String> baseGates = baseGateMap.computeIfAbsent(row.getTmnlId(), tmnlId -> castDepMapper.retrieveBaseLaneCntList(tmnlId)
                    .stream().map(DepGateDto::getDptgtNo).collect(Collectors.toSet()));
            if (!baseGates.contains(row.getDptgtNo())) throw new IllegalStateException("출국장 " + row.getDptgtNo() + " 레인 기준정보(" + DEPARTURE_GATE + DAILY_RSRC_NO + ")가 없습니다.");
        }
    }

    private void addOperHrRows(List<OperHrRow> rows, String tmnlId, String fcltCd, List<OprTimeDto> oprTimeList) {
        List<OprTimeDto> values = list(oprTimeList);
        for (int i = 0; i < values.size(); i++) {
            rows.add(new OperHrRow(tmnlId, fcltCd, i + 1, values.get(i).getOperBgngHour(), values.get(i).getOperEndHour()));
        }
    }

    private <T> List<T> list(List<T> values) { return values == null ? List.of() : values; }

    private void publishRsrc(
            RsrcTable table,
            UserSmltRsrcSnapshotDto snapshot,
            Consumer<UserSmltRsrcSnapshotDto> insertAtrb
    ) {
        castUserSnapshotMapper.insertRsrcMstr(table.name(), snapshot);
        insertAtrb.accept(snapshot);
    }

    private void insertSchdlAtrb(UserSmltRsrcSnapshotDto snapshot) {

        if (isDailyOperative(snapshot.getSrcFltSchdlRsrcId())) {
            castUserSnapshotMapper.insertSchdlAtrbFromDaily(snapshot);
            return;
        }

        castUserSnapshotMapper.insertSchdlAtrbFromSrc(snapshot);
    }

    private void insertSbdAtrb(UserSmltRsrcSnapshotDto snapshot) {

        castUserSnapshotMapper.insertSbdAtrb(snapshot);
        castUserSnapshotMapper.insertSbdAtrbKiosk(snapshot);
    }

    private boolean isDailyOperative(String srcFltSchdlRsrcId) {
        return srcFltSchdlRsrcId == null || srcFltSchdlRsrcId.isEmpty()
                || DAILY_FLT_SCHDL_RSRC_ID.equals(srcFltSchdlRsrcId);
    }

    private enum RsrcTable {
        FLT_SCHDL,
        CKNCT,
        SBD,
        DPTGT,
        SCRTY_CNTRL
    }

    // 001 기준정보 / 002~499 Cast 설정 카테고리 / 999 전처리 결과와 겹치지 않게 PS 는 500~998 만 쓴다
    private enum RsrcPool {
        FS(2, 999),
        PS(500, 998);

        private final int minNo;
        private final int maxNo;

        RsrcPool(int minNo, int maxNo) {
            this.minNo = minNo;
            this.maxNo = maxNo;
        }
    }
}

package aoms.pm.cast.service.impl;

import java.util.ArrayList;
import java.util.List;
import java.util.HashSet;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import aoms.framework.cmmn.service.SessionService;
import aoms.pm.cast.domains.MapLayout;
import aoms.pm.cast.dto.*;
import aoms.pm.cast.enums.*;
import aoms.pm.cast.mapper.*;
import aoms.pm.cast.service.*;
import aoms.pm.cast.service.impl.usersmlt.CastUserChknCond;
import aoms.pm.cast.service.impl.usersmlt.CastUserDepCond;
import aoms.pm.cast.service.impl.usersmlt.CastUserFltPsgCond;
import aoms.pm.cast.service.impl.usersmlt.CastUserSnapshotPublisher;
import aoms.pm.cast.service.support.CastExcnContext;
import aoms.pm.utils.SessionUtils;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(rollbackFor = Exception.class)
public class CastUserSmltServiceImpl implements CastUserSmltService {
    private static final String EMPTY = "";
    private final CastExcnContext excnContext;
    private final CastUserSmltMapper castUserSmltMapper;
    private final CastUserSnapshotPublisher snapshotPublisher;
    private final CastUserFltPsgCond fltPsgCond;
    private final CastUserChknCond chknCond;
    private final CastUserDepCond depCond;
    private final SessionService sessionService;

    @Override
    public UserSmltInfoDto retrieveUserSmltInfo(UserSmltInfoSearchDto scope) {
        excnContext.scope(scope);
        UserSmltInfoDto result = new UserSmltInfoDto();
        result.setYmd(scope.getYmd());
        result.setSaveDt(emptyIfNull(castUserSmltMapper.retrieveSaveDt(scope)));
        result.setSmltFlfmtSttsCd(EMPTY);
        return result;
    }
    @Override
    public UserSmltFltPsgDto retrieveFltPsgInfo(UserSmltFltPsgSearchDto searchDto) {
        return fltPsgCond.retrieveFltPsgInfo(searchDto);
    }
    @Override
    public UserSmltChknDto retrieveChknCounterInfo(UserSmltChknSearchDto searchDto) {
        return chknCond.retrieveChknCounterInfo(searchDto);
    }
    @Override
    public UserSmltDepDto retrieveDepInfo(UserSmltDepSearchDto searchDto) {
        return depCond.retrieveDepInfo(searchDto);
    }
    @Override
    public JsonResponse saveFltPsgInfo(UserSmltFltPsgSaveDto saveDto) {
        return fltPsgCond.saveFltPsgInfo(saveDto);
    }
    @Override
    public JsonResponse saveChknCounterInfo(UserSmltChknSaveDto saveDto) {
        return chknCond.saveChknCounterInfo(saveDto);
    }
    @Override
    public JsonResponse saveDepInfo(UserSmltDepSaveDto saveDto) {
        return depCond.saveDepInfo(saveDto);
    }
    @Override
    public UserSmltFcltMapDto retrieveFcltMap(UserSmltFcltMapSearchDto searchDto) {
        UserSmltFcltMapDto result = new UserSmltFcltMapDto();
        result.setTmnlId(searchDto.getTmnlId().getValue());
        result.setFcltType(searchDto.getFcltType());
        result.setIsland(emptyIfNull(searchDto.getIsland()));
        result.setMarkerList(getMarkerList(searchDto.getTmnlId(), searchDto.getFcltType(), searchDto.getIsland()));
        return result;
    }
    @Override
    public UserSmltExecDto executeUserSmlt(UserSmltExecSearchDto request) {
        excnContext.validateYmd(request.getYmd());
        List<TerminalKind> targets = targetTerminals(request.getTmnlIdList());
        validateEdits(request.getFltPsgList(), request.getYmd(), targets);
        validateEdits(request.getChknList(), request.getYmd(), targets);
        validateEdits(request.getDepList(), request.getYmd(), targets);
        
        for (UserSmltFltPsgSaveDto edit : list(request.getFltPsgList())) 
            requireSuccess(fltPsgCond.saveFltPsgInfo(edit));

        for (UserSmltChknSaveDto edit : list(request.getChknList())) 
            requireSuccess(chknCond.saveChknCounterInfo(edit));
        
        for (UserSmltDepSaveDto edit : list(request.getDepList())) 
            requireSuccess(depCond.saveDepInfo(edit));

        String id = excnContext.nextId();
        List<UserSmltCustomCondDto> customCondList = new ArrayList<>();

        for (TerminalKind terminal : targets)
            customCondList.add(resolveTerminal(request.getYmd(), terminal));

        if (customCondList.stream().allMatch(cond -> cond.getFlt().getFltCnt() == 0))
            throw new IllegalStateException(terminalLabel(targets) + " " + request.getYmd() + " 운항 운영자료가 없습니다.");

        UserSmltRsrcSnapshotDto snapshot = snapshotPublisher.publish(id, request.getYmd(), customCondList);
        
        String reqId = excnContext.requestId(id);
        castUserSmltMapper.insertUserReq(getUserReq(id, reqId, request.getYmd(), snapshot));
        
        UserSmltExecDto result = new UserSmltExecDto();
        result.setSmltId(id);
        result.setSmltReqId(reqId);
        result.setSmltFlfmtSttsCd(SmltExecStatus.WAITING);
        result.setSmltFlfmtBgngDt(EMPTY);
        return result;
    }
    private UserSmltCustomCondDto resolveTerminal(String ymd, TerminalKind terminal) {
        UserSmltFltPsgSearchDto fltQuery = new UserSmltFltPsgSearchDto();
        fltQuery.setYmd(ymd);
        fltQuery.setTmnlId(terminal);
        
        UserSmltChknSearchDto chknQuery = new UserSmltChknSearchDto();
        chknQuery.setYmd(ymd);
        chknQuery.setTmnlId(terminal);
        
        UserSmltDepSearchDto depQuery = new UserSmltDepSearchDto();
        depQuery.setYmd(ymd);
        depQuery.setTmnlId(terminal);
        
        UserSmltFltPsgDto flt = fltPsgCond.retrieveFltPsgInfo(fltQuery);
        UserSmltChknDto chkn = chknCond.retrieveChknCounterInfo(chknQuery);
        UserSmltDepDto dep = depCond.retrieveDepInfo(depQuery);
        
        requireSuccess(flt);
        requireSuccess(chkn);
        requireSuccess(dep);
        
        // 운항편이 없는 날은 체크인 배정도 비어 있어 아래 검사로 실행 전체가 막힌다. 전 터미널 0편 여부는 호출부가 본다
        if (flt.getFltCnt() == 0)
            return new UserSmltCustomCondDto(terminal, flt, chkn, dep);

        if (!hasCurrentConditions(chknQuery, "CHKN") &&chkn.getIslandList().stream().noneMatch(island -> island.getBoothList().stream().anyMatch(booth -> !booth.getAltmntList().isEmpty())))
            throw new IllegalStateException(terminal.getValue() + " 체크인 운영자료가 없습니다.");
        
        if (!hasCurrentConditions(depQuery, "DEP") &&dep.getDptgtList().stream().noneMatch(gate -> !gate.getOprTimeList().isEmpty()))
            throw new IllegalStateException(terminal.getValue() + " 출국장 운영자료가 없습니다.");
        
        return new UserSmltCustomCondDto(terminal, flt, chkn, dep);
    }
    private boolean hasCurrentConditions(UserSmltCurrentDto scope, String area) { return castUserSmltMapper.hasCurrentConditions(scope, area) > 0; }
    private String terminalLabel(List<TerminalKind> terminals) {
        List<String> values = new ArrayList<>();
        for (TerminalKind terminal : terminals) values.add(terminal.getValue());
        return String.join(" · ", values);
    }
    private <T> List<T> list(List<T> values) { return values == null ? List.of() : values; }
    private List<TerminalKind> targetTerminals(List<TerminalKind> tmnlIdList) {
        List<TerminalKind> values = list(tmnlIdList);
        if (values.isEmpty() || values.contains(null) || new HashSet<>(values).size() != values.size())
            throw new IllegalStateException("실행 대상 터미널을 확인해주세요.");

        List<TerminalKind> result = new ArrayList<>();
        for (TerminalKind terminal : TerminalKind.getList())
            if (values.contains(terminal)) result.add(terminal);
        return result;
    }
    private void validateEdits(List<? extends UserSmltCurrentDto> edits, String ymd, List<TerminalKind> targets) {
        Set<TerminalKind> terminals = new HashSet<>();
        for (UserSmltCurrentDto edit : list(edits)) {
            if (edit == null || edit.getTmnlId() == null || !terminals.add(edit.getTmnlId())) throw new IllegalStateException("변경 영역의 터미널이 중복되거나 누락됐습니다.");
            if (!targets.contains(edit.getTmnlId())) throw new IllegalStateException("실행 대상이 아닌 터미널의 변경 영역이 있습니다.");
            edit.setYmd(ymd);
        }
    }
    private void requireSuccess(JsonResponse response) {
        if (response.isError()) throw new IllegalStateException(response.getErrorMessage());
    }
    private List<MapMarkerDto> getMarkerList(TerminalKind tmnlId, FcltType fcltType, String targetIslandCd) {
        List<MapMarkerDto> result = new ArrayList<>();

        if (fcltType == FcltType.DEP || fcltType == FcltType.SC) {
            for (String dptgtNo : MapLayout.dptgtNoList(tmnlId)) {
                result.add(MapLayout.dptgtMarker(tmnlId, dptgtNo));
            }

            return result;
        }

        for (String islandCd : MapLayout.islandCdList(tmnlId)) {

            if (targetIslandCd != null && !targetIslandCd.isEmpty() && !targetIslandCd.equals(islandCd)) {
                continue;
            }

            result.add(MapLayout.chknMarker(tmnlId, islandCd));
        }

        return result;
    }

    private UserSmltReqDto getUserReq(String smltId, String smltReqId, String excnYmd, UserSmltRsrcSnapshotDto snapshot) {
        UserSmltReqDto result = new UserSmltReqDto();
        SessionUtils.setUserContext(result, sessionService);

        result.setSmltReqId(smltReqId);
        result.setSmltId(smltId);
        result.setExcnYmd(excnYmd);

        result.setMdlRsrcId(snapshot.getMdlRsrcId());
        result.setFltSchdlRsrcId(snapshot.getFltSchdlRsrcId());
        result.setCknctAlctnRsrcId(snapshot.getCknctAlctnRsrcId());
        result.setSbdCntrlAlctnId(snapshot.getSbdCntrlAlctnId());
        result.setPrptStngRsrcId(snapshot.getPrptStngRsrcId());
        result.setFcltyOpngDptcnySrngRsrcId(snapshot.getFcltyOpngDptcnySrngRsrcId());
        result.setFcltyOpngDptcnyRsrcId(snapshot.getFcltyOpngDptcnyRsrcId());
        result.setFcltyOpngEntcnyRsrcId(snapshot.getFcltyOpngEntcnyRsrcId());
        result.setFcltyOpngScrtyCntrlRsrcId(snapshot.getFcltyOpngScrtyCntrlRsrcId());
        result.setFcltyOpngTrScrtyCntrlRsrcId(snapshot.getFcltyOpngTrScrtyCntrlRsrcId());
        result.setCknctSrvcHrRsrcId(snapshot.getCknctSrvcHrRsrcId());
        result.setChknTypeRsrcId(snapshot.getChknTypeRsrcId());
        result.setRptStngAtrbId(snapshot.getRptStngAtrbId());

        return result;
    }

    private String emptyIfNull(String value) { return value == null ? EMPTY : value; }
}

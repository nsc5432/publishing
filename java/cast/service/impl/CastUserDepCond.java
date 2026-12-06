package aoms.pm.cast.service.impl;

import static java.util.stream.Collectors.toList;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;

import aoms.pm.cast.dto.DepFcltRawDto;
import aoms.pm.cast.dto.DepGateDto;
import aoms.pm.cast.dto.JsonResponse;
import aoms.pm.cast.dto.SmltStngDto;
import aoms.pm.cast.dto.OprTimeDto;
import aoms.pm.cast.dto.SmltKpiDto;

import aoms.pm.cast.dto.UserDepOperHrRawDto;
import aoms.pm.cast.dto.UserSmltDepDto;
import aoms.pm.cast.dto.UserSmltDepSaveDto;
import aoms.pm.cast.dto.UserSmltDepSearchDto;
import aoms.pm.cast.dto.WaitPsgDto;
import aoms.pm.cast.enums.TerminalKind;
import aoms.pm.cast.mapper.CastDepMapper;
import aoms.pm.cast.service.support.CastBaseRsrcSupport;
import aoms.pm.cast.service.support.CastExecutionSupport;
import aoms.pm.cast.service.support.CastResourceConditionSupport;
import aoms.pm.cast.service.support.CastSmltSupport;

import aoms.pm.utils.TimeBucketUtils;

import lombok.RequiredArgsConstructor;

/**
 * @Classname : CastUserDepCond.java
 * @Description : 사용자 시뮬레이션 출국장 조건 조회 / 저장 (CastUserSmltServiceImpl 전용)
 *
 * @Copyright (c) 인천국제공항 통합정보시스템 아시아나IDT 컨소시엄 All right reserved.
 * <pre>
 * -----------------------------------------------------------------------------------
 * Modification Information
 * -----------------------------------------------------------------------------------
 * 수정일 / 수정자 / 수정내용
 * 2026. 03. 12. / 노세찬 / 최초작성
 * 2026. 12. 07. / 노세찬 / CastDepService · CastDepServiceImpl 을 CastUserSmltService 아래로 통합,
 *                          일일 운영자료 출국장 조건은 CastBaseRsrcSupport 로 이동
 * -----------------------------------------------------------------------------------
 *
 * </pre>
 */
@Component
@RequiredArgsConstructor
class CastUserDepCond {
    private static final List<String> UP_PSG_FCLT_CD_LIST = List.of("LGT");
    private static final String OPR_YN_Y = "Y";
    private static final String OPR_YN_N = "N";
    private static final int HOUR_PER_DAY = 24;
    private static final int PERCENT = 100;

    private final CastSmltSupport castSmltSupport;
    private final CastBaseRsrcSupport castBaseRsrcSupport;
    private final CastDepMapper castDepMapper;
    private final CastExecutionSupport executionSupport;
    private final CastResourceConditionSupport resourceConditionSupport;

    public UserSmltDepDto retrieveDepInfo(UserSmltDepSearchDto searchDto) {
        if (searchDto.getTmnlId() == null) throw new IllegalStateException("터미널을 지정해주세요.");
        SmltStngDto refs = searchDto.getSmltId() != null && !searchDto.getSmltId().isBlank()
                ? executionSupport.resources(searchDto.getSmltId(), searchDto.getTmnlId().getFcltTmnlId()) : null;
        if (refs == null) executionSupport.scope(searchDto);
        else searchDto.setYmd(refs.getExcnYmd());
        UserSmltDepDto result = new UserSmltDepDto();
        TerminalKind tmnlId = searchDto.getTmnlId();
        String fcltTmnlId = tmnlId.getFcltTmnlId();

        List<DepGateDto> dptgtList = refs == null
                ? getGateList(searchDto, fcltTmnlId)
                : resourceConditionSupport.gates(refs, fcltTmnlId);
        List<Integer> oprScCntList = getOprScCntList(dptgtList);
        List<WaitPsgDto> waitList = castSmltSupport.retrieveWaitPsgList(executionSupport.baseId(searchDto.getYmd()), fcltTmnlId, UP_PSG_FCLT_CD_LIST);

        SmltKpiDto kpi = castSmltSupport.retrieveSmltKpi(executionSupport.baseId(searchDto.getYmd()), fcltTmnlId, UP_PSG_FCLT_CD_LIST);
        kpi.setUtilRate(getUtilRate(dptgtList));

        result.setTmnlId(tmnlId.getValue());
        result.setPeakScshCntom(oprScCntList.stream().mapToInt(Integer::intValue).max().orElse(0));
        result.setWaitMaxCnt(waitList.stream().mapToInt(WaitPsgDto::getWaitPsgCnt).max().orElse(0));
        result.setDptgtList(dptgtList);
        result.setWaitList(waitList);
        result.setKpi(kpi);

        return result;
    }

    public JsonResponse saveDepInfo(UserSmltDepSaveDto saveDto) {
        executionSupport.scope(saveDto);

        JsonResponse validationError = validate(saveDto);

        if (validationError != null) {
            return validationError;
        }

        saveDto.setFcltTmnlId(saveDto.getTmnlId().getFcltTmnlId());
        saveDto.setDptgtList(normalizeDepList(saveDto.getDptgtList()));

        castDepMapper.deleteUserDepOperHrList(saveDto);
        castDepMapper.deleteUserDepList(saveDto);

        if (saveDto.getDptgtList().isEmpty()) {
            return new JsonResponse();
        }

        castDepMapper.insertUserDepList(saveDto);

        if (saveDto.getDptgtList().stream().anyMatch(gate -> !gate.getOprTimeList().isEmpty())) {
            castDepMapper.insertUserDepOperHrList(saveDto);
        }

        return new JsonResponse();
    }

    private List<DepGateDto> getGateList(UserSmltDepSearchDto scope, String fcltTmnlId) {
        List<DepGateDto> saved = new ArrayList<>(getSavedGateMap(scope).values());
        if (saved.isEmpty()) return castBaseRsrcSupport.retrieveBaseGateList(scope.getYmd(), fcltTmnlId);
        Map<String, String> names = castBaseRsrcSupport.retrieveDepFcltList(fcltTmnlId).stream()
            .collect(Collectors.toMap(DepFcltRawDto::getDptgtNo, DepFcltRawDto::getDptgtNm));
        saved.forEach(gate -> gate.setDptgtNm(names.getOrDefault(gate.getDptgtNo(), gate.getDptgtNo())));
        return saved;
    }

    private Map<String, DepGateDto> getSavedGateMap(UserSmltDepSearchDto scope) {
        Map<String, DepGateDto> result = new LinkedHashMap<>();
        List<DepGateDto> savedList = castDepMapper.retrieveUserDepList(scope);

        if (savedList.isEmpty()) {
            return result;
        }

        Map<String, List<UserDepOperHrRawDto>> operHrMap = castDepMapper.retrieveUserDepOperHrList(scope)
                .stream().collect(Collectors.groupingBy(UserDepOperHrRawDto::getDptgtNo));

        for (DepGateDto saved : savedList) {
            saved.setDptgtNm(saved.getDptgtNo());
            saved.setOprTimeList(operHrMap.getOrDefault(saved.getDptgtNo(), new ArrayList<>()).stream()
                    .map(operHr -> new OprTimeDto()
                            .withOperBgngHour(operHr.getOperBgngHour())
                            .withOperEndHour(operHr.getOperEndHour()))
                    .collect(toList()));

            result.put(saved.getDptgtNo(), saved);
        }

        return result;
    }

    private List<Integer> getOprScCntList(List<DepGateDto> dptgtList) {
        List<Integer> result = new ArrayList<>();

        for (String hour : TimeBucketUtils.hourList()) {
            int hourValue = Integer.parseInt(hour);
            result.add(dptgtList.stream()
                    .filter(gate -> isOpr(gate, hourValue))
                    .mapToInt(DepGateDto::getScshCntom)
                    .sum());
        }

        return result;
    }

    private boolean isOpr(DepGateDto gate, int hour) {
        return OPR_YN_Y.equals(gate.getOprYn())
                && gate.getOprTimeList().stream()
                        .anyMatch(oprTime -> oprTime.getOperBgngHour() <= hour && hour < oprTime.getOperEndHour());
    }

    private int getUtilRate(List<DepGateDto> dptgtList) {
        if (dptgtList.isEmpty()) {
            return 0;
        }

        int oprGateHour = 0;

        for (String hour : TimeBucketUtils.hourList()) {
            int hourValue = Integer.parseInt(hour);
            oprGateHour += (int) dptgtList.stream().filter(gate -> isOpr(gate, hourValue)).count();
        }

        return oprGateHour * PERCENT / (dptgtList.size() * HOUR_PER_DAY);
    }

    private JsonResponse validate(UserSmltDepSaveDto saveDto) {
        if (saveDto.getLoginUserId() == null) {
            return new JsonResponse().error("로그인을 진행해주세요.");
        }

        if (saveDto.getYmd() == null || saveDto.getYmd().isEmpty() || saveDto.getTmnlId() == null) {
            return new JsonResponse().error("저장 대상 시뮬레이션이 지정되지 않았습니다.");
        }

        return null;
    }

    private List<DepGateDto> normalizeDepList(List<DepGateDto> dptgtList) {
        if (dptgtList == null) {
            return new ArrayList<>();
        }

        List<DepGateDto> result = dptgtList.stream()
                .filter(gate -> gate.getDptgtNo() != null && !gate.getDptgtNo().isEmpty())
                .collect(toList());

        for (DepGateDto gate : result) {
            gate.setOprYn(OPR_YN_Y.equals(gate.getOprYn()) ? OPR_YN_Y : OPR_YN_N);
            gate.setOprTimeList(gate.getOprTimeList() != null ? gate.getOprTimeList() : new ArrayList<>());
        }

        return result;
    }
}

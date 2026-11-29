package aoms.pm.castapi.service;

import java.util.List;

import aoms.pm.cmmn.dto.CastCounterAllocationDto;
import aoms.pm.cmmn.dto.CastFlightScheduleDto;
import aoms.pm.cmmn.dto.CastSelfCheckInCountAndBagDropDto;

/**
 * 일일 CAST 리소스(FS001 · CA001 · SBD001) 응답 기록. 리소스별 마지막 응답 1건만 두고(DELETE 후 INSERT)
 * 요약보기 실행경과는 금일 일자 일일 실행에서만 읽는다.
 * CAST 가 LastModified 로 리소스를 다시 받지 않을 수 있어 결과 수신 때 기록을 실행에 묶지 않는다.
 */
public interface CastDalyRsrcSnapService {
    /** FS001 로 보낸 운항편과 그때 빠진 출발편 · 사유를 별도 트랜잭션으로 남긴다 */
    void saveFlightSchedule(String crtrYmd, List<CastFlightScheduleDto> rows, String loginIpAddr);

    /** CA001 로 보낸 배정을 별도 트랜잭션으로 남긴다 */
    void saveCounterAllocation(String crtrYmd, List<CastCounterAllocationDto> rows, String loginIpAddr);

    /** SBD001 로 보낸 키오스크 · SBD 배정을 별도 트랜잭션으로 남긴다 */
    void saveSbdAllocation(String crtrYmd, List<CastSelfCheckInCountAndBagDropDto> rows, String loginIpAddr);
}

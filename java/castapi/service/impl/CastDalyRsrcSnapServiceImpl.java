package aoms.pm.castapi.service.impl;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import aoms.pm.castapi.mapper.CastDalyRsrcSnapMapper;
import aoms.pm.castapi.service.CastDalyRsrcSnapService;
import aoms.pm.cmmn.dto.CastCounterAllocationDto;
import aoms.pm.cmmn.dto.CastFlightScheduleDto;
import aoms.pm.cmmn.dto.CastSelfCheckInCountAndBagDropDto;

import lombok.RequiredArgsConstructor;

@Service("castDalyRsrcSnapService")
@RequiredArgsConstructor
public class CastDalyRsrcSnapServiceImpl implements CastDalyRsrcSnapService {
    private static final String FS_RSRC_ID = "FS001";
    private static final String CA_RSRC_ID = "CA001";
    private static final String SBD_RSRC_ID = "SBD001";
    // UNION ALL 한 문장의 행 수. 바인드 수(행당 15개 안팎)와 SQL 길이를 제한한다
    private static final int CHUNK_SIZE = 500;

    @FunctionalInterface
    private interface ChunkInsert<T> {
        void insert(long rsrcSnapId, int rowSnBase, List<T> chunk);
    }

    private final CastDalyRsrcSnapMapper snapMapper;

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW, rollbackFor = Exception.class)
    public void saveFlightSchedule(String crtrYmd, List<CastFlightScheduleDto> rows, String loginIpAddr) {
        long rsrcSnapId = saveRows(FS_RSRC_ID, crtrYmd, rows, loginIpAddr,
                (id, base, chunk) -> snapMapper.insertFltSnap(id, base, chunk, loginIpAddr));
        int exclRowCnt = snapMapper.insertFltExcl(rsrcSnapId, crtrYmd, loginIpAddr);
        snapMapper.updateExclRowCnt(rsrcSnapId, exclRowCnt);
    }

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW, rollbackFor = Exception.class)
    public void saveCounterAllocation(String crtrYmd, List<CastCounterAllocationDto> rows, String loginIpAddr) {
        saveRows(CA_RSRC_ID, crtrYmd, rows, loginIpAddr,
                (id, base, chunk) -> snapMapper.insertCknctAlotSnap(id, base, chunk, loginIpAddr));
    }

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW, rollbackFor = Exception.class)
    public void saveSbdAllocation(String crtrYmd, List<CastSelfCheckInCountAndBagDropDto> rows, String loginIpAddr) {
        saveRows(SBD_RSRC_ID, crtrYmd, rows, loginIpAddr,
                (id, base, chunk) -> snapMapper.insertSbdAlotSnap(id, base, chunk, loginIpAddr));
    }

    private <T> long saveRows(String rsrcId, String crtrYmd, List<T> rows, String loginIpAddr, ChunkInsert<T> insert) {
        long rsrcSnapId = snapMapper.nextRsrcSnapId();
        snapMapper.insertRsrcSnap(rsrcSnapId, rsrcId, crtrYmd, rows.size(), loginIpAddr);
        for (int from = 0; from < rows.size(); from += CHUNK_SIZE) {
            int to = Math.min(from + CHUNK_SIZE, rows.size());
            insert.insert(rsrcSnapId, from, rows.subList(from, to));
        }
        return rsrcSnapId;
    }
}

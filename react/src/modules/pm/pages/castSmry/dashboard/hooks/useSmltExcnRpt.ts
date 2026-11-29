import { useMemo, useState } from 'react';
import { dashboardService } from '@/api/pm/services/dashboard.service';
import { unwrap } from '@/api/pm/result';
import { useFetched } from '@/hooks/useFetched';
import type { SmltType } from '@/types/api.types';
import type { SmltExcnRptView } from '../types';
import { toSmltExcnRptView } from '../view';

interface ExcnRptRequest {
    smltId: string;
    smltType: SmltType;
}

const FAIL = '실행경과를 불러오지 못했습니다.';

function loadExcnRpt(request: ExcnRptRequest) {
    return dashboardService.getSmltExcnRpt(request.smltId, request.smltType).then((dto) => unwrap(dto, FAIL));
}

/** 팝업을 열 때마다 새로 마운트되므로 첫 요청은 열 때의 실행 ID 로 고정한다 */
export function useSmltExcnRpt(smltId: string, smltType: SmltType) {
    const [request, setRequest] = useState<ExcnRptRequest>(() => ({ smltId, smltType }));
    const fetched = useFetched(request, loadExcnRpt, FAIL);

    const view = useMemo<SmltExcnRptView | null>(() => (fetched.data ? toSmltExcnRptView(fetched.data) : null), [fetched.data]);

    // 같은 조건이어도 새 요청 객체를 만들어 useFetched 가 다시 부르게 한다
    const retry = () => setRequest((current) => ({ ...current }));

    return { view, error: fetched.error, retry };
}

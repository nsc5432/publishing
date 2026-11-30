import './dashboard.css';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Lnb } from '@/components/lnb';
import { useErrorAlert } from '@/hooks/useErrorAlert';
import { usePageScope } from '@/hooks/usePageScope';
import { useSmltScope } from '@/modules/pm/hooks/useSmltScope';
import type { DsbdCategory } from '@/types/api.types';
import { FcltQueueScenarioModal } from './components/FcltQueueScenarioModal';
import { HeaderSummary } from './components/HeaderSummary';
import { SmltExcnRptModal } from './components/SmltExcnRptModal';
import { TerminalSummary } from './components/TerminalSummary';
import { Topbar } from './components/Topbar';
import { defaultTime, todayYmd } from '@/lib/format';
import { useBaseInfo } from '@/hooks/useBaseInfo';
import { loadingBar } from '@/lib/loading-bar';
import { toCalcDateTime, toPlanDate, toSimulationType } from './view';
import { useDayOverview, usePrimeTime, useTerminalPanel, type DashboardQuery, type PrimeTimeQuery } from './hooks/useDashboardData';
import { useExecDetail } from './hooks/useExecDetail';
import { useFitToViewport } from './hooks/useFitToViewport';
import type { FcltCardType, FcltQueueTarget, TerminalKind } from './types';

type PrimeTimeRequest = Pick<PrimeTimeQuery, 'ymd' | 'category'>;

type TerminalQueries = Record<TerminalKind, DashboardQuery>;

interface ActivePrimeTime {
    category: DsbdCategory;
    times: Record<TerminalKind, string>;
}

const USER_SMLT_CONFIG_PATH = '/rui/pm/user-smlt/config';

const FCLT_DETAIL_VIEW = {
    CHKN: 'checkinCounter',
    DEP: 'departureHall',
} as const satisfies Record<FcltCardType, string>;

const DEFAULT_CATEGORY: DsbdCategory = 'PSG';

function Dashboard() {
    usePageScope('dashboard');
    useFitToViewport();
    const navigate = useNavigate();

    const [searchParams, setSearchParams] = useSearchParams();
    const { smltId: targetSmltId, smltType: targetSmltType, pathOf } = useSmltScope();

    const [ymd, setYmd] = useState(() => searchParams.get('ymd') || todayYmd());
    const [draftYmd, setDraftYmd] = useState(ymd);
    const { data: baseInfo, error: baseError, responseSeq: baseResponseSeq, isForQuery: isBaseInfoForQuery } = useBaseInfo(ymd, targetSmltId, targetSmltType);

    const simulationType = toSimulationType(targetSmltType);
    const isUserSmlt = simulationType === 'user';

    const { data: execDetail } = useExecDetail(isUserSmlt ? targetSmltId : '');

    const [query, setQuery] = useState<DashboardQuery | null>(null);
    const [terminalQueries, setTerminalQueries] = useState<TerminalQueries | null>(null);
    const [category, setCategory] = useState<DsbdCategory>(DEFAULT_CATEGORY);
    const [activePrimeTime, setActivePrimeTime] = useState<ActivePrimeTime | null>(null);
    const [primeTimeRequest, setPrimeTimeRequest] = useState<PrimeTimeRequest | null>(null);
    const [primeTimeStartSeq, setPrimeTimeStartSeq] = useState(0);
    const [fcltQueueTarget, setFcltQueueTarget] = useState<FcltQueueTarget | null>(null);
    const [isExcnRptOpen, setIsExcnRptOpen] = useState(false);

    useEffect(() => {
        setFcltQueueTarget(null);
    }, [query, terminalQueries]);

    useEffect(() => {
        if (!baseInfo || !isBaseInfoForQuery) return;

        const baseQuery = { smltId: baseInfo.smltId, ymd: baseInfo.ymd, hhmm: defaultTime(baseInfo.avlTimes) };
        setQuery(baseQuery);
        setTerminalQueries({ T1: baseQuery, T2: baseQuery });
    }, [baseInfo, isBaseInfoForQuery]);

    const primeTimeQuery = useMemo<PrimeTimeQuery | null>(() => {
        if (!primeTimeRequest || !baseInfo || !isBaseInfoForQuery || (isUserSmlt ? baseInfo.ymd : ymd) !== primeTimeRequest.ymd) return null;

        return { ...primeTimeRequest, smltId: baseInfo.smltId, ymd: baseInfo.ymd };
    }, [primeTimeRequest, baseInfo, isBaseInfoForQuery, isUserSmlt, ymd]);
    const { data: primeTimeResult, error: primeTimeError, responseSeq: primeTimeResponseSeq } = usePrimeTime(primeTimeQuery);
    const isPrimeTimeFailed = primeTimeError !== '' && primeTimeResponseSeq !== primeTimeStartSeq;
    const isPrimeTimeLoading = primeTimeRequest !== null && !isPrimeTimeFailed;

    useEffect(() => {
        if (!isPrimeTimeLoading) return;

        loadingBar.start();

        return () => {
            setTimeout(() => loadingBar.done());
        };
    }, [isPrimeTimeLoading]);

    useEffect(() => {
        if (!primeTimeResult || primeTimeResult.query !== primeTimeQuery) return;

        const { smltId, ymd, category: primeTimeCategory } = primeTimeResult.query;
        const { times } = primeTimeResult;

        setTerminalQueries((prev) => ({
            T1: { smltId, ymd, hhmm: times.T1 || prev?.T1.hhmm || times.T2 },
            T2: { smltId, ymd, hhmm: times.T2 || prev?.T2.hhmm || times.T1 },
        }));
        setCategory(primeTimeCategory);
        setActivePrimeTime({ category: primeTimeCategory, times });
        setPrimeTimeRequest(null);
    }, [primeTimeResult, primeTimeQuery]);

    const { data: dayOverview, error: dayOverviewError, responseSeq: dayOverviewResponseSeq } = useDayOverview(query);
    const { data: terminal1View, error: t1Error, responseSeq: t1ResponseSeq } = useTerminalPanel(terminalQueries?.T1 ?? null, 'T1', category);
    const { data: terminal2View, error: t2Error, responseSeq: t2ResponseSeq } = useTerminalPanel(terminalQueries?.T2 ?? null, 'T2', category);

    const error = baseError || primeTimeError || dayOverviewError || t1Error || t2Error;

    useErrorAlert(error, baseResponseSeq + primeTimeResponseSeq + dayOverviewResponseSeq + t1ResponseSeq + t2ResponseSeq);

    const primeTimeCategoryOf = (tmnlId: TerminalKind) =>
        activePrimeTime && terminalQueries?.[tmnlId].hhmm === activePrimeTime.times[tmnlId] ? activePrimeTime.category : null;

    const handleDateChange = (nextYmd: string) => {
        if (nextYmd.length !== 8) return;

        setDraftYmd(nextYmd);
        setPrimeTimeRequest(null);
    };

    const handleSearch = () => {
        setPrimeTimeRequest(null);

        if (draftYmd !== ymd) {
            setYmd(draftYmd);
            setSearchParams({ ymd: draftYmd }, { replace: true });
            setActivePrimeTime(null);
            return;
        }

        if (!baseInfo || !isBaseInfoForQuery || !query || !terminalQueries) return;

        setQuery({ ...query });
        setTerminalQueries({ T1: { ...terminalQueries.T1 }, T2: { ...terminalQueries.T2 } });
        setActivePrimeTime(null);
    };

    const handleCategoryChange = (nextCategory: DsbdCategory) => {
        if (isUserSmlt && !isBaseInfoForQuery) return;

        const primeTimeYmd = isUserSmlt ? baseInfo?.ymd : draftYmd;
        if (!primeTimeYmd) return;

        setPrimeTimeRequest({ ymd: primeTimeYmd, category: nextCategory });
        setPrimeTimeStartSeq(primeTimeResponseSeq);
        setActivePrimeTime(null);

        if (!isUserSmlt && primeTimeYmd !== ymd) {
            setYmd(primeTimeYmd);
            setSearchParams({ ymd: primeTimeYmd }, { replace: true });
        }
    };

    const handlePrimeTimeReset = () => {
        setPrimeTimeRequest(null);
        setActivePrimeTime(null);
        setCategory(DEFAULT_CATEGORY);

        if (!baseInfo || !isBaseInfoForQuery) return;

        const nowQuery = { smltId: baseInfo.smltId, ymd: baseInfo.ymd, hhmm: defaultTime(baseInfo.avlTimes) };
        setQuery(nowQuery);
        setTerminalQueries({ T1: nowQuery, T2: nowQuery });
    };

    const handleViewConfig = () => {
        const configParams = new URLSearchParams({
            mode: 'view',
            smltId: targetSmltId,
            ymd: query?.ymd ?? ymd,
        });

        navigate(`${USER_SMLT_CONFIG_PATH}?${configParams.toString()}`);
    };

    const handleTerminalTimeChange = (tmnlId: TerminalKind) => (hhmm: string) => {
        setPrimeTimeRequest(null);
        setTerminalQueries((prev) => (!prev || prev[tmnlId].hhmm === hhmm ? prev : { ...prev, [tmnlId]: { ...prev[tmnlId], hhmm } }));
    };

    const handleFcltDetail = (tmnlId: TerminalKind) => (fcltType: FcltCardType, unitCd: string, hhmm: string) => {
        const terminalQuery = terminalQueries?.[tmnlId];
        if (!terminalQuery) return;

        setFcltQueueTarget({ ...terminalQuery, hhmm, tmnlId, fcltType, unitCd });
    };

    const handleFcltMove = (tmnlId: TerminalKind) => (fcltType: FcltCardType) => {
        const terminalQuery = terminalQueries?.[tmnlId];

        navigate(pathOf(FCLT_DETAIL_VIEW[fcltType], { ymd: terminalQuery?.ymd, tmnlId, hhmm: terminalQuery?.hhmm }));
    };

    const handleMapMove = (tmnlId: TerminalKind) => () => {
        navigate(pathOf('terminalMap', { ymd: terminalQueries?.[tmnlId].ymd ?? ymd, tmnlId }));
    };

    const executor = execDetail ? { dept: execDetail.deptNm, name: execDetail.userNm } : undefined;
    const canViewExcnRpt = baseInfo !== null && isBaseInfoForQuery && (isUserSmlt || baseInfo.ymd === todayYmd());
    const excnRptSmltId = canViewExcnRpt ? baseInfo.smltId : '';

    return (
        <>
            <Topbar
                simulationType={simulationType}
                baseYmd={isUserSmlt ? (baseInfo?.ymd ?? draftYmd) : draftYmd}
                lastCalc={toCalcDateTime(baseInfo?.lastCalcDt)}
                nextCalc={toCalcDateTime(baseInfo?.nextCalcDt)}
                executor={executor}
                onViewConfig={handleViewConfig}
                exclFltCnt={excnRptSmltId ? baseInfo?.exclFltCnt : null}
                onViewExcnRpt={excnRptSmltId ? () => setIsExcnRptOpen(true) : undefined}
                onDateChange={handleDateChange}
                onSearch={handleSearch}
            />
            <Lnb />

            <div className="app">
                <HeaderSummary
                    planDate={toPlanDate(query?.ymd)}
                    dayOverview={dayOverview}
                    activePrimeTimeCategory={primeTimeCategoryOf('T1') ?? primeTimeCategoryOf('T2')}
                    onCategoryChange={handleCategoryChange}
                    onPrimeTimeReset={handlePrimeTimeReset}
                >
                    <section className="row row--panels">
                        <TerminalSummary
                            terminal="T1"
                            data={terminal1View}
                            hhmm={terminalQueries?.T1.hhmm ?? ''}
                            category={category}
                            titleCategory={primeTimeCategoryOf('T1')}
                            onTimeChange={handleTerminalTimeChange('T1')}
                            onFcltDetail={handleFcltDetail('T1')}
                            onFcltMove={handleFcltMove('T1')}
                            onMapMove={handleMapMove('T1')}
                        />
                        <TerminalSummary
                            terminal="T2"
                            data={terminal2View}
                            hhmm={terminalQueries?.T2.hhmm ?? ''}
                            category={category}
                            titleCategory={primeTimeCategoryOf('T2')}
                            onTimeChange={handleTerminalTimeChange('T2')}
                            onFcltDetail={handleFcltDetail('T2')}
                            onFcltMove={handleFcltMove('T2')}
                            onMapMove={handleMapMove('T2')}
                        />
                    </section>
                </HeaderSummary>
            </div>

            {fcltQueueTarget && <FcltQueueScenarioModal target={fcltQueueTarget} onClose={() => setFcltQueueTarget(null)} />}
            {isExcnRptOpen && excnRptSmltId && <SmltExcnRptModal smltId={excnRptSmltId} smltType={targetSmltType} onClose={() => setIsExcnRptOpen(false)} />}
        </>
    );
}

export default Dashboard;

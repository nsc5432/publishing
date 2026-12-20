import { commonMock } from './common.mock';
import type {
    ChknBoothAltmntDto,
    ChknBoothDto,
    ChknIslandDto,
    FcltType,
    FltPsgChartDto,
    FltPsgHourDto,
    JsonResponse,
    MapMarkerDto,
    SmltKpiDto,
    TmnlId,
    UserSmltChknDto,
    UserSmltDepDto,
    UserSmltDepItemDto,
    UserSmltExecDto,
    UserSmltFcltMapDto,
    UserSmltFltPsgDto,
    UserSmltInfoDto,
    UserSmltQuery,
    UserSmltExecReq,
    UserSmltFltPsgSaveReq,
    UserSmltChknSaveReq,
    UserSmltDepSaveReq,
    SmltExecDetailDto,
    WaitPsgDto,
} from '@/types/api.types';

const OK: JsonResponse = { error: false, errorMessage: '' };

const CHART_TIMES = ['00', '02', '04', '06', '08', '10', '12', '14', '16', '18', '20', '22'];

function toChart(totCnt: number, maxCnt: number, ratios: number[]): FltPsgChartDto {
    return {
        totCnt,
        maxCnt,
        itemList: ratios.map((ratio, i) => ({
            time: CHART_TIMES[i],
            cnt: Math.round((maxCnt * ratio) / 100),
        })),
    };
}

function toHourList(counts: number[]): FltPsgHourDto[] {
    const pad = (hour: number) => `${String(hour).padStart(2, '0')}00`;

    return counts.map((psgCnt, i) => ({
        bgnTime: pad(i),
        endTime: pad(i + 1),
        psgCnt,
        ajmtRt: 0,
    }));
}

function toPsgChart(hourList: FltPsgHourDto[]): FltPsgChartDto {
    const itemList = CHART_TIMES.map((time) => ({
        time,
        cnt: hourList
            .filter((hour) => Number(hour.bgnTime.slice(0, 2)) >= Number(time) && Number(hour.bgnTime.slice(0, 2)) < Number(time) + 2)
            .reduce((sum, hour) => sum + hour.psgCnt, 0),
    }));
    return {
        totCnt: itemList.reduce((sum, item) => sum + item.cnt, 0),
        maxCnt: Math.max(0, ...itemList.map((item) => item.cnt)),
        itemList,
    };
}

function toFltPsg(tmnlId: TmnlId, fltCnt: number, fltChart: FltPsgChartDto, counts: number[]): UserSmltFltPsgDto {
    const hourList = toHourList(counts);
    const psgChart = toPsgChart(hourList);
    return { ...OK, tmnlId, fltCnt, psgCnt: psgChart.totCnt, peakTime: '1600', ajmtRt: 0, fltChart, psgChart, hourList };
}

const FLT_PSG: Record<TmnlId, UserSmltFltPsgDto> = {
    T1: toFltPsg('T1', 15, toChart(1234, 300, [16, 6, 5, 8, 6, 33, 40, 67, 68, 67, 33, 33]), [
        3100, 1800, 1200, 2600, 12340, 18220, 24510, 31080, 44760, 52300, 61940, 58120,
        49870, 55430, 67210, 63050, 58800, 51200, 44300, 38700, 30100, 22400, 14800, 7600,
    ]),
    T2: toFltPsg('T2', 9, toChart(842, 300, [11, 5, 4, 6, 9, 22, 31, 44, 52, 48, 27, 21]), [
        2050, 1210, 830, 1740, 8120, 11460, 16900, 21340, 29770, 35010, 41220, 39880,
        33150, 37600, 45730, 42090, 39020, 34110, 29540, 25800, 20070, 14930, 9870, 5060,
    ]),
};

const RATIO_ERROR = '수정 비율은 -100 ~ 100 사이 5% 단위여야 합니다.';
const HOUR_RATIO_ERROR = '시간대별 수정 비율은 -100 ~ 100 사이 5% 단위여야 합니다.';
const isRatio = (value: number) => Number.isInteger(value) && value >= -100 && value <= 100 && value % 5 === 0;

function toWaitList(counts: number[]): WaitPsgDto[] {
    return counts.map((waitPsgCnt, hour) => ({ hour, waitPsgCnt }));
}

const ISLAND_CD_LIST = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'J', 'K', 'L', 'M', 'N'];

const ALN_CD_LIST: Record<TmnlId, string[]> = {
    T1: ['7C', 'BX', 'KE', 'LJ', 'OZ', 'RS', 'TG', 'TW', 'UA', 'YP', 'ZE'],
    T2: ['AF', 'CI', 'CZ', 'DL', 'GA', 'KE', 'KL', 'MU', 'VN'],
};

/** 문자열은 아일랜드 시간 내내 한 항공사, 배열은 시간 구간별 [항공사, 시작, 종료] */
type BoothSeed = string | Array<[string, number, number]>;
type IslandSeed = [string, number, number, BoothSeed[], number, number];

const ISLAND_BOOTHS = 36;

function toAltmntList(seed: BoothSeed, operBgngHour: number, operEndHour: number): ChknBoothAltmntDto[] {
    if (typeof seed === 'string') return seed ? [{ alnCd: seed, operBgngHour, operEndHour }] : [];
    return seed.map(([alnCd, bgng, end]) => ({ alnCd, operBgngHour: bgng, operEndHour: end }));
}

function toIsland([island, operBgngHour, operEndHour, booths, kioskCnt, bagDropCnt]: IslandSeed): ChknIslandDto {
    const boothList = booths.map((seed, i) => ({ boothNo: i + 1, altmntList: toAltmntList(seed, operBgngHour, operEndHour) }));

    return {
        island,
        boothCnt: boothList.filter((booth) => booth.altmntList.length > 0).length,
        kioskCnt,
        bagDropCnt,
        boothList,
    };
}

/** 서버 `CastChknServiceImpl.normalizeIslandList` 와 같은 검증 · 붙은 같은 항공사 구간 합치기 */
function normalizeBooths(island: string, boothList: ChknBoothDto[]): ChknBoothDto[] {
    const hoursByBooth = new Map<number, (string | null)[]>();

    for (const booth of boothList) {
        if (!Number.isInteger(booth.boothNo) || booth.boothNo < 1 || booth.boothNo > ISLAND_BOOTHS)
            throw new Error(`${island} 아일랜드 부스 번호(${booth.boothNo})가 범위를 벗어났습니다.`);
        const hours = hoursByBooth.get(booth.boothNo) ?? Array<string | null>(24).fill(null);
        hoursByBooth.set(booth.boothNo, hours);
        for (const altmnt of booth.altmntList) {
            const label = `${island} 아일랜드 ${booth.boothNo}번 부스`;
            if (!altmnt.alnCd) throw new Error(`${label}의 항공사가 비어 있습니다.`);
            const { operBgngHour: bgng, operEndHour: end } = altmnt;
            if (!Number.isInteger(bgng) || !Number.isInteger(end) || bgng < 0 || end > 24 || bgng >= end)
                throw new Error(`${label}의 운영시간(${bgng}~${end}시)이 올바르지 않습니다.`);
            for (let hour = bgng; hour < end; hour += 1) {
                if (hours[hour] !== null) throw new Error(`${label}의 배정 시간이 겹칩니다(${hour}시).`);
                hours[hour] = altmnt.alnCd;
            }
        }
    }

    return [...hoursByBooth.entries()]
        .sort(([a], [b]) => a - b)
        .map(([boothNo, hours]) => {
            const altmntList: ChknBoothAltmntDto[] = [];
            hours.forEach((alnCd, hour) => {
                const last = altmntList.at(-1);
                if (alnCd === null) return;
                if (last && last.alnCd === alnCd && last.operEndHour === hour) last.operEndHour = hour + 1;
                else altmntList.push({ alnCd, operBgngHour: hour, operEndHour: hour + 1 });
            });
            return { boothNo, altmntList };
        })
        .filter((booth) => booth.altmntList.length > 0);
}

const NA = '';

const CHKN_ISLANDS: Record<TmnlId, IslandSeed[]> = {
    T1: [
        ['A', 5, 22, ['KE', 'KE', 'KE', [['KE', 5, 12], ['OZ', 12, 22]], 'OZ', 'OZ', 'OZ', NA], 2, 2],
        ['B', 6, 20, ['KE', 'KE', 'KE', 'OZ', 'OZ', NA], 2, 1],
        ['C', 7, 19, ['OZ', 'OZ', 'KE', NA], 1, 1],
        ['D', 9, 17, ['OZ', 'OZ', 'OZ', 'KE', 'KE', [['7C', 9, 13], ['LJ', 13, 17]]], 2, 1],
        ['E', 11, 15, ['KE', 'KE', NA], 1, 1],
        ['F', 13, 15, ['OZ', NA, NA], 0, 0],
    ],
    T2: [
        ['A', 5, 21, ['KE', 'KE', 'KE', 'KE', [['OZ', 5, 13], ['KE', 13, 21]], NA], 2, 1],
        ['B', 7, 19, ['KE', 'KE', 'OZ', NA], 2, 1],
        ['C', 10, 16, ['KE', 'OZ', NA], 1, 1],
    ],
};

const CHKN_WAIT: Record<TmnlId, number[]> = {
    T1: [0, 0, 0, 0, 0, 40, 120, 230, 340, 300, 250, 280, 320, 360, 300, 240, 200, 170, 140, 100, 60, 20, 0, 0],
    T2: [0, 0, 0, 0, 0, 20, 60, 110, 150, 130, 110, 120, 140, 160, 130, 100, 80, 60, 45, 30, 15, 5, 0, 0],
};

const CHKN_KPI: Record<TmnlId, SmltKpiDto> = {
    T1: { avgWaitMin: 15, p95WaitMin: 12, maxQueuePsgCnt: 20, utilRate: 84 },
    T2: { avgWaitMin: 9, p95WaitMin: 7, maxQueuePsgCnt: 11, utilRate: 61 },
};

function peakCounterCnt(islands: ChknIslandDto[]): number {
    const byHour: number[] = Array(24).fill(0);

    islands.forEach((island) => {
        island.boothList.forEach((booth) => {
            const hours = new Set<number>();
            booth.altmntList.forEach(({ operBgngHour, operEndHour }) => {
                for (let hour = operBgngHour; hour < operEndHour; hour += 1) hours.add(hour);
            });
            hours.forEach((hour) => (byHour[hour] += 1));
        });
    });

    return Math.max(0, ...byHour);
}

function buildChkn(tmnlId: TmnlId): UserSmltChknDto {
    const islandList = CHKN_ISLANDS[tmnlId].map(toIsland);
    const sum = (pick: (island: ChknIslandDto) => number) => islandList.reduce((total, island) => total + pick(island), 0);

    return {
        ...OK,
        tmnlId,
        totCnt: 36,
        peakCounterCnt: peakCounterCnt(islandList),
        totKioskCnt: sum((island) => island.kioskCnt),
        totBagDropCnt: sum((island) => island.bagDropCnt),
        waitMaxCnt: 400,
        islandCdList: ISLAND_CD_LIST,
        alnCdList: ALN_CD_LIST[tmnlId],
        islandList,
        waitList: toWaitList(CHKN_WAIT[tmnlId]),
        kpi: CHKN_KPI[tmnlId],
    };
}

type DepSeed = [string, number, number, boolean, number, number, number];

function toDptgt([dptgtNo, operBgngHour, operEndHour, off, scshCntom, gnrlSrchCntom, smartPassSrchCntom]: DepSeed): UserSmltDepItemDto {
    return {
        dptgtNo,
        dptgtNm: `출국장 ${dptgtNo}`,
        oprYn: off ? 'N' : 'Y',
        scshCntom,
        gnrlSrchCntom,
        smartPassSrchCntom,
        oprTimeList: [{ operBgngHour, operEndHour }],
    };
}

const DPTGT_GATES: Record<TmnlId, DepSeed[]> = {
    T1: [
        ['1', 5, 18, false, 8, 3, 2],
        ['2', 6, 21, true, 6, 2, 1],
        ['3', 6, 21, false, 6, 2, 2],
        ['4', 6, 20, false, 10, 3, 2],
        ['5', 7, 20, true, 4, 2, 1],
        ['6', 7, 19, false, 4, 2, 1],
    ],
    T2: [
        ['1', 7, 21, false, 5, 3, 1],
        ['2', 7, 20, true, 4, 2, 1],
    ],
};

const DPTGT_WAIT: Record<TmnlId, number[]> = {
    T1: [0, 0, 0, 0, 0, 25, 90, 180, 260, 230, 190, 210, 240, 270, 220, 180, 150, 120, 95, 65, 35, 12, 0, 0],
    T2: [0, 0, 0, 0, 0, 0, 0, 30, 55, 48, 40, 44, 50, 58, 47, 38, 30, 24, 18, 12, 6, 0, 0, 0],
};

const DPTGT_KPI: Record<TmnlId, SmltKpiDto> = {
    T1: { avgWaitMin: 15, p95WaitMin: 12, maxQueuePsgCnt: 20, utilRate: 84 },
    T2: { avgWaitMin: 6, p95WaitMin: 5, maxQueuePsgCnt: 8, utilRate: 47 },
};

function peakScshCntom(dptgtList: UserSmltDepItemDto[]): number {
    const byHour: number[] = Array(24).fill(0);

    dptgtList
        .filter((dep) => dep.oprYn === 'Y')
        .forEach((dep) => {
            dep.oprTimeList.forEach((time) => {
                for (let hour = time.operBgngHour; hour < time.operEndHour; hour += 1) {
                    byHour[hour] += dep.scshCntom;
                }
            });
        });

    return Math.max(0, ...byHour);
}

function buildDep(tmnlId: TmnlId): UserSmltDepDto {
    const dptgtList = DPTGT_GATES[tmnlId].map(toDptgt);

    return {
        ...OK,
        tmnlId,
        peakScshCntom: peakScshCntom(dptgtList),
        waitMaxCnt: 300,
        dptgtList,
        waitList: toWaitList(DPTGT_WAIT[tmnlId]),
        kpi: DPTGT_KPI[tmnlId],
    };
}

const CHKN_MARKERS: Array<[string, number, number]> = [
    ['N', 19.21, 90.68],
    ['M', 22.93, 87.19],
    ['L', 27.16, 82.46],
    ['K', 31.94, 78.79],
    ['J', 36.55, 76.02],
    ['H', 41.94, 74.23],
    ['G', 53.18, 73.34],
    ['F', 58.12, 74.23],
    ['E', 63.07, 76.02],
    ['D', 67.91, 78.52],
    ['C', 72.8, 82.19],
    ['B', 77.14, 86.3],
    ['A', 80.75, 90.68],
];

const DPTGT_MARKERS: Record<TmnlId, Array<[string, number, number]>> = {
    T1: [
        ['6', 16.65, 79.59],
        ['5', 27.16, 69.76],
        ['4', 38.22, 63.5],
        ['3', 61.68, 63.5],
        ['2', 72.69, 69.76],
        ['1', 82.87, 79.59],
    ],
    T2: [
        ['2', 36.95, 68.62],
        ['1', 63.05, 68.62],
    ],
};

function toMarkerList(tmnlId: TmnlId, fcltType: FcltType, island: string): MapMarkerDto[] {
    const seeds = fcltType === 'CHKN' || fcltType === 'SLFCHKN' ? CHKN_MARKERS : DPTGT_MARKERS[tmnlId];

    return seeds
        .filter(([label]) => !island || label === island)
        .map(([label, cdntX, cdntY]) => ({
            markerId: fcltType === 'CHKN' || fcltType === 'SLFCHKN' ? label : `dg${label}`,
            label,
            cdntX,
            cdntY,
        }));
}

interface Conditions {
    flt: UserSmltFltPsgDto;
    chkn: UserSmltChknDto;
    dep: UserSmltDepDto;
}
interface SavedCondition<T> {
    value: T;
    saveDt: string;
}
interface CurrentConditions {
    flt?: SavedCondition<UserSmltFltPsgDto>;
    chkn?: SavedCondition<UserSmltChknDto>;
    dep?: SavedCondition<UserSmltDepDto>;
}
interface Execution {
    detail: SmltExecDetailDto;
    rgtrId: string;
    requestedDt: string;
    resourceIds: Record<TmnlId, string>;
}
const current = new Map<string, CurrentConditions>();
export const mockExecutions = new Map<string, Execution>();
export const mockResources = new Map<string, Conditions>();
let nextId = 10000000;
const stamp = () => {
    const now = new Date();
    return [now.getFullYear(), now.getMonth() + 1, now.getDate(), now.getHours(), now.getMinutes(), now.getSeconds()]
        .map((value, index) => String(value).padStart(index === 0 ? 4 : 2, '0'))
        .join('');
};
const key = (ymd: string, terminal: TmnlId) => [commonMock.getUserInfoBySession().userId, ymd, terminal].join(':');
function defaults(terminal: TmnlId): Conditions {
    return { flt: { ...structuredClone(FLT_PSG[terminal]), ajmtRt: 0 }, chkn: buildChkn(terminal), dep: buildDep(terminal) };
}
function emptyConditions(terminal: TmnlId): Conditions {
    const value = defaults(terminal);
    value.flt.fltCnt = 0;
    value.flt.peakTime = '';
    value.flt.hourList.forEach((hour) => (hour.psgCnt = 0));
    for (const chart of [value.flt.fltChart, value.flt.psgChart]) {
        chart.itemList.forEach((item) => (item.cnt = 0));
        chart.totCnt = 0;
        chart.maxCnt = 0;
    }
    value.chkn.islandList = [];
    value.dep.dptgtList = [];
    return value;
}
function currentConditions(state: Map<string, CurrentConditions>, ymd: string, terminal: TmnlId): Conditions {
    const saved = state.get(key(ymd, terminal));
    const base = defaults(terminal);
    return structuredClone({
        flt: saved?.flt?.value ?? base.flt,
        chkn: saved?.chkn?.value ?? base.chkn,
        dep: saved?.dep?.value ?? base.dep,
    });
}
function conditions(query: UserSmltQuery, terminal: TmnlId): Conditions {
    if (query.smltId) {
        const execution = mockExecutions.get(query.smltId);
        if (!execution) throw new Error('해당 실행의 리소스 참조가 없습니다.');
        const resource = mockResources.get(execution.resourceIds[terminal]);
        if (!resource) throw new Error('참조한 리소스가 없습니다.');
        return structuredClone(resource);
    }
    return currentConditions(current, query.ymd, terminal);
}
function validateYmd(ymd: string): void {
    const iso = ymd.slice(0, 4) + '-' + ymd.slice(4, 6) + '-' + ymd.slice(6, 8);
    const date = new Date(iso + 'T00:00:00Z');
    if (!/^\d{8}$/.test(ymd) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso) throw new Error('대상 일자를 확인해주세요.');
}
function saveFlt(request: UserSmltFltPsgSaveReq, state: Map<string, CurrentConditions>) {
    validateYmd(request.ymd);
    const id = key(request.ymd, request.tmnlId);
    const value = structuredClone(state.get(id) ?? {});
    if (!isRatio(request.ajmtRt)) throw new Error(RATIO_ERROR);
    const base = defaults(request.tmnlId).flt;
    const hourRates = new Map<string, number>();
    for (const hour of request.hourList ?? []) {
        if (!base.hourList.some((baseHour) => baseHour.bgnTime === hour.bgnTime) || hourRates.has(hour.bgnTime)) throw new Error('시간대별 수정 구간이 올바르지 않거나 중복됐습니다.');
        if (!isRatio(hour.ajmtRt)) throw new Error(HOUR_RATIO_ERROR);
        hourRates.set(hour.bgnTime, hour.ajmtRt);
    }
    const hourList = base.hourList.map((hour) => ({ ...hour, ajmtRt: hourRates.get(hour.bgnTime) ?? request.ajmtRt }));
    value.flt = { value: { ...base, ajmtRt: request.ajmtRt, hourList }, saveDt: stamp() };
    state.set(id, value);
}
function saveChkn(request: UserSmltChknSaveReq, state: Map<string, CurrentConditions>) {
    validateYmd(request.ymd);
    const id = key(request.ymd, request.tmnlId);
    const value = structuredClone(state.get(id) ?? {});
    const chkn = defaults(request.tmnlId).chkn;
    chkn.islandList = structuredClone(request.islandList).map((island) => {
        const boothList = normalizeBooths(island.island, island.boothList);
        return { ...island, boothList, boothCnt: boothList.length };
    });
    if (chkn.islandList.length > 0) value.chkn = { value: chkn, saveDt: stamp() };
    else delete value.chkn;
    state.set(id, value);
}
function saveDep(request: UserSmltDepSaveReq, state: Map<string, CurrentConditions>) {
    validateYmd(request.ymd);
    const id = key(request.ymd, request.tmnlId);
    const value = structuredClone(state.get(id) ?? {});
    const dep = defaults(request.tmnlId).dep;
    dep.dptgtList = structuredClone(request.dptgtList).map((gate) => ({ ...gate, dptgtNm: '출국장 ' + gate.dptgtNo }));
    dep.peakScshCntom = peakScshCntom(dep.dptgtList);
    if (dep.dptgtList.length > 0) value.dep = { value: dep, saveDt: stamp() };
    else delete value.dep;
    state.set(id, value);
}
function publishResources(id: string, values: Record<TmnlId, Conditions>): Record<TmnlId, string> {
    return Object.fromEntries(
        (['T1', 'T2'] as const).map((terminal) => {
            const resourceId = `${id}:${terminal}`;
            if (mockResources.has(resourceId)) throw new Error('이미 지정된 리소스입니다.');
            const resource = structuredClone(values[terminal]);
            resource.flt.hourList.forEach((hour) => {
                hour.psgCnt = Math.max(0, Math.round(hour.psgCnt * (1 + hour.ajmtRt / 100)));
                hour.ajmtRt = 0;
            });
            resource.flt.psgCnt = resource.flt.hourList.reduce((sum, hour) => sum + hour.psgCnt, 0);
            resource.flt.psgChart.itemList.forEach((item) => {
                item.cnt = resource.flt.hourList
                    .filter((hour) => Number(hour.bgnTime.slice(0, 2)) >= Number(item.time) && Number(hour.bgnTime.slice(0, 2)) < Number(item.time) + 2)
                    .reduce((sum, hour) => sum + hour.psgCnt, 0);
            });
            resource.flt.psgChart.totCnt = resource.flt.psgCnt;
            resource.flt.psgChart.maxCnt = Math.max(0, ...resource.flt.psgChart.itemList.map((item) => item.cnt));
            resource.flt.ajmtRt = 0;
            resource.chkn.islandList = resource.chkn.islandList
                .map((island) => ({
                    ...island,
                    boothList: island.boothList.filter((booth) => booth.altmntList.length > 0),
                }))
                .filter((island) => island.boothList.length > 0);
            resource.dep.dptgtList = resource.dep.dptgtList.filter((gate) => gate.oprYn === 'Y' && gate.oprTimeList.length > 0);
            mockResources.set(resourceId, resource);
            return [terminal, resourceId];
        }),
    ) as Record<TmnlId, string>;
}
export function seedExecution(detail: SmltExecDetailDto, rgtrId: string, requestedDt = detail.smltFlfmtBgngDt): void {
    if (mockExecutions.has(detail.smltId)) return;
    mockExecutions.set(detail.smltId, {
        detail: structuredClone(detail),
        rgtrId,
        requestedDt,
        resourceIds: publishResources(detail.smltId, { T1: defaults('T1'), T2: defaults('T2') }),
    });
}
export const userSmltMock = {
    getInfo: (ymd: string, tmnlId: TmnlId): UserSmltInfoDto => ({
        ...OK,
        ymd,
        saveDt: Object.values(current.get(key(ymd, tmnlId)) ?? {}).map((area) => area.saveDt).sort().at(-1) ?? '',
        smltFlfmtSttsCd: '',
    }),
    getFltPsgInfo: (query: UserSmltQuery, tmnlId: TmnlId) => conditions(query, tmnlId).flt,
    getChknCounterInfo: (query: UserSmltQuery, tmnlId: TmnlId) => conditions(query, tmnlId).chkn,
    getDepInfo: (query: UserSmltQuery, tmnlId: TmnlId) => conditions(query, tmnlId).dep,
    getFcltMap: (tmnlId: TmnlId, fcltType: FcltType, island = ''): UserSmltFcltMapDto => ({
        ...OK,
        tmnlId,
        fcltType,
        island,
        markerList: toMarkerList(tmnlId, fcltType, island),
    }),
    saveFltPsgInfo: (request: UserSmltFltPsgSaveReq): JsonResponse => {
        saveFlt(request, current);
        return { ...OK };
    },
    saveChknCounterInfo: (request: UserSmltChknSaveReq): JsonResponse => {
        saveChkn(request, current);
        return { ...OK };
    },
    saveDepInfo: (request: UserSmltDepSaveReq): JsonResponse => {
        saveDep(request, current);
        return { ...OK };
    },
    execute: (request: UserSmltExecReq): UserSmltExecDto => {
        validateYmd(request.ymd);
        const targets = request.tmnlIdList ?? [];
        if (targets.length === 0 || new Set(targets).size !== targets.length || targets.some((terminal) => !['T1', 'T2'].includes(terminal))) {
            throw new Error('실행 대상 터미널을 확인해주세요.');
        }
        for (const edits of [request.fltPsgList, request.chknList, request.depList]) {
            if (new Set(edits.map((edit) => edit.tmnlId)).size !== edits.length) throw new Error('변경 영역의 터미널이 중복됐습니다.');
            if (edits.some((edit) => !targets.includes(edit.tmnlId))) throw new Error('실행 대상이 아닌 터미널의 변경 영역이 있습니다.');
        }
        const staged = new Map(current);
        request.fltPsgList.forEach((item) => saveFlt({ ...item, ymd: request.ymd }, staged));
        request.chknList.forEach((item) => saveChkn({ ...item, ymd: request.ymd }, staged));
        request.depList.forEach((item) => saveDep({ ...item, ymd: request.ymd }, staged));
        const resolved = Object.fromEntries(
            (['T1', 'T2'] as const).map((terminal) => [
                terminal,
                targets.includes(terminal) ? currentConditions(staged, request.ymd, terminal) : emptyConditions(terminal),
            ]),
        ) as Record<TmnlId, Conditions>;
        if (targets.every((terminal) => resolved[terminal].flt.fltCnt === 0)) {
            throw new Error(`${targets.join(' · ')} ${request.ymd} 운항 운영자료가 없습니다.`);
        }
        const smltId = String(++nextId);
        const user = commonMock.getUserInfoBySession();
        mockExecutions.set(smltId, {
            rgtrId: user.userId,
            resourceIds: publishResources(smltId, resolved),
            requestedDt: stamp(),
            detail: {
                ...OK,
                smltId,
                smltType: 'USER',
                ymd: request.ymd,
                tmnlId: 'T1',
                deptNm: user.deptNm,
                userNm: user.userNm,
                smltFlfmtBgngDt: '',
                smltFlfmtEndDt: '',
                execMin: 0,
                smltFlfmtSttsCd: 'WAITING',
            },
        });
        staged.forEach((value, id) => current.set(id, value));
        return { ...OK, smltId, smltReqId: smltId.padStart(8, '0'), smltFlfmtSttsCd: 'WAITING', smltFlfmtBgngDt: '' };
    },
};

import { pad2 } from '@/lib/format';
import type {
    SmltExcnChknHourDto,
    SmltExcnExclFltDto,
    SmltExcnFltDto,
    SmltExcnRptDto,
    SmltType,
    UserSmltDepItemDto,
    YnFlag,
} from '@/types/api.types';

/**
 * 실행경과 팝업 목업. 서버 DTO 와 같은 모양이며 같은 조건이면 늘 같은 값을 낸다(고정 시드 난수).
 * 운항편 · 제외 편 · 아일랜드 배정은 서로 맞물리게 만든다 — 배정 누락 편의 항공사는 그 시간대 배정이 없다.
 */

interface AlnSeed {
    alnCd: string;
    alnNm: string;
    island: string;
}

const MOCK_YMD = '20260710';

const ALN_SEEDS: Record<'P01' | 'P03', AlnSeed[]> = {
    P01: [
        { alnCd: '7C', alnNm: '제주항공', island: 'B' },
        { alnCd: 'LJ', alnNm: '진에어', island: 'C' },
        { alnCd: 'TW', alnNm: '티웨이항공', island: 'D' },
        { alnCd: 'BX', alnNm: '에어부산', island: 'E' },
        { alnCd: 'ZE', alnNm: '이스타항공', island: 'F' },
        { alnCd: 'CA', alnNm: '중국국제항공', island: 'G' },
        { alnCd: 'MU', alnNm: '중국동방항공', island: 'H' },
        { alnCd: 'CX', alnNm: '캐세이퍼시픽', island: 'J' },
        { alnCd: 'JL', alnNm: '일본항공', island: 'K' },
        { alnCd: 'NH', alnNm: '전일본공수', island: 'K' },
        { alnCd: 'VN', alnNm: '베트남항공', island: 'L' },
        { alnCd: 'VJ', alnNm: '비엣젯항공', island: 'L' },
        { alnCd: 'TG', alnNm: '타이항공', island: 'M' },
        { alnCd: 'SQ', alnNm: '싱가포르항공', island: 'M' },
        { alnCd: 'EK', alnNm: '에미레이트항공', island: 'N' },
    ],
    P03: [
        { alnCd: 'KE', alnNm: '대한항공', island: 'A' },
        { alnCd: 'DL', alnNm: '델타항공', island: 'C' },
        { alnCd: 'AF', alnNm: '에어프랑스', island: 'D' },
        { alnCd: 'KL', alnNm: 'KLM', island: 'D' },
        { alnCd: 'CI', alnNm: '중화항공', island: 'E' },
        { alnCd: 'MF', alnNm: '샤먼항공', island: 'F' },
        { alnCd: 'VS', alnNm: '버진애틀랜틱', island: 'G' },
        { alnCd: 'AM', alnNm: '아에로멕시코', island: 'H' },
    ],
};

/** 시간대별 출발편 수 — 새벽 공백, 오전 · 저녁 두 봉우리 */
const HOURLY_DEP = [3, 1, 0, 0, 0, 1, 12, 24, 34, 30, 26, 24, 22, 26, 28, 24, 22, 26, 30, 34, 32, 28, 22, 12];

/** 배정 누락으로 뺄 항공사 · 시각 (그 시간대 배정을 만들지 않는다) */
const ALOT_GAP: { tmnlId: 'P01' | 'P03'; alnCd: string; hours: number[] }[] = [
    { tmnlId: 'P01', alnCd: 'ZE', hours: [7, 8, 9] },
    { tmnlId: 'P01', alnCd: 'EK', hours: [22, 23] },
    { tmnlId: 'P03', alnCd: 'VS', hours: [13, 14] },
];

const GATES: Record<'P01' | 'P03', { dptgtNo: string; bgn: number; end: number; sc: number }[]> = {
    P01: [
        { dptgtNo: '1', bgn: 6, end: 22, sc: 6 },
        { dptgtNo: '2', bgn: 5, end: 24, sc: 8 },
        { dptgtNo: '3', bgn: 5, end: 24, sc: 8 },
        { dptgtNo: '4', bgn: 5, end: 24, sc: 7 },
        { dptgtNo: '5', bgn: 6, end: 21, sc: 6 },
        { dptgtNo: '6', bgn: 7, end: 20, sc: 4 },
    ],
    P03: [
        { dptgtNo: '1', bgn: 5, end: 24, sc: 12 },
        { dptgtNo: '2', bgn: 5, end: 24, sc: 14 },
    ],
};

function createRandom(seed: number) {
    let value = seed % 2147483647;
    return () => {
        value = (value * 16807) % 2147483647;
        return (value - 1) / 2147483646;
    };
}

const toDt = (ymd: string, minute: number) => `${ymd}${pad2(Math.floor(minute / 60))}${pad2(minute % 60)}`;

const isGap = (tmnlId: 'P01' | 'P03', alnCd: string, hour: number) =>
    ALOT_GAP.some((gap) => gap.tmnlId === tmnlId && gap.alnCd === alnCd && gap.hours.includes(hour));

interface MockFlight {
    flt: SmltExcnFltDto;
    grp: 'P01' | 'P03';
    baseMin: number;
    reason: 'alot' | 'seat' | 'psg' | null;
}

function buildFlights(ymd: string): MockFlight[] {
    const random = createRandom(Number(ymd));
    const result: MockFlight[] = [];

    HOURLY_DEP.forEach((count, hour) => {
        for (let i = 0; i < count; i++) {
            const grp = random() < 0.62 ? 'P01' : 'P03';
            const seeds = ALN_SEEDS[grp];
            const seed = seeds[Math.floor(random() ** 1.5 * seeds.length)];
            const schdlMin = hour * 60 + Math.floor(random() * 12) * 5;
            const delay = random() < 0.16 ? (1 + Math.floor(random() * 9)) * 5 : 0;
            const baseMin = Math.min(schdlMin + delay, 24 * 60 - 1);
            const tmnlId = grp === 'P01' && random() < 0.12 ? 'P02' : grp;
            const psgCnt = 90 + Math.floor(random() * 240);
            const roll = random();
            const reason = isGap(grp, seed.alnCd, Math.floor(baseMin / 60)) ? 'alot' : roll < 0.012 ? 'seat' : roll < 0.018 ? 'psg' : null;

            result.push({
                grp,
                baseMin,
                reason,
                flt: {
                    tmnlId,
                    domIntlSeCd: 'I',
                    alnCd: seed.alnCd,
                    alnNm: seed.alnNm,
                    fltNm: `${seed.alnCd}${100 + Math.floor(random() * 8800)}`,
                    schdlDt: toDt(ymd, schdlMin),
                    predcDt: delay ? toDt(ymd, baseMin) : null,
                    seatCnt: reason === 'seat' ? 0 : psgCnt + 20,
                    psgCnt: reason === 'psg' ? 0 : psgCnt,
                    trnsPsgCnt: Math.floor(psgCnt * 0.08),
                    cknctRangeCn: reason ? null : `${seed.island}01-${seed.island}12`,
                },
            });
        }
    });

    return result.sort((a, b) => a.baseMin - b.baseMin);
}

/** changed — 사용자 실행은 지금 원천으로 다시 판정하므로 그사이 배정이 들어와 세 조건을 모두 채우는 편 */
function toExcl({ flt, reason: srcReason, grp }: MockFlight, changed = false): SmltExcnExclFltDto {
    const yn = (value: boolean): YnFlag => (value ? 'Y' : 'N');
    const reason = changed ? null : srcReason;

    return {
        tmnlId: flt.tmnlId,
        domIntlSeCd: flt.domIntlSeCd,
        alnCd: flt.alnCd,
        alnNm: flt.alnNm,
        fltNm: flt.fltNm,
        schdlDt: flt.schdlDt,
        predcDt: flt.predcDt,
        seatCnt: flt.seatCnt,
        brdgPsgCnt: 0,
        rsvtPsgCnt: flt.psgCnt,
        seatMsngYn: yn(reason === 'seat'),
        psgMsngYn: yn(reason === 'psg'),
        cknctAlotMsngYn: yn(reason === 'alot'),
        // ZE 는 다른 시간대 배정이 있고, EK · VS 는 그날 배정이 아예 없다고 본다
        alnCknctAlotYn: yn(reason !== 'alot' || (grp === 'P01' && flt.alnCd === 'ZE')),
    };
}

/** 항공사 배정 = 그 항공사 반영 편의 출발 −3시간 ~ −1시간 합집합을 시 단위로 덮는다. 카운터 수는 편수에 비례 */
function buildChknHours(flights: MockFlight[]): SmltExcnChknHourDto[] {
    const result: SmltExcnChknHourDto[] = [];

    (['P01', 'P03'] as const).forEach((grp) => {
        const islandTotal = new Map<string, number[]>();

        ALN_SEEDS[grp].forEach((seed) => {
            const counts = Array.from({ length: 24 }, () => 0);

            flights
                .filter((item) => item.grp === grp && item.flt.alnCd === seed.alnCd && item.reason !== 'alot')
                .forEach((item) => {
                    for (let hour = 0; hour < 24; hour++) {
                        const overlaps = item.baseMin - 180 < (hour + 1) * 60 && item.baseMin - 60 > hour * 60;
                        if (overlaps && !isGap(grp, seed.alnCd, hour)) counts[hour] += 2;
                    }
                });

            const totals = islandTotal.get(seed.island) ?? Array.from({ length: 24 }, () => 0);
            counts.forEach((count, hour) => {
                const capped = Math.min(count, 12);
                if (capped === 0) return;

                totals[hour] = Math.min(totals[hour] + capped, 24);
                result.push({ tmnlId: grp, island: seed.island, hour, alnCd: seed.alnCd, cknctCnt: capped });
            });
            islandTotal.set(seed.island, totals);
        });

        islandTotal.forEach((totals, island) => {
            totals.forEach((cknctCnt, hour) => {
                if (cknctCnt > 0) result.push({ tmnlId: grp, island, hour, alnCd: null, cknctCnt });
            });
        });
    });

    return result;
}

function buildGates(grp: 'P01' | 'P03'): UserSmltDepItemDto[] {
    return GATES[grp].map((gate) => ({
        dptgtNo: gate.dptgtNo,
        dptgtNm: gate.dptgtNo,
        oprYn: 'Y',
        scshCntom: gate.sc,
        gnrlSrchCntom: gate.sc,
        smartPassSrchCntom: 0,
        oprTimeList: [{ operBgngHour: gate.bgn, operEndHour: gate.end }],
    }));
}

export function buildSmltExcnRpt(smltId: string, smltType: SmltType): SmltExcnRptDto {
    const flights = buildFlights(MOCK_YMD);
    const excluded = flights.filter((item) => item.reason !== null);
    const isUser = smltType === 'USER';
    const rsrcNo = isUser ? '012' : '001';

    return {
        error: false,
        errorMessage: '',
        smltId,
        smltType,
        excnYmd: MOCK_YMD,
        planBgngDt: `${MOCK_YMD}070012`,
        planEndDt: `${MOCK_YMD}070653`,
        rsrcIdList: [
            `FS${rsrcNo}`,
            `CA${rsrcNo}`,
            `SBD${rsrcNo}`,
            `FacilityOpeningTable_DepartureGate${rsrcNo}`,
            'FacilityOpeningTable_SecurityControl001',
            'ICN001',
        ],
        fltRcrdYn: 'Y',
        fltRcrdCrtrYmd: MOCK_YMD,
        fltRcrdDt: isUser ? null : `${MOCK_YMD}065958`,
        rsltRegDt: isUser ? null : `${MOCK_YMD}070702`,
        alotRcrdYn: 'Y',
        exclRcrdYn: 'Y',
        exclFltCnt: excluded.length,
        fltList: flights.filter((item) => item.reason === null).map((item) => item.flt),
        exclFltList: excluded.map((item, index) => toExcl(item, isUser && item.reason === 'alot' && index % 4 === 0)),
        chknHourList: buildChknHours(flights),
        tmnlList: [
            { tmnlId: 'T1', dptgtList: buildGates('P01') },
            { tmnlId: 'T2', dptgtList: buildGates('P03') },
        ],
    };
}

export const MOCK_EXCL_FLT_CNT = buildSmltExcnRpt('', 'DAILY').exclFltCnt;

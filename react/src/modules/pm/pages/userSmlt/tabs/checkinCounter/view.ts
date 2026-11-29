import type {
    ChknBoothAltmntDto,
    ChknBoothDto,
    TmnlId,
    UserSmltChknDto,
    UserSmltChknSaveReq,
    UserSmltFltPsgDto,
} from '@/types/api.types';
import type { TimeRange } from '@/lib/time-range';
import { formatCount } from '@/lib/format';
import { BLOCK_COLORS, type PanelKpi } from '../../types';
import { EMPTY_WAIT_LINE, toFlightDemand, toFlightDemandKpis, toWaitLine } from '../../view';
import { AIRLINE_COLORS, DAY_HOURS, ISLAND_BOOTHS, SIDE_BOOTHS, UNKNOWN_AIRLINE_COLOR } from './constants';
import type { Booth, BoothSelection, BoothSide, CheckinIsland, TerminalCheckinCounter } from './types';

interface CheckinCounterSource extends UserSmltChknDto {
    flightPax: UserSmltFltPsgDto;
}

export const DAY_HOUR_LIST = Array.from({ length: DAY_HOURS }, (_, hour) => hour);

export function toSide(boothNo: number): BoothSide {
    return boothNo <= SIDE_BOOTHS ? 'L' : 'R';
}

function toHours(altmntList: ChknBoothAltmntDto[]): string[] {
    const hours = Array<string>(DAY_HOURS).fill('');

    altmntList.forEach(({ alnCd, operBgngHour, operEndHour }) => {
        for (let hour = Math.max(operBgngHour, 0); hour < Math.min(operEndHour, DAY_HOURS); hour += 1) hours[hour] = alnCd;
    });

    return hours;
}

/** 칸 배열을 같은 항공사가 이어지는 구간으로 묶는다 */
export function toAltmntList(hours: string[]): ChknBoothAltmntDto[] {
    const result: ChknBoothAltmntDto[] = [];

    hours.forEach((alnCd, hour) => {
        if (!alnCd) return;
        const last = result.at(-1);
        if (last && last.alnCd === alnCd && last.operEndHour === hour) last.operEndHour = hour + 1;
        else result.push({ alnCd, operBgngHour: hour, operEndHour: hour + 1 });
    });

    return result;
}

export function toBooths(boothList: ChknBoothDto[]): Booth[] {
    const altmntByNo = new Map(boothList.map((booth) => [booth.boothNo, booth.altmntList]));

    return Array.from({ length: ISLAND_BOOTHS }, (_, i) => {
        const no = i + 1;

        return { no, side: toSide(no), hours: toHours(altmntByNo.get(no) ?? []) };
    });
}

export function isBoothAssigned(booth: Booth): boolean {
    return booth.hours.some(Boolean);
}

export function assignedBoothCount(island: CheckinIsland): number {
    return island.booths.filter(isBoothAssigned).length;
}

export function operatingBoothCount(island: CheckinIsland, hour: number): number {
    return island.booths.filter((booth) => booth.hours[hour]).length;
}

/** 오름차순 시각 목록을 이어지는 구간으로 묶는다 */
export function toHourRanges(hours: number[]): TimeRange[] {
    const ranges: TimeRange[] = [];

    hours.forEach((hour) => {
        const last = ranges.at(-1);
        if (last && last.end === hour) last.end = hour + 1;
        else ranges.push({ start: hour, end: hour + 1 });
    });

    return ranges;
}

/** 부스 배정의 합집합 — 블록차트 · 운영 여부 표시용 아일랜드 운영시간 */
export function toIslandRanges(island: CheckinIsland): TimeRange[] {
    return toHourRanges(DAY_HOUR_LIST.filter((hour) => operatingBoothCount(island, hour) > 0));
}

/** 여러 부스를 골라도 편집 화면은 번호가 가장 빠른 부스 하나를 기준으로 보인다 */
export function toLeadBooth(booths: Booth[], selection: BoothSelection): Booth | undefined {
    const leadNo = Math.min(...selection.boothNos);
    return booths.find((booth) => booth.no === leadNo);
}

/** 배정 시간은 미리 고르지 않는다 — 사용자가 막대에서 끈 범위에만 항공사를 칠한다 */
export function toBoothSelection(boothNos: number[]): BoothSelection | null {
    return boothNos.length === 0 ? null : { boothNos, hours: [] };
}

/** 편집 진입 시 배정된 첫 부스(없으면 1번)를 고른 상태로 시작한다 */
export function toDefaultSelection(booths: Booth[]): BoothSelection {
    const first = booths.find(isBoothAssigned) ?? booths[0];
    return { boothNos: [first?.no ?? 1], hours: [] };
}

export function toOperatingHours(booth: Booth): number[] {
    return DAY_HOUR_LIST.filter((hour) => booth.hours[hour]);
}

export function paintBooths(booths: Booth[], selection: BoothSelection, airline: string): Booth[] {
    const hours = new Set(selection.hours);

    return booths.map((booth) => {
        if (!selection.boothNos.includes(booth.no)) return booth;

        return { ...booth, hours: booth.hours.map((current, hour) => (hours.has(hour) ? airline : current)) };
    });
}

export function airlineColor(airlines: string[], airline: string): string {
    const index = airlines.indexOf(airline);
    return index < 0 ? UNKNOWN_AIRLINE_COLOR : AIRLINE_COLORS[index % AIRLINE_COLORS.length];
}

function toIslands(dto: UserSmltChknDto): CheckinIsland[] {
    return dto.islandList.map((island, i) => ({
        label: island.island,
        color: BLOCK_COLORS[i % BLOCK_COLORS.length],
        booths: toBooths(island.boothList),
        kiosk: island.kioskCnt,
        bagdrop: island.bagDropCnt,
    }));
}

export function toCheckinCounter(dto: CheckinCounterSource): TerminalCheckinCounter {
    return {
        total: dto.totCnt,
        airlines: dto.alnCdList,
        islandCodes: dto.islandCdList,
        islands: toIslands(dto),
        wait: toWaitLine(dto.waitList, dto.waitMaxCnt),
        ...toFlightDemand(dto.flightPax),
    };
}

export function toCheckinCounterKpis(
    data: TerminalCheckinCounter,
    islands: CheckinIsland[],
): PanelKpi[] {
    const boothCount = islands.reduce((total, island) => total + assignedBoothCount(island), 0);

    return [
        ...toFlightDemandKpis(data),
        { label: '체크인카운터 부스 운영 대수', value: formatCount(boothCount), unit: '대' },
    ];
}

export function toSaveReq(ymd: string, tmnlId: TmnlId, islands: CheckinIsland[]): UserSmltChknSaveReq {
    return {
        ymd,
        tmnlId,
        islandList: islands.map((island) => ({
            island: island.label,
            boothList: island.booths
                .map((booth) => ({ boothNo: booth.no, altmntList: toAltmntList(booth.hours) }))
                .filter((booth) => booth.altmntList.length > 0),
            kioskCnt: island.kiosk,
            bagDropCnt: island.bagdrop,
        })),
    };
}

export const EMPTY_CHECKIN_COUNTER: TerminalCheckinCounter = {
    total: 0,
    airlines: [],
    islandCodes: [],
    islands: [],
    wait: EMPTY_WAIT_LINE,
    reservationPsgCount: 0,
    departureFlightCount: 0,
    peakDepartureLabel: '-',
};

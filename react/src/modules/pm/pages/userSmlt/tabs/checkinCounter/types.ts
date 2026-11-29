import type { BlockColor, FlightDemandSummary, WaitLineData } from '../../types';

export type BoothSide = 'L' | 'R';

export interface Booth {
    no: number;
    side: BoothSide;
    /** 0~23시 칸마다 배정 항공사. 빈 문자열은 미배정 */
    hours: string[];
}

export interface CheckinIsland {
    label: string;
    color: BlockColor;
    booths: Booth[];
    kiosk: number;
    bagdrop: number;
}

/** 편집 Dock 에서 고른 부스(한 줄 안 연속 구간)와 배정할 시각(0~23, 오름차순) */
export interface BoothSelection {
    boothNos: number[];
    hours: number[];
}

export interface TerminalCheckinCounter extends FlightDemandSummary {
    total: number;
    airlines: string[];
    islandCodes: string[];
    islands: CheckinIsland[];
    wait: WaitLineData;
}

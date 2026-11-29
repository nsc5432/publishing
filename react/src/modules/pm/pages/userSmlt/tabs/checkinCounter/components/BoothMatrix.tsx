import type { CSSProperties } from 'react';
import { pad2 } from '@/lib/format';
import { formatHour } from '@/lib/time-range';
import { SIDE_BOOTHS } from '../constants';
import type { Booth } from '../types';
import { DAY_HOUR_LIST, airlineColor } from '../view';

interface BoothMatrixProps {
    booths: Booth[];
    airlines: string[];
}

/** 아일랜드 부스 36행 × 24시간 배정 — 상세 보기 팝업용 읽기 전용 */
export function BoothMatrix({ booths, airlines }: BoothMatrixProps) {
    return (
        <div className="bmatrix" role="table" aria-label="부스별 시간대 항공사 배정">
            <div className="bmatrix__row bmatrix__row--head" role="row">
                <span className="bmatrix__corner" role="columnheader">
                    부스
                </span>
                {DAY_HOUR_LIST.map((hour) => (
                    <span key={hour} className="bmatrix__hour" role="columnheader">
                        {pad2(hour)}
                    </span>
                ))}
            </div>

            {booths.map((booth) => (
                <div key={booth.no} className={`bmatrix__row${booth.no === SIDE_BOOTHS + 1 ? ' bmatrix__row--side' : ''}`} role="row">
                    <span className="bmatrix__booth" role="rowheader">
                        <i className="bmatrix__side">{booth.side}</i>
                        {pad2(booth.no)}
                    </span>
                    {booth.hours.map((airline, hour) => {
                        const runStart = airline !== '' && booth.hours[hour - 1] !== airline;

                        return (
                            <span
                                key={hour}
                                role="cell"
                                className={`bmatrix__cell${airline ? '' : ' is-empty'}${runStart ? ' is-start' : ''}`}
                                style={airline ? ({ '--cell-c': airlineColor(airlines, airline) } as CSSProperties) : undefined}
                                title={`${booth.no}번 부스 ${formatHour(hour)} ~ ${formatHour(hour + 1)} ${airline || '미배정'}`}
                            >
                                {runStart ? airline : ''}
                            </span>
                        );
                    })}
                </div>
            ))}
        </div>
    );
}

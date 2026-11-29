import { useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { pad2 } from '@/lib/format';
import { formatHour, formatRanges } from '@/lib/time-range';
import type { BoothSelection, CheckinIsland } from '../types';
import { DAY_HOUR_LIST, airlineColor, toHourRanges, toLeadBooth, toOperatingHours } from '../view';

interface BoothTimelineProps {
    island: CheckinIsland;
    airlines: string[];
    selection: BoothSelection;
    onPickHours: (hours: number[]) => void;
    disabled?: boolean;
}

interface HourDrag {
    anchor: number;
    head: number;
}

const SCALE = Array.from({ length: 7 }, (_, tick) => formatHour(tick * 4));

/** 포인터가 시간 막대 밖으로 벗어나도 가로 위치로 가장 가까운 칸을 고른다 */
function hourAt(track: HTMLElement, clientX: number): number | null {
    const slots = [...track.querySelectorAll<HTMLElement>('[data-pick-hour]')];
    const slot = slots.find((candidate) => clientX < candidate.getBoundingClientRect().right) ?? slots.at(-1);

    return slot ? Number(slot.dataset.pickHour) : null;
}

/**
 * 가운데 열 — 대표 부스(고른 부스 중 번호가 가장 빠른 부스)의 24시간 배정을 보이고,
 * 끌어서 고른 연속 구간만 배정 시간으로 삼는다.
 */
export function BoothTimeline({ island, airlines, selection, onPickHours, disabled = false }: BoothTimelineProps) {
    const [drag, setDrag] = useState<HourDrag | null>(null);

    const lead = toLeadBooth(island.booths, selection);
    if (!lead) return null;

    const picked = new Set(selection.hours);
    const isPicked = (hour: number) =>
        drag ? hour >= Math.min(drag.anchor, drag.head) && hour <= Math.max(drag.anchor, drag.head) : picked.has(hour);
    const hasPick = drag !== null || picked.size > 0;

    const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (disabled || event.button !== 0) return;

        const hour = hourAt(event.currentTarget, event.clientX);
        if (hour === null) return;

        event.currentTarget.setPointerCapture(event.pointerId);
        setDrag({ anchor: hour, head: hour });
    };

    const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (!drag) return;

        const head = hourAt(event.currentTarget, event.clientX);
        if (head !== null && head !== drag.head) setDrag({ ...drag, head });
    };

    const handlePointerUp = () => {
        if (!drag) return;

        // 이미 고른 한 칸만 다시 누르면 선택을 푼다
        const single = drag.anchor === drag.head && picked.size === 1 && picked.has(drag.anchor);
        onPickHours(single ? [] : DAY_HOUR_LIST.filter(isPicked));
        setDrag(null);
    };

    return (
        <div className="btime">
            <p className="btime__head">
                <span className="btime__label">{picked.size > 0 ? '배정 시간' : '운영시간'}</span>
                <strong className="btime__value">
                    {picked.size > 0
                        ? formatRanges(toHourRanges(selection.hours), '선택 없음')
                        : formatRanges(toHourRanges(toOperatingHours(lead)), '미운영')}
                </strong>
                {selection.boothNos.length > 1 && (
                    <span className="btime__note">
                        {lead.no}번 부스 기준 · {selection.boothNos.length}대에 함께 배정
                    </span>
                )}
            </p>

            <div className="btime__row btime__row--pick">
                <span className="btime__booth">
                    <i className="btime__side">{lead.side}</i>
                    {pad2(lead.no)}
                </span>
                <div
                    className={`btime__track${hasPick ? ' has-pick' : ''}${drag ? ' is-dragging' : ''}${disabled ? ' is-disabled' : ''}`}
                    role="group"
                    aria-label={`배정 시간 선택 (${lead.no}번 부스 기준)`}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={() => setDrag(null)}
                >
                    {lead.hours.map((airline, hour) => {
                        const runStart = airline !== '' && lead.hours[hour - 1] !== airline;

                        return (
                            <span
                                key={hour}
                                data-pick-hour={hour}
                                className={`btime__slot${airline ? '' : ' is-empty'}${runStart ? ' is-start' : ''}${isPicked(hour) ? ' is-on' : ''}`}
                                style={airline ? ({ '--cell-c': airlineColor(airlines, airline) } as CSSProperties) : undefined}
                                title={`${lead.no}번 부스 ${formatHour(hour)} ~ ${formatHour(hour + 1)} ${airline || '미배정'}`}
                            >
                                {runStart ? airline : ''}
                            </span>
                        );
                    })}
                </div>
            </div>

            <div className="btime__row btime__row--scale" aria-hidden="true">
                <span className="btime__booth" />
                <div className="btime__scale">
                    {SCALE.map((tick) => (
                        <span key={tick}>{tick}</span>
                    ))}
                </div>
            </div>
        </div>
    );
}

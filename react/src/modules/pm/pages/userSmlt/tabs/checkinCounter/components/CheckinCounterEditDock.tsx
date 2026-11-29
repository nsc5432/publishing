import { useRef, useState } from 'react';
import { T1WhiteIcon, T2WhiteIcon } from '@/components/icons';
import type { TerminalKind } from '../../../types';
import { CountStepper } from '../../../components/CountStepper';
import { useDockHeight } from '../../../hooks/useDockHeight';
import { ISLAND_BOOTHS } from '../constants';
import type { BoothSelection, CheckinIsland } from '../types';
import { assignedBoothCount, paintBooths, toBoothSelection, toDefaultSelection } from '../view';
import { AirlinePalette } from './AirlinePalette';
import { BoothGrid } from './BoothGrid';
import { BoothMatrixModal } from './BoothMatrixModal';
import { BoothTimeline } from './BoothTimeline';

interface CheckinCounterEditDockProps {
    disabled: boolean;
    terminal: TerminalKind;
    codes: string[];
    islands: CheckinIsland[];
    selected: string[];
    onSelect: (label: string) => void;

    draft: CheckinIsland | null;
    changed: boolean;
    onPatch: (next: Partial<CheckinIsland>) => void;

    airlines: string[];
    selection: BoothSelection | null;
    onSelectBooths: (selection: BoothSelection | null) => void;

    onConfirm: () => void;
    onCancel: () => void;
}

export function CheckinCounterEditDock({
    terminal,
    disabled,
    codes,
    islands,
    selected,
    onSelect,
    draft,
    changed,
    onPatch,
    airlines,
    selection,
    onSelectBooths,
    onConfirm,
    onCancel,
}: CheckinCounterEditDockProps) {
    const dockRef = useRef<HTMLElement>(null);
    const [detailOpen, setDetailOpen] = useState(false);

    const BadgeIcon = terminal === 'T1' ? T1WhiteIcon : T2WhiteIcon;

    useDockHeight(dockRef);

    // 고른 부스가 없으면 배정된 첫 부스를 기준으로 보인다
    const current = selection ?? (draft ? toDefaultSelection(draft.booths) : null);
    const hasHours = (current?.hours.length ?? 0) > 0;

    const selectBooths = (boothNos: number[]) => {
        if (!draft) return;

        onSelectBooths(toBoothSelection(boothNos));
    };

    const pickHours = (hours: number[]) => {
        if (!current) return;

        onSelectBooths({ ...current, hours });
    };

    const assignAirline = (airline: string) => {
        if (disabled || !draft || !current || !hasHours) return;

        onPatch({ booths: paintBooths(draft.booths, current, airline) });
    };

    const selectedBoothNos = current?.boothNos ?? [];

    return (
        <section ref={dockRef} className="dock" data-editor="checkin" aria-label="아일랜드 편집">
            <div className="dock__head">
                <span className="dock__tmnl" data-terminal={terminal} role="img" aria-label={terminal}>
                    <BadgeIcon aria-hidden="true" />
                </span>
                <div className="isles" role="group" aria-label="아일랜드 선택">
                    {codes.map((code) => {
                        const island = islands.find((it) => it.label === code);

                        return (
                            <button
                                key={code}
                                type="button"
                                className={`isle${island ? ' is-on' : ''}${selected.includes(code) ? ' is-sel' : ''}`}
                                aria-pressed={selected.includes(code)}
                                onClick={() => onSelect(code)}
                            >
                                <i className="gatepick__dot" style={island ? { background: `var(--${island.color})` } : undefined} aria-hidden="true" />
                                {code}
                            </button>
                        );
                    })}
                </div>
            </div>

            {draft === null ? (
                <p className="dock__empty">편집할 아일랜드가 없습니다.</p>
            ) : (
                <>
                    <div className="dock__cols">
                        <section className="dock__col">
                            <p className="dsec__title">
                                {draft.label} 아일랜드 {assignedBoothCount(draft)}대 / {ISLAND_BOOTHS}대
                            </p>

                            <div className="booths">
                                <div className="booths__row">
                                    <span className="booths__side">L</span>
                                    <BoothGrid booths={draft.booths} side="L" selected={selectedBoothNos} onSelect={selectBooths} disabled={disabled} />
                                </div>

                                <span className="booths__spine" aria-hidden="true" />

                                <div className="booths__row">
                                    <span className="booths__side">R</span>
                                    <BoothGrid booths={draft.booths} side="R" selected={selectedBoothNos} onSelect={selectBooths} disabled={disabled} />
                                </div>
                            </div>
                        </section>

                        <section className="dock__col">
                            <p className="dsec__title">
                                운영시간 / 항공사
                                <button type="button" className="dsec__more" onClick={() => setDetailOpen(true)}>
                                    상세 보기
                                </button>
                            </p>

                            {current && <BoothTimeline island={draft} airlines={airlines} selection={current} onPickHours={pickHours} disabled={disabled} />}

                            {!disabled && <AirlinePalette airlines={airlines} ready={hasHours} onPick={assignAirline} />}
                        </section>

                        <section className="dock__col">
                            <p className="dsec__title">
                                셀프 서비스
                            </p>
                            <CountStepper label="셀프체크인" value={draft.kiosk} onChange={(kiosk) => onPatch({ kiosk })} disabled={disabled} />
                            <CountStepper label="셀프백드롭" value={draft.bagdrop} onChange={(bagdrop) => onPatch({ bagdrop })} disabled={disabled} />
                        </section>
                    </div>

                    <div className="dock__foot">
                        <button type="button" className="btn btn--ghost" onClick={onCancel} disabled={!changed}>
                            취소
                        </button>
                        <button type="button" className="btn btn--primary" onClick={onConfirm} disabled={disabled || !changed}>
                            적용
                        </button>
                    </div>
                </>
            )}

            {detailOpen && draft && <BoothMatrixModal island={draft} airlines={airlines} onClose={() => setDetailOpen(false)} />}
        </section>
    );
}

import { Fragment, useState, type CSSProperties, type MouseEvent } from 'react';
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { formatCount, pad2 } from '@/lib/format';
import type { SmltType } from '@/types/api.types';
import { useSmltExcnRpt } from '../hooks/useSmltExcnRpt';
import { EXCN_EXCL_REASON_LABEL, type ExcnExclReason, type ExcnFltView, type ExcnTmnlView, type TerminalKind } from '../types';

interface SmltExcnRptModalProps {
    smltId: string;
    smltType: SmltType;
    onClose: () => void;
}

interface TimelineProps {
    tv: ExcnTmnlView;
    hour: number;
    onSelect: (hour: number) => void;
}

interface HourPanelProps {
    tv: ExcnTmnlView;
    hour: number;
}

interface ExclListProps {
    tv: ExcnTmnlView;
    recorded: boolean;
}

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const TERMINALS: TerminalKind[] = ['T1', 'T2'];
/** 원천 변경은 실행 당시 사유를 알 수 없어 경고색을 쓰지 않는다 */
const CHIP_TONE: Record<ExcnExclReason, string> = { alot: 'exr-chip--bad', seat: 'exr-chip--warn', psg: 'exr-chip--warn', changed: 'exr-chip--p' };
/** 막대 최대 높이(px) — .exr-fb 높이에서 숫자 줄을 뺀 값 */
const BAR_MAX = 36;

/** 운영 수량 칸 — 값이 클수록 진한 보라. 진한 칸은 글자를 흰색으로 바꾼다 */
function heatStyle(value: number, max: number): CSSProperties {
    const ratio = value / max;

    return { backgroundColor: `rgba(68, 65, 204, ${(0.1 + 0.75 * ratio).toFixed(2)})`, color: ratio > 0.55 ? '#fff' : undefined };
}

function busiestHour(tv: ExcnTmnlView): number {
    const totals = HOURS.map((hour) => tv.hourIncl[hour] + tv.hourExcl[hour]);
    const max = Math.max(...totals);

    return max > 0 ? totals.indexOf(max) : 9;
}

function reasonText(flt: ExcnFltView): string {
    return flt.reasons.map((reason) => EXCN_EXCL_REASON_LABEL[reason]).join(' · ');
}

/**
 * 요약보기 '실행경과' — 24시간 통합 타임라인(시안 B).
 * 왼쪽은 출발편(반영 · 제외) · 아일랜드별 배정 카운터 · 출국장 운영 · 보안검색대를 같은 시간축으로 쌓고,
 * 시각을 누르면 오른쪽 패널이 그 시각의 편 · 제외 사유 · 운영 수량으로 바뀐다. 제외 편 전체는 아래 접이식 표에 둔다.
 */
export function SmltExcnRptModal({ smltId, smltType, onClose }: SmltExcnRptModalProps) {
    const { view, error, retry } = useSmltExcnRpt(smltId, smltType);
    const [tmnl, setTmnl] = useState<TerminalKind | null>(null);
    const [hour, setHour] = useState<number | null>(null);

    const activeTmnl = tmnl ?? view?.defaultTmnl ?? 'T1';
    const tv = view?.tmnls[activeTmnl] ?? null;
    const activeHour = hour ?? (tv ? busiestHour(tv) : 9);

    const handleTmnl = (next: TerminalKind) => {
        setTmnl(next);
        setHour(null);
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="exr" aria-describedby={undefined}>
                <header className="exr-head">
                    <div className="exr-head-main">
                        <div className="exr-title">
                            <DialogTitle asChild>
                                <strong>실행경과</strong>
                            </DialogTitle>
                            {view && (
                                <>
                                    <span className="exr-chip exr-chip--p">{view.simulationLabel}</span>
                                    <span className="exr-meta">
                                        기준일자 <b>{view.excnYmdText}</b>
                                    </span>
                                    <span className="exr-meta">
                                        실행 <b>{view.planText}</b>
                                    </span>
                                </>
                            )}
                        </div>
                        {view && (
                            <div className="exr-rsrc" aria-label="사용한 리소스">
                                {view.rsrcIds.map((rsrcId) => (
                                    <span key={rsrcId}>{rsrcId}</span>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="exr-head-side">
                        <div className="exr-seg" role="group" aria-label="터미널">
                            {TERMINALS.map((item) => (
                                <button key={item} type="button" aria-pressed={item === activeTmnl} disabled={!view} onClick={() => handleTmnl(item)}>
                                    {item}
                                </button>
                            ))}
                        </div>
                        <DialogClose className="exr-x" aria-label="팝업 닫기">
                            ×
                        </DialogClose>
                    </div>
                </header>

                {view && tv ? (
                    <>
                        <div className="exr-top">
                            <div className="exr-kpis">
                                {tv.kpis.map((kpi) => (
                                    <div key={kpi.label} className={`exr-kpi${kpi.tone === 'bad' ? ' is-bad' : ''}`}>
                                        <span className="exr-kpi-k">{kpi.label}</span>
                                        <span className="exr-kpi-v">
                                            {kpi.value}
                                            {kpi.unit && <small>{kpi.unit}</small>}
                                        </span>
                                        <span className="exr-kpi-s">{kpi.sub}</span>
                                    </div>
                                ))}
                            </div>
                            {view.notices.length > 0 && (
                                <ul className="exr-notice">
                                    {view.notices.map((notice) => (
                                        <li key={notice}>{notice}</li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        <div className="exr-main">
                            <div className="exr-grid">
                                <Timeline tv={tv} hour={activeHour} onSelect={setHour} />
                            </div>
                            <HourPanel tv={tv} hour={activeHour} />
                        </div>

                        <ExclList key={activeTmnl} tv={tv} recorded={view.exclRcrd} />
                    </>
                ) : (
                    <div className="exr-state" aria-live="polite">
                        {error ? (
                            <>
                                <span className="exr-state-err">{error}</span>
                                <button type="button" className="exr-retry" onClick={retry}>
                                    다시 불러오기
                                </button>
                            </>
                        ) : (
                            <span>실행경과를 불러오는 중입니다.</span>
                        )}
                    </div>
                )}

                <footer className="exr-foot">
                    <span className="exr-foot-note">{view?.footNote ?? ''}</span>
                    <DialogClose className="exr-close">닫기</DialogClose>
                </footer>
            </DialogContent>
        </Dialog>
    );
}

function Timeline({ tv, hour, onSelect }: TimelineProps) {
    const fltMax = Math.max(1, ...HOURS.map((item) => tv.hourIncl[item] + tv.hourExcl[item]));
    const sel = (item: number) => (item === hour ? ' is-sel' : '');

    // 칸이 수백 개라 칸마다 핸들러를 달지 않고 data-h 로 위임한다. 키보드는 시각 머리글 버튼으로 고른다
    const handleClick = (event: MouseEvent<HTMLDivElement>) => {
        const cell = (event.target as HTMLElement).closest<HTMLElement>('[data-h]');
        if (cell?.dataset.h) onSelect(Number(cell.dataset.h));
    };

    return (
        <div className="exr-tl" onClick={handleClick}>
            <span className="exr-rl" />
            {HOURS.map((item) => (
                <button key={item} type="button" className={`exr-hcol${sel(item)}`} data-h={item} aria-pressed={item === hour}>
                    {pad2(item)}
                </button>
            ))}

            <div className="exr-grp exr-grp--first">
                출발편 <span>보라 반영 · 빨강 제외</span>
            </div>
            <span className="exr-rl">편수</span>
            {HOURS.map((item) => {
                const incl = tv.hourIncl[item];
                const excl = tv.hourExcl[item];

                return (
                    <div key={item} className={`exr-fb${sel(item)}`} data-h={item} title={`${pad2(item)}시 반영 ${incl}편 · 제외 ${excl}편`}>
                        <span className="exr-fb-n">{incl + excl || ''}</span>
                        <i className="exr-fb-ex" style={{ height: (excl / fltMax) * BAR_MAX }} />
                        <i className="exr-fb-in" style={{ height: (incl / fltMax) * BAR_MAX }} />
                    </div>
                );
            })}

            <div className="exr-grp">
                체크인카운터 <span>아일랜드별 배정 카운터 수 · 칸에 올리면 배정 항공사</span>
            </div>
            {tv.islands.length === 0 && <div className="exr-row-empty">배정 기록이 없습니다.</div>}
            {tv.islands.map((row) => (
                <Fragment key={row.island}>
                    <span className="exr-rl">아일랜드 {row.island}</span>
                    {HOURS.map((item) => {
                        const value = row.counts[item];
                        const alnText = row.alnTexts[item];

                        return (
                            <div
                                key={item}
                                className={`exr-c${value ? '' : ' is-zero'}${sel(item)}`}
                                data-h={item}
                                style={value ? heatStyle(value, tv.islandMax) : undefined}
                                title={`아일랜드 ${row.island} ${pad2(item)}시 · ${value}대${alnText ? ` · ${alnText}` : ''}`}
                            >
                                {value || ''}
                            </div>
                        );
                    })}
                </Fragment>
            ))}

            <div className="exr-grp">
                출국장 운영 <span>빗금은 미운영</span>
            </div>
            {tv.gates.length === 0 && <div className="exr-row-empty">출국장 조건이 없습니다.</div>}
            {tv.gates.map((gate) => (
                <Fragment key={gate.dptgtNo}>
                    <span className="exr-rl" title={gate.oprText}>
                        {gate.label}
                    </span>
                    {HOURS.map((item) => (
                        <div
                            key={item}
                            className={`exr-c ${gate.open[item] ? 'is-open' : 'is-off'}${sel(item)}`}
                            data-h={item}
                            title={`${gate.label} ${pad2(item)}시 ${gate.open[item] ? '운영' : '미운영'}`}
                        />
                    ))}
                </Fragment>
            ))}

            <div className="exr-grp">
                보안검색 <span>출국장별 보안검색대 수 · 운영 시간 동안 같은 수량</span>
            </div>
            {tv.gates.map((gate) => (
                <Fragment key={gate.dptgtNo}>
                    <span className="exr-rl">{gate.label}</span>
                    {HOURS.map((item) =>
                        gate.open[item] && gate.scshCntom > 0 ? (
                            <div key={item} className={`exr-c${sel(item)}`} data-h={item} style={heatStyle(gate.scshCntom, tv.scMax)}>
                                {gate.scshCntom}
                            </div>
                        ) : (
                            <div key={item} className={`exr-c is-off${sel(item)}`} data-h={item} />
                        ),
                    )}
                </Fragment>
            ))}
        </div>
    );
}

function HourPanel({ tv, hour }: HourPanelProps) {
    const flights = tv.flights.filter((flt) => flt.hour === hour);
    const included = flights.filter((flt) => !flt.excluded);
    const exclCnt = flights.length - included.length;
    const counters = tv.islands.reduce((acc, row) => acc + row.counts[hour], 0);
    const openGates = tv.gates.filter((gate) => gate.open[hour]);
    const lanes = openGates.reduce((acc, gate) => acc + gate.scshCntom, 0);

    const alnCounts = new Map<string, number>();
    included.forEach((flt) => alnCounts.set(flt.alnCd, (alnCounts.get(flt.alnCd) ?? 0) + 1));
    const alnList = [...alnCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

    return (
        <aside className="exr-side" aria-live="polite">
            <div className="exr-side-head">
                <h3>
                    {tv.tmnl} {pad2(hour)}:00 ~ {pad2(hour + 1)}:00
                </h3>
                <div className="exr-mini">
                    <div>
                        <span>배정 카운터</span>
                        <b>{formatCount(counters)}대</b>
                    </div>
                    <div>
                        <span>운영 출국장</span>
                        <b>{openGates.length}곳</b>
                    </div>
                    <div>
                        <span>보안검색대</span>
                        <b>{formatCount(lanes)}대</b>
                    </div>
                </div>
                <div className="exr-side-chips">
                    <span className="exr-chip exr-chip--p">반영 {included.length}편</span>
                    {exclCnt > 0 && <span className="exr-chip exr-chip--bad">제외 {exclCnt}편</span>}
                    <span className="exr-muted">여객 {formatCount(included.reduce((acc, flt) => acc + flt.psgCnt, 0))}명</span>
                </div>
                {alnList.length > 0 && (
                    <div className="exr-alns">
                        {alnList.map(([alnCd, count]) => (
                            <span key={alnCd}>
                                <b>{alnCd}</b> {count}
                            </span>
                        ))}
                    </div>
                )}
            </div>
            <ul className="exr-list">
                {flights.length === 0 && <li className="exr-list-empty">이 시각에 출발편이 없습니다.</li>}
                {flights.map((flt) => (
                    <li key={flt.key} className={`exr-fl${flt.excluded ? ' is-ex' : ''}`}>
                        <span className="exr-flt">{flt.fltNm}</span>
                        <span className="exr-fl-aln">
                            {flt.alnNm}
                            {flt.boarding && <span className="exr-muted"> 탑승동</span>}
                            {flt.domestic && <span className="exr-muted"> 국내선</span>}
                        </span>
                        <FltTime flt={flt} />
                        {flt.excluded ? (
                            <span className="exr-fl-why">
                                {reasonText(flt)} · {flt.basisText}
                            </span>
                        ) : (
                            <span className="exr-fl-note">
                                체크인 {flt.chknWindowText} · 여객 {flt.psgText}
                            </span>
                        )}
                    </li>
                ))}
            </ul>
        </aside>
    );
}

function ExclList({ tv, recorded }: ExclListProps) {
    return (
        <details className="exr-ex">
            <summary>
                제외 출발편
                {recorded ? (
                    <>
                        <span className={`exr-chip ${tv.excluded.length > 0 ? 'exr-chip--bad' : 'exr-chip--g'}`}>{tv.excluded.length}편</span>
                        <span className="exr-muted">
                            {tv.tmnl} · {tv.reasonSummary}
                        </span>
                    </>
                ) : (
                    <span className="exr-muted">기록 없음</span>
                )}
            </summary>
            {recorded && tv.excluded.length > 0 && (
                <div className="exr-ex-scroll">
                    <table className="exr-table">
                        <thead>
                            <tr>
                                <th>편명</th>
                                <th>항공사</th>
                                <th>출발 (계획 → 예측)</th>
                                <th>체크인 구간</th>
                                <th className="num">여객</th>
                                <th>제외 사유</th>
                                <th>근거</th>
                            </tr>
                        </thead>
                        <tbody>
                            {tv.excluded.map((flt) => (
                                <tr key={flt.key}>
                                    <td className="exr-flt">{flt.fltNm}</td>
                                    <td>
                                        {flt.alnNm}
                                        {flt.boarding && <span className="exr-muted"> 탑승동</span>}
                                    </td>
                                    <td>
                                        <FltTime flt={flt} />
                                    </td>
                                    <td className="tnum">{flt.chknWindowText}</td>
                                    <td className="num">{flt.psgText}</td>
                                    <td>
                                        {flt.reasons.map((reason) => (
                                            <span key={reason} className={`exr-chip ${CHIP_TONE[reason]}`}>
                                                {EXCN_EXCL_REASON_LABEL[reason]}
                                            </span>
                                        ))}
                                    </td>
                                    <td className="exr-why">{flt.basisText}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </details>
    );
}

function FltTime({ flt }: { flt: ExcnFltView }) {
    return (
        <span className="exr-time">
            {flt.schdlText}
            {flt.predcText && flt.predcText !== flt.schdlText && (
                <>
                    {' → '}
                    <span className="exr-delay">{flt.predcText}</span>
                </>
            )}
        </span>
    );
}

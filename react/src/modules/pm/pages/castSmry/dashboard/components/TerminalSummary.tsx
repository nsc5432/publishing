import { useEffect, useId, useRef, useState } from 'react';
import t1White from '@/assets/svg/t1-white.svg';
import t2White from '@/assets/svg/t2-white.svg';
import t1Gray from '@/assets/svg/t1-gray.svg';
import t2Gray from '@/assets/svg/t2-gray.svg';
import mapIcon from '@/assets/svg/map-icon.svg';
import mapWhiteIcon from '@/assets/svg/map-white-icon.svg';
import { Icon } from '@/components/icons/InlineIcon';
import { stepHhmm } from '@/lib/format';
import { FcltCard } from './FcltCard';
import { TerminalChart } from './TerminalChart';
import { EMPTY_TERMINAL_VIEW } from '../view';
import type { CongestionStatus, DsbdCategory } from '@/types/api.types';
import type { FcltCardType, TerminalKind, TerminalView } from '../types';

type ViewKind = 'summary' | 'table';

interface TerminalSummaryProps {
    terminal: TerminalKind;
    data: TerminalView | null;
    hhmm: string;
    category: DsbdCategory;
    titleCategory: DsbdCategory | null;
    onTimeChange: (hhmm: string) => void;
    onFcltDetail: (fcltType: FcltCardType, unitCd: string, hhmm: string) => void;
    onFcltMove: (fcltType: FcltCardType) => void;
    onMapMove: () => void;
}

interface TerminalImages {
    big: string;
    watermark: string;
}

interface CongestionTheme {
    panelClass: string;
}

const TITLE_LEAD: Record<DsbdCategory, string> = {
    PSG: '터미널 여객수가',
    FLT: '운항편이',
    CHKN: '체크인카운터에 대기인원이',
    DEP: '출국장에 대기인원이',
};

const LEGEND_SUBJECT: Record<DsbdCategory, string> = {
    PSG: '터미널',
    FLT: '터미널',
    CHKN: '체크인카운터',
    DEP: '출국장',
};

const DETAIL_TITLE: Record<DsbdCategory, string> = {
    PSG: '터미널 예측 상세',
    FLT: '운항편 예측 상세',
    CHKN: '체크인카운터 예측 상세',
    DEP: '출국장 예측 상세',
};

const TERMINAL_IMAGES: Record<TerminalKind, TerminalImages> = {
    T1: { big: t1White, watermark: t1Gray },
    T2: { big: t2White, watermark: t2Gray },
};

const CONGESTION_THEMES: Record<CongestionStatus, CongestionTheme> = {
    FREE: { panelClass: 'panel-blue' },
    NORMAL: { panelClass: 'panel-green' },
    BUSY: { panelClass: 'panel-orange' },
    VERY_BUSY: { panelClass: 'panel-red' },
};

/** 조회 시각에 등급을 산정할 수 있는 시설이 없을 때 — 여유/보통 색으로 대신하지 않는다 */
const UNKNOWN_THEME: CongestionTheme = { panelClass: 'panel-gray' };

export function TerminalSummary({ terminal, data, hhmm, category, titleCategory, onTimeChange, onFcltDetail, onFcltMove, onMapMove }: TerminalSummaryProps) {
    const view = data ?? EMPTY_TERMINAL_VIEW;
    const images = TERMINAL_IMAGES[terminal];
    const theme = view.cgnStatus === null ? UNKNOWN_THEME : CONGESTION_THEMES[view.cgnStatus];
    const legendSubject = LEGEND_SUBJECT[category];
    const laterHhmm = stepHhmm(hhmm, 1);
    const earlierHhmm = stepHhmm(hhmm, -1);
    const summaryScopeText = view.summaryScope
        .filter((chip) => chip.active)
        .map((chip) => chip.label)
        .join(' + ');

    const [viewKind, setViewKind] = useState<ViewKind>('summary');
    const [selectedRow, setSelectedRow] = useState(view.defaultSelectedRow);
    const selectedRowRef = useRef<HTMLDivElement>(null);
    const summaryTipId = useId();

    useEffect(() => {
        setSelectedRow(view.defaultSelectedRow);
    }, [view.defaultSelectedRow]);

    useEffect(() => {
        if (viewKind === 'table') selectedRowRef.current?.scrollIntoView({ block: 'nearest' });
    }, [viewKind, selectedRow]);

    return (
        <section className={`panel ${theme.panelClass}`}>
            <div className="p-top">
                <button type="button" className="p-iconbox" data-terminal={terminal} aria-label={`${terminal} 맵형태보기로 이동`} onClick={onMapMove}>
                    <span className="p-iconbox-lbl">출국장</span>
                    <img className="tbig" alt="terminal" src={images.big} />
                    <span className="p-map" aria-hidden="true">
                        <img className="p-map-ic" alt="" src={mapWhiteIcon} />
                        <img className="p-map-ic p-map-ic--on" alt="" src={mapIcon} />
                    </span>
                </button>
                <div className="p-mid">
                    <div className="p-stats">
                        <div className="p-note">지난주 同요일 대비</div>
                        <div className="p-stat-main">
                            <div className="p-stat-icons">
                                <Icon name="plane" className="i-blue i-26" />
                                <Icon name="people" className="i-teal i-26" />
                            </div>
                            <div className="p-stat-lines">
                                <div className="p-line">
                                    <span className="p-big">{view.stats.flights.value}</span>
                                    <span className="p-u">편</span>
                                    <span className="p-delta">{view.stats.flights.delta}</span>
                                </div>
                                <div className="p-line">
                                    <span className="p-big">{view.stats.pax.value}</span>
                                    <span className="p-u">명</span>
                                    <span className="p-delta">{view.stats.pax.delta}</span>
                                </div>
                            </div>
                            <div className="board">
                                <div className="k">탑승률</div>
                                <div>
                                    <span className="v">{view.stats.boardingRate}</span>
                                    <span className="u">%</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="p-peak">
                        <div className="peak-title">피크시간</div>
                        <div className="peak-body">
                            <div className="peak-cells">
                                <div className="peak-badge" data-terminal={terminal}>
                                    <div className="k">{view.peak.ampm}</div>
                                    <div className="v">{view.peak.time}</div>
                                </div>
                                <div className="cell">
                                    <div className="k">대기인원</div>
                                    <div>
                                        <b>{view.peak.totalWait}</b>
                                        <span className="u">명</span>
                                    </div>
                                </div>
                                <div className="cell">
                                    <div className="k">대기시간</div>
                                    <div>
                                        <b>{view.peak.avgWait}</b>
                                        <span className="u">분</span>
                                    </div>
                                </div>
                                <div className="cell">
                                    <div className="k">처리인원</div>
                                    <div>
                                        <b>{view.peak.process}</b>
                                        <span className="u">명</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="chartbox">
                    <div className="chart-bg" style={{ backgroundImage: `url("${images.watermark}")` }} />
                    <div className="legend">
                        <span>
                            <i style={{ background: '#f43f3f' }} />
                            {legendSubject} Cast
                        </span>
                        <span>
                            <i style={{ background: '#3b82f6' }} />
                            {legendSubject} Xovis
                        </span>
                        <span>
                            <i className="legend__bar" />
                            운항편
                        </span>
                    </div>
                    <TerminalChart rsltList={view.chart.rsltList} selectedHhmm={hhmm} onHourSelect={onTimeChange} />
                </div>
            </div>

            <div className="p-title-row">
                <div className="p-title">
                    <span className="p-title-in">
                        <span className="p-title-txt">{view.barText}</span>
                        <span className="p-time-step">
                            <button type="button" aria-label="10분 전" disabled={!earlierHhmm} onClick={() => onTimeChange(earlierHhmm)}>
                                <Icon name="chevL" />
                            </button>
                            <button type="button" aria-label="10분 뒤" disabled={!laterHhmm} onClick={() => onTimeChange(laterHhmm)}>
                                <Icon name="chevR" />
                            </button>
                        </span>
                    </span>
                </div>
                <div className="p-bar">
                    {titleCategory && <span className="p-bar-txt">{TITLE_LEAD[titleCategory]} 가장 많을 때</span>}
                    <button
                        type="button"
                        className={`p-switch${viewKind === 'summary' ? ' on' : ''}`}
                        aria-pressed={viewKind === 'summary'}
                        onClick={() => setViewKind(viewKind === 'summary' ? 'table' : 'summary')}
                    >
                        <i aria-hidden="true" />
                        <span>{viewKind === 'summary' ? '요약' : '상세'}</span>
                    </button>
                </div>
            </div>

            <div className="view" hidden={viewKind !== 'summary'}>
                <div className="sum-top">
                    {/* 운항 계획 */}
                    <div className="sum-two">
                        <div className="p-note">운항 계획</div>
                        {view.summaryStats.map((slot, slotIndex) => (
                            <div className="sum-cell" key={slot.label} title={slot.range}>
                                <div className="sum-time">
                                    <span>{slot.label}</span>
                                </div>
                                <div className="sum-metrics">
                                    {slotIndex === 0 && (
                                        <div className="sum-metric-icons">
                                            {slot.stats.map((stat) => (
                                                <Icon key={stat.unit} name={stat.icon} className={stat.iconClass} />
                                            ))}
                                        </div>
                                    )}
                                    <div className="sum-metric-values">
                                        {slot.stats.map((stat) => (
                                            <div className="sum-metric" key={stat.unit}>
                                                <div className="val">
                                                    <span className="big">{stat.value}</span>
                                                    <span className="u">{stat.unit}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                    {/* 요약정보 (랜드사이드, 아일랜드, 출국장) */}
                    <div
                        className="sum-info"
                        tabIndex={view.summaryTip.length > 0 ? 0 : undefined}
                        aria-describedby={view.summaryTip.length > 0 ? summaryTipId : undefined}
                    >
                        <div className="p-note">요약정보</div>
                        <div className="lbl">
                            <Multiline text={view.summaryTarget} />
                        </div>
                        <ul className="sum-scope" aria-label="계산 대상 시설">
                            {view.summaryScope.map((chip) => (
                                <li key={chip.label} className={`sum-scope-chip${chip.active ? ' on' : ''}`}>
                                    {chip.label}
                                </li>
                            ))}
                        </ul>
                        <div className="cells">
                            {view.summaryInfo.map((cell) => (
                                <div className="cell" key={cell.label}>
                                    <div className="k">
                                        <Multiline text={cell.label} />
                                    </div>
                                    <div className="val">
                                        <b>{cell.value}</b>
                                        <span className="u">{cell.unit}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                        {view.summaryTip.length > 0 && (
                            <div id={summaryTipId} className="sum-info-tip" role="tooltip">
                                <div className="sum-info-tip-head">
                                    {view.summaryTarget} · {summaryScopeText}
                                </div>
                                {view.summaryTip.map((row) => (
                                    <div className="sum-info-tip-row" key={row.label}>
                                        <span className="sum-info-tip-label">{row.label}</span>
                                        <span className="sum-info-tip-range">{row.range}</span>
                                        <span className="sum-info-tip-value">
                                            {row.value}
                                            <span className="sum-info-tip-unit">{row.unit}</span>
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="fclt-cards" data-terminal={terminal}>
                    {view.fcltCards.map((fcltCard) => (
                        <FcltCard
                            key={fcltCard.fcltType}
                            data={fcltCard}
                            onDetail={(unitCd, targetHhmm) => onFcltDetail(fcltCard.fcltType, unitCd, targetHhmm)}
                            onMove={() => onFcltMove(fcltCard.fcltType)}
                        />
                    ))}
                </div>
            </div>

            <div className="view" hidden={viewKind !== 'table'}>
                <h3 className="table-title">{DETAIL_TITLE[category]}</h3>
                <div className="table scroll-area">
                    <div className="thead">
                        <div>시간대</div>
                        <div>{category === 'FLT' ? '운항편수' : '예약승객수'}</div>
                        <div>유입인원</div>
                        <div>처리인원</div>
                        <div>대기시간</div>
                        <div>처리시간</div>
                        <div title={category === 'FLT' ? '해당 터미널의 하루 전체 운항편수 대비 비중' : '예측 대기인원(명)'}>
                            {category === 'FLT' ? '시간대 비중(%)' : '대기인원'}
                        </div>
                    </div>
                    {view.tableRows.map((row, rowIndex) => (
                        <div
                            key={row.time}
                            ref={rowIndex === selectedRow ? selectedRowRef : undefined}
                            className={`trow${rowIndex === selectedRow ? ' sel' : ''}`}
                            onClick={() => setSelectedRow(rowIndex)}
                        >
                            <div>{row.time}</div>
                            <div>{row.pax}</div>
                            <div>{row.arrivalPax}</div>
                            <div>{row.processedPax}</div>
                            <div className="w">{row.wait}</div>
                            <div className="w">{row.process}</div>
                            <div>{category === 'FLT' ? row.timeShare : row.waitingPax}</div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

function Multiline({ text }: { text: string }) {
    return (
        <>
            {text.split('\n').map((line, lineIndex) => (
                <span key={lineIndex}>
                    {lineIndex > 0 && <br />}
                    {line}
                </span>
            ))}
        </>
    );
}

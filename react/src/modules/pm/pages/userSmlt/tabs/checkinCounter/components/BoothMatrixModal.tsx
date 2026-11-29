import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { formatRanges } from '@/lib/time-range';
import { ISLAND_BOOTHS } from '../constants';
import type { CheckinIsland } from '../types';
import { airlineColor, assignedBoothCount, toIslandRanges } from '../view';
import { BoothMatrix } from './BoothMatrix';

interface BoothMatrixModalProps {
    island: CheckinIsland;
    airlines: string[];
    onClose: () => void;
}

export function BoothMatrixModal({ island, airlines, onClose }: BoothMatrixModalProps) {
    const usedAirlines = new Set(island.booths.flatMap((booth) => booth.hours.filter(Boolean)));
    const legend = [...airlines.filter((airline) => usedAirlines.has(airline)), ...[...usedAirlines].filter((airline) => !airlines.includes(airline))];

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="bmodal" aria-describedby={undefined}>
                <header className="bmodal__head">
                    <DialogTitle className="bmodal__title">{island.label} 아일랜드 부스별 배정</DialogTitle>
                    <span className="bmodal__meta">
                        {assignedBoothCount(island)}대 / {ISLAND_BOOTHS}대 · 운영시간 {formatRanges(toIslandRanges(island), '미운영')}
                    </span>
                    <DialogClose className="bmodal__x" aria-label="팝업 닫기">
                        ×
                    </DialogClose>
                </header>

                {legend.length > 0 && (
                    <ul className="bmodal__legend" aria-label="항공사 색상">
                        {legend.map((airline) => (
                            <li key={airline}>
                                <i style={{ background: airlineColor(airlines, airline) }} aria-hidden="true" />
                                {airline}
                            </li>
                        ))}
                    </ul>
                )}

                <div className="bmodal__body">
                    <BoothMatrix booths={island.booths} airlines={airlines} />
                </div>
            </DialogContent>
        </Dialog>
    );
}

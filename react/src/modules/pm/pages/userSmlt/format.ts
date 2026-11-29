import { formatRanges as formatRangeList, type TimeRange } from '@/lib/time-range';

export { formatHour, toHourList, totalHours } from '@/lib/time-range';

/** 운영 구간을 `06:00 ~ 20:00` 형태로 (구간이 여러 개면 콤마로 잇는다) */
export function formatRanges(ranges: TimeRange[]): string {
    return formatRangeList(ranges, '미설정');
}

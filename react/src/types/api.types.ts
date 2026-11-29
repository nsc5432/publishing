export interface JsonResponse {
    error: boolean;
    errorMessage: string;
}

export interface ApiResponse<T> {
    success: boolean;
    data: T;
    message?: string;
}

export interface ApiError {
    status: number;
    message: string;
    code?: string;
}

export type TmnlId = 'T1' | 'T2';

export type CongestionStatus = 'FREE' | 'NORMAL' | 'BUSY' | 'VERY_BUSY';

export type SmltType = 'DAILY' | 'USER';

export type FcltType = 'CHKN' | 'SLFCHKN' | 'DEP' | 'SC' | 'CMRC';

export type YnFlag = 'Y' | 'N';

export interface UserInfo extends JsonResponse {
    userId: string;
    userNm: string;
    deptNm: string;
    roleIdList: string[];
}

/* ================= 일일 시뮬레이션 - 요약보기(대시보드) ================= */

export interface DsbdBaseInfoDto extends JsonResponse {
    smltId: string;
    ymd: string;
    smltType: SmltType;
    lastCalcDt: string;
    nextCalcDt: string;
    avlTimes: string[];
    /** 실행경과 버튼 배지 — 발행에서 빠진 출발편 수. 기록이 없으면 null */
    exclFltCnt?: number | null;
}

export interface FltPlanDto {
    depFltCnt: number;
    arrFltCnt: number;
    totFltCnt: number;
    depPsgCnt: number;
    totPsgCnt: number;
}

export interface HourlyPsgItemDto {
    time: string;
    psgCnt: number;
    fcstPsgCnt: number;
}

export interface HourlyPsgDto {
    tmnlId: TmnlId;
    totPsgCnt: number;
    maxPsgCnt: number;
    itemList: HourlyPsgItemDto[];
}

export interface DowAttrDto {
    dowNm: string;
    dowType: 'WEEKDAY' | 'WEEKEND' | 'PRE_WEEKEND' | 'HOLIDAY';
    spclNote: string;
}

export interface WeatherDto {
    wthrCn: string;
    maxTp: number;
    minTp: number;
    hmdtVl: number;
    wsVl: number;
    rwyAtm: number;
}

export interface DsbdHeaderDto extends JsonResponse {
    ymd: string;
    fltPlan: FltPlanDto;
    hourlyPsgList: HourlyPsgDto[];
    dowAttr: DowAttrDto;
    weather: WeatherDto;
}

export interface PeakDto {
    ampm: 'AM' | 'PM';
    peakTime: string;
    wtngPsgCnt: number;
    avgWtngHr: number;
    prcsPsgCnt: number;
}

export interface DsbdFltIntrvlDto {
    bgnHhmm: string;
    endHhmm: string;
    fltCnt: number;
    psgCnt: number;
    yesterdayFltDiffCnt: number;
    yesterdayPsgDiffCnt: number;
}

export interface TmnlSmryDto extends JsonResponse {
    tmnlId: TmnlId;
    fltCnt: number;
    fltDiffCnt: number;
    yesterdayFltDiffCnt: number;
    psgCnt: number;
    psgDiffCnt: number;
    yesterdayPsgDiffCnt: number;
    brdgRate: number;
    /** hhmm 의 체크인 / 출국장 시설 중 최고 등급. 전부 산정 불가면 null */
    cgnStatus: CongestionStatus | null;
    intrvlMin: number;
    intrvlFltCnt: number;
    intrvlPsgCnt: number;
    intrvlYesterdayFltDiffCnt: number;
    intrvlYesterdayPsgDiffCnt: number;
    intrvlList: DsbdFltIntrvlDto[];
    /**
     * 요약정보 — 대상은 요청 category 를 따른다 (PSG/FLT 랜드사이드 = 아일랜드 + 출국장, CHKN 아일랜드 전체, DEP 출국장 전체)
     * 랜드사이드 대기인원만 피크시간과 같은 CAST 원값(CC + LGT)이다
     */
    smryWtngPsgCnt: number | null;
    /** [hhmm, hhmm+intrvlMin) 처리 여객 평균 대기시간 (초). 랜드사이드는 아일랜드 + 출국장, 한쪽만 산정되면 그 값 */
    smryAvgWtngSec: number | null;
    /** hhmm 10분 결과([hhmm-10, hhmm) 행) 유입. 랜드사이드는 아일랜드 유입 (진입) */
    smryIntvArvlPsgCnt: number | null;
    /** hhmm 10분 결과([hhmm-10, hhmm) 행) 처리. 랜드사이드는 출국장 처리 (진출) */
    smryIntvPrcsPsgCnt: number | null;
    /** 랜드사이드는 아일랜드 유입 (진입) */
    smryArvlPsgCnt: number | null;
    /** 랜드사이드는 출국장 처리 (진출) */
    smryPrcsPsgCnt: number | null;
    peak: PeakDto;
}

export type DsbdCategory = 'PSG' | 'FLT' | 'CHKN' | 'DEP';

export interface DsbdRsltDto {
    time: string;
    psgCnt: number;
    fltCnt: number;
    wtngPsgCnt: number | null;
    wtngHr: number;
    arvlPsgCnt: number | null;
    prcsPsgCnt: number;
    prcsHr: number;
    prcsRate: number;
    fcstWtngPsgCnt: number;
    lastWeekWtngPsgCnt: number;
}

export interface FcltRecommendDto {
    targetNm: string;
    reqCnt: number | null;
    needAssignYn: YnFlag;
}

export interface FcltUnitDto {
    unitCd: string;
    cgnStatus: CongestionStatus | null;
    useYn: YnFlag;
}

export interface DsbdFcltCardDto {
    cardId: string;
    fcltType: Extract<FcltType, 'CHKN' | 'DEP'>;
    island: string;
    dptgtNo: string;
    fcltNm: string;
    totCnt: number;
    oprCnt: number;
    wtngPsgCnt: number;
    /** [hhmm, hhmm+60) 유입인원 합. 출국장은 LGT. 도출할 행이 없으면 null */
    hrlyArvlPsgCnt: number | null;
    hrlyPrcsPsgCnt: number;
    /** 추천 수량(reqCnt)을 hhmm 부터 적용했을 때 [hhmm, hhmm+60) 예측 처리인원. 출국장은 보안검색대. 산정 불가면 null */
    reqHrlyPrcsPsgCnt: number | null;
    hrlyPrcsRate: number;
    cgnClearTime: string;
    cgnClearRate: number;
    /** 현재 운영 수량 유지 시 혼잡해소 예상 시각 HHmm. 산정 불가 / 해소 불가면 '' */
    oprCgnClearTime: string;
    /** 현재 운영 수량 유지 시 해소 분. 이미 해소면 0, 산정 불가 / 해소 불가면 null */
    oprCgnClearMin: number | null;
    /** 혼잡 판정값 — 직전 10분 처리 여객 평균 대기시간 (초, 소수 원값) */
    cgnWtngSec: number | null;
    cgnStatus: CongestionStatus | null;
    recommend: FcltRecommendDto;
    unitList: FcltUnitDto[];
}

export type FcltQueueScenarioMode = 'COUNT' | 'TIME';

export type QueueMetricStatus = 'CALCULATED' | 'ESTIMATED' | 'UNAVAILABLE' | 'UNREACHABLE';

export type QueueCalcMethod =
    | 'DIRECT'
    | 'EXTERNAL_INPUT'
    | 'SERVICE_TIME'
    | 'LITTLE_LAW'
    | 'SERVICE_CAPACITY'
    | 'FLOW_BALANCE'
    | 'OBSERVED_FLOW'
    | 'QUEUE_BALANCE'
    | 'ERLANG_C'
    | 'NEXT_ARRIVAL_WAIT'
    | 'PRCS_WAIT_AVG'
    | 'WAIT_AVG_FORECAST'
    | 'CGN_GRADE';

export type QueueDataSrc = 'CAST' | 'XOVIS';

export interface QueueMetricDto {
    status: QueueMetricStatus;
    method: QueueCalcMethod;
    reason: string;
}

export interface FcltQueueScenarioReq {
    smltId: string;
    ymd: string;
    hhmm: string;
    tmnlId: TmnlId;
    fcltType: Extract<FcltType, 'CHKN' | 'DEP'>;
    unitCd: string;
    mode: FcltQueueScenarioMode;
    oprFcltCnt?: number;
    targetMinutes?: number;
}

export interface FcltQueueClearDto {
    fcltCnt: number | null;
    cgnClearMin: number | null;
    cgnClearDt: string;
    clearMetric: QueueMetricDto;
    /** fcstDt 의 직전 10분 처리 여객 예측 평균 대기시간 (초) */
    fcstWtngSec: number | null;
    fcstDt: string;
    fcstWtngMetric: QueueMetricDto;
    /** 신규 여객 진단 — 혼잡 판정 / 해소 목표에 쓰지 않는다 */
    nextWtngSec: number | null;
    nextWtngMetric: QueueMetricDto;
    wtngProb: number | null;
    loadRatio: number | null;
    thryWtngSec: number | null;
    thryWtngPsgCnt: number | null;
    erlangMetric: QueueMetricDto;
}

/** 혼잡해소 팝업 시간축 차트의 한 시각 */
export interface FcltQueueFcstDto {
    fcstDt: string;
    /** 그 시각 직전 10분 처리 여객 예측 평균 대기시간(초). 처리 여객이 없으면 null */
    fcstWtngSec: number | null;
    wtngPsgCnt: number;
}

/** 혼잡해소 팝업 시간축 차트의 10분 유입 — [secEndDt−10분, secEndDt) */
export interface FcltQueueArvlDto {
    secEndDt: string;
    arvlPsgCnt: number;
}

/** 혼잡해소 팝업 차트의 운영 수량 하나 */
export interface FcltQueueCntClearDto {
    fcltCnt: number;
    cgnClearMin: number | null;
    cgnClearDt: string;
    clearMetric: QueueMetricDto;
    /** 추천 수량과 같은 판정 — 목표 시간 안에 해소되고 판정 구간 끝까지 유지 · 구간 끝 대기인원이 기준시각 이하 */
    goalMetYn: YnFlag;
    /** 기준시각부터 판정 구간 끝까지 10분 간격 예측 */
    fcstList: FcltQueueFcstDto[];
}

export interface FcltQueueRecommendDto {
    targetMin: number;
    reqCnt: number | null;
    extraCnt: number | null;
    reduceCnt: number | null;
    flowBasedReqCnt: number | null;
    stableMinCnt: number | null;
    stableAplyYn: YnFlag | null;
    capaAvlYn: YnFlag | null;
    goalMetYn: YnFlag | null;
    reqMetric: QueueMetricDto;
}

export interface FcltQueueScenarioDto extends JsonResponse {
    tmnlId: TmnlId;
    fcltType: Extract<FcltType, 'CHKN' | 'DEP'>;
    unitCd: string;
    fcltNm: string;
    mode: FcltQueueScenarioMode;
    baseDt: string;
    obsBgnDt: string;
    obsEndDt: string;
    dataSrc: QueueDataSrc;
    wtngPsgCnt: number | null;
    /** 명 단위 계약. 평균 대기시간 목표에는 환산 인원이 없어 null 이다 */
    targetQueueCnt: number | null;
    /** 해소 기준 — 처리 여객 평균 대기시간이 이 값(초) 미만 */
    normalUpperExclusiveSec: number;
    wtngAvgSec: number | null;
    wtngAvgPrcsPsgCnt: number | null;
    wtngAvgMetric: QueueMetricDto;
    cgnStatus: CongestionStatus | null;
    oprFcltCnt: number | null;
    totCnt: number | null;
    totCntRsn: string;
    arvlRate: number | null;
    srvcRate: number | null;
    arvlMetric: QueueMetricDto;
    srvcMetric: QueueMetricDto;
    dfltTargetMin: number;
    minTargetMin: number;
    maxTargetMin: number;
    asmpList: string[];
    current: FcltQueueClearDto;
    scenario: FcltQueueClearDto | null;
    totScenario: FcltQueueClearDto | null;
    recommend: FcltQueueRecommendDto | null;
    /** TIME 전용. 1개 ~ 최대수(모르면 현재 · 추천 중 큰 값) 수량별 해소 예상 */
    cntClearList: FcltQueueCntClearDto[];
    /** TIME 전용. 지속 해소 판정 구간(분) — 60분, 목표가 더 길면 목표 시간 */
    clearJudgeMin: number | null;
    /** TIME 전용. 예측이 10분 CAST 유입을 쓰면 Y, 관측구간 유입률 하나를 이어 쓰면 N */
    arvlProfileYn: YnFlag | null;
    /** TIME 전용. 판정 구간의 10분 예측 입력 유입 */
    arvlList: FcltQueueArvlDto[];
}

/* --------- 실행경과 팝업 --------- */

/** CAST 에 보낸 출발편. tmnlId 는 운항 원천 터미널(P01 · P02 · P03), 시각은 yyyyMMddHHmm */
export interface SmltExcnFltDto {
    tmnlId: string;
    domIntlSeCd: string | null;
    alnCd: string;
    alnNm: string | null;
    fltNm: string;
    schdlDt: string;
    predcDt: string | null;
    seatCnt: number | null;
    psgCnt: number | null;
    trnsPsgCnt: number | null;
    cknctRangeCn: string | null;
}

/** 발행에서 빠진 출발편과 사유 */
export interface SmltExcnExclFltDto {
    tmnlId: string;
    domIntlSeCd: string | null;
    alnCd: string;
    alnNm: string | null;
    fltNm: string;
    schdlDt: string;
    predcDt: string | null;
    seatCnt: number | null;
    brdgPsgCnt: number | null;
    rsvtPsgCnt: number | null;
    seatMsngYn: YnFlag;
    psgMsngYn: YnFlag;
    cknctAlotMsngYn: YnFlag;
    /** 그 항공사의 같은 터미널 그룹 배정이 D-1 ~ D 에 있음 (시간대만 어긋남) */
    alnCknctAlotYn: YnFlag;
}

/** 아일랜드 · 시간대별 배정 카운터 수. alnCd 가 null 이면 아일랜드 합 */
export interface SmltExcnChknHourDto {
    tmnlId: string;
    island: string;
    hour: number;
    alnCd: string | null;
    cknctCnt: number;
}

export interface SmltExcnTmnlDto {
    tmnlId: TmnlId;
    dptgtList: UserSmltDepItemDto[];
}

export interface SmltExcnRptDto extends JsonResponse {
    smltId: string;
    smltType: SmltType;
    excnYmd: string;
    planBgngDt: string | null;
    planEndDt: string | null;
    rsrcIdList: string[];
    /** 운항편 기록 유무 (일일: FS001 응답 기록, 사용자: 항상 Y) */
    fltRcrdYn: YnFlag;
    /** 기록의 기준일자. 실행 일자와 다르면 CAST 가 이전 기준일자 자료로 계산했다 */
    fltRcrdCrtrYmd: string | null;
    fltRcrdDt: string | null;
    /** 일일 결과 등록 시각. fltRcrdDt 가 더 늦으면 다음 계산용으로 CAST 가 다시 받은 자료다 */
    rsltRegDt?: string | null;
    alotRcrdYn: YnFlag;
    exclRcrdYn: YnFlag;
    exclFltCnt: number | null;
    fltList: SmltExcnFltDto[];
    exclFltList: SmltExcnExclFltDto[];
    chknHourList: SmltExcnChknHourDto[];
    tmnlList: SmltExcnTmnlDto[];
}

/* ================= 일일 시뮬레이션 - 맵형태보기 ================= */

export interface MapSmryDto {
    fltCnt: number;
    psgCnt: number;
}

export interface MapNoticeItemDto {
    fcltNm: string;
    fcltCd: string;
    boothCnt: number;
    reqCnt: number | null;
    cgnClearMin: number | null;
    cgnWtngSec: number | null;
}

export interface MapNoticeDto {
    /** 산정 가능한 시설 중 최고 등급. 전부 산정 불가면 null */
    cgnStatus: CongestionStatus | null;
    itemList: MapNoticeItemDto[];
}

export interface MapOperCardDto {
    dptgtNo: string;
    oprRate: number;
    oprBgnTime: string;
    oprEndTime: string;
    oprHr: number;
    useYn: YnFlag;
}

export interface MapMarkerDto {
    markerId: string;
    label: string;
    cdntX: number;
    cdntY: number;
}

export interface MapCgnStatDto {
    wtngPsgCnt: number;
    wtngHr: number;
    prcsPsgCnt: number;
    prcsHr: number;
}

/** 지표 4종의 터미널 비교 기준. 평균은 운영 부스 0 이고 처리 0 인 시설을 빼고, 넣을 시설이 없으면 null */
export interface MapCgnCmprDto {
    unitCnt: number;
    totWtngPsgCnt: number;
    avgPrcsPsgCnt: number | null;
    avgWtngHr: number | null;
    avgPrcsHr: number | null;
}

export interface MapUnitRsltDto {
    unitCd: string;
    /** 평가시각(hhmm) 직전 10분 처리 여객 평균 대기시간 기준. 산정 불가면 null */
    cgnStatus: CongestionStatus | null;
    cgnWtngSec: number | null;
    /** 지표 4종은 슬롯 [hhmm, hhmm+30) 값이다 */
    stat: MapCgnStatDto;
}

export interface MapChknRsltDto extends MapUnitRsltDto {
    prcsRate: number;
    avgQueuePsgCnt: number;
    maxQueuePsgCnt: number;
    oprBoothCnt: number;
    reqCnt: number | null;
    cgnClearMin: number | null;
}

export type MapLandsideSmryDto = Pick<
    TmnlSmryDto,
    'smryWtngPsgCnt' | 'smryAvgWtngSec' | 'smryArvlPsgCnt' | 'smryPrcsPsgCnt'
>;

export interface SmltMapSlotDto {
    hhmm: string;
    notice: MapNoticeDto;
    landsideSmry: MapLandsideSmryDto;
    chknRsltList: MapChknRsltDto[];
    dptgtRsltList: MapUnitRsltDto[];
    chknCmpr: MapCgnCmprDto;
    dptgtCmpr: MapCgnCmprDto;
}

export interface MapSalesDto {
    totAmt: number;
    storeCnt: number;
    amtPerPsg: number;
    psgDiffCnt: number;
    diffRate: number;
    cmprYear: string;
}

export interface CmrcStoreSalesDto {
    storeCd: string;
    storeNm: string;
    /** 0~23시 전체 매출금액(원). 매출이 없는 시간은 0, 실적이 아직 없는 시간은 null */
    hrlyAmtList: Array<number | null>;
}

export interface IslandCmrcSalesDto {
    island: string;
    storeList: CmrcStoreSalesDto[];
}

export interface CmrcSalesDto extends JsonResponse {
    ymd: string;
    tmnlId: TmnlId;
    islandList: IslandCmrcSalesDto[];
}

export interface MapFcltItemDto {
    fcltType: FcltType;
    fcltNm: string;
    prcsRateYn: YnFlag;
}

export interface MapChknInfoDto {
    island: string;
    fcltCd: string;
    fcltList: MapFcltItemDto[];
    sales: MapSalesDto | null;
}

export interface SmltMapDto extends JsonResponse {
    smltId: string;
    tmnlId: TmnlId;
    summary: MapSmryDto;
    operCardList: MapOperCardDto[];
    dptgtMarkerList: MapMarkerDto[];
    chknMarkerList: MapMarkerDto[];
    gateMarkerList: MapMarkerDto[];
    chknInfoList: MapChknInfoDto[];
    slotList: SmltMapSlotDto[];
}

/* ================= 일일 시뮬레이션 - 출국장 ================= */

export interface DepHallGateDto {
    dptgtNo: string;
    dptgtNm: string;
    cdntX: number;
    cdntY: number;
    boothCnt: number;
    oprBgnTime: string;
    oprEndTime: string;
    useYn: YnFlag;
}

export interface DepHallSlotDto {
    hhmm: string;
    notice: MapNoticeDto;
    dptgtRsltList: MapUnitRsltDto[];
    chknRsltList: MapUnitRsltDto[];
    dptgtCmpr: MapCgnCmprDto;
}

export interface DepHallDto extends JsonResponse {
    smltId: string;
    tmnlId: TmnlId;
    gateList: DepHallGateDto[];
    dptgtMarkerList: MapMarkerDto[];
    chknMarkerList: MapMarkerDto[];
    gateMarkerList: MapMarkerDto[];
    slotList: DepHallSlotDto[];
}

/* ================= 일일 시뮬레이션 - 체크인카운터 ================= */

export interface ChknCounterIslandDto {
    island: string;
    fcltNm: string;
    totCnt: number;
    counterCnt: number;
    kioskCnt: number;
    bagDropCnt: number;
    alnCdList: string[];
    oprTimeList: OprTimeDto[];
    useYn: YnFlag;
}

export interface ChknCounterRsrcDto {
    hour: number;
    counterCnt: number;
    kioskCnt: number;
    bagDropCnt: number;
    wtngPsgCnt: number;
    prcsPsgCnt: number;
    utilRate: number;
}

export interface ChknCounterSlotDto {
    hhmm: string;
    notice: MapNoticeDto;
    chknRsltList: MapChknRsltDto[];
    /** Xovis Queue 대기인원 터미널 합. 슬롯 안 마지막 스냅샷이며 없으면 null (T2 는 항상 null) */
    xovisWtngPsgCnt: number | null;
}

export interface ChknCounterDto extends JsonResponse {
    smltId: string;
    tmnlId: TmnlId;
    totCnt: number;
    oprIslandCnt: number;
    peakCounterCnt: number;
    totKioskCnt: number;
    totBagDropCnt: number;
    waitMaxCnt: number;
    maxWaitMin: number;
    islandList: ChknCounterIslandDto[];
    rsrcList: ChknCounterRsrcDto[];
    slotList: ChknCounterSlotDto[];
    kpi: SmltKpiDto;
}

/* ================= 사용자 시뮬레이션 ================= */

export interface UserSmltInfoDto extends JsonResponse {
    ymd: string;
    saveDt: string;
    smltFlfmtSttsCd: SmltExecStatus | '';
}

export interface OprTimeDto {
    operBgngHour: number;
    operEndHour: number;
}

/* --------- 운항편/여객수 탭 --------- */

export interface FltPsgChartItemDto {
    time: string;
    cnt: number;
}

export interface FltPsgChartDto {
    totCnt: number;
    maxCnt: number;
    itemList: FltPsgChartItemDto[];
}

export interface FltPsgHourDto {
    bgnTime: string;
    endTime: string;
    psgCnt: number;
    ajmtRt: number;
}

export interface UserSmltFltPsgDto extends JsonResponse {
    tmnlId: TmnlId;
    fltCnt: number;
    psgCnt: number;
    peakTime: string;
    ajmtRt: number;
    fltChart: FltPsgChartDto;
    psgChart: FltPsgChartDto;
    hourList: FltPsgHourDto[];
}

export interface UserSmltFltPsgHourReq {
    bgnTime: string;
    ajmtRt: number;
}

export interface UserSmltFltPsgSaveReq {
    ymd: string;
    tmnlId: TmnlId;
    ajmtRt: number;
    hourList: UserSmltFltPsgHourReq[];
}

/* --------- 조회 결과 공용 (체크인 카운터 / 출국장) --------- */

export interface WaitPsgDto {
    hour: number;
    waitPsgCnt: number;
}

export interface SmltKpiDto {
    avgWaitMin: number;
    p95WaitMin: number;
    maxQueuePsgCnt: number;
    utilRate: number;
}

/* --------- 체크인 카운터 탭 (셀프체크인/백드롭 흡수) --------- */

export interface ChknBoothAltmntDto {
    alnCd: string;
    operBgngHour: number;
    operEndHour: number;
}

export interface ChknBoothDto {
    boothNo: number;
    altmntList: ChknBoothAltmntDto[];
}

export interface ChknIslandDto {
    island: string;
    boothCnt: number;
    kioskCnt: number;
    bagDropCnt: number;
    boothList: ChknBoothDto[];
}

export interface UserSmltChknDto extends JsonResponse {
    tmnlId: TmnlId;
    totCnt: number;
    peakCounterCnt: number;
    totKioskCnt: number;
    totBagDropCnt: number;
    waitMaxCnt: number;
    islandCdList: string[];
    alnCdList: string[];
    islandList: ChknIslandDto[];
    waitList: WaitPsgDto[];
    kpi: SmltKpiDto;
}

export interface UserSmltChknSaveReq {
    ymd: string;
    tmnlId: TmnlId;
    islandList: Array<Pick<ChknIslandDto, 'island' | 'boothList' | 'kioskCnt' | 'bagDropCnt'>>;
}

/* --------- 출국장 탭 (보안 검색대 흡수) --------- */

export interface UserSmltDepItemDto {
    dptgtNo: string;
    dptgtNm: string;
    oprYn: YnFlag;
    scshCntom: number;
    gnrlSrchCntom: number;
    smartPassSrchCntom: number;
    oprTimeList: OprTimeDto[];
}

export interface UserSmltDepDto extends JsonResponse {
    tmnlId: TmnlId;
    peakScshCntom: number;
    waitMaxCnt: number;
    dptgtList: UserSmltDepItemDto[];
    waitList: WaitPsgDto[];
    kpi: SmltKpiDto;
}

export interface UserSmltDepSaveReq {
    ymd: string;
    tmnlId: TmnlId;
    dptgtList: Array<Pick<UserSmltDepItemDto, 'dptgtNo' | 'oprYn' | 'oprTimeList' | 'gnrlSrchCntom' | 'smartPassSrchCntom' | 'scshCntom'>>;
}

/* --------- 지도 보기 / 시뮬레이션 실행 --------- */

export interface UserSmltFcltMapDto extends JsonResponse {
    tmnlId: TmnlId;
    fcltType: FcltType;
    island: string;
    markerList: MapMarkerDto[];
}

export interface UserSmltQuery {
    ymd: string;
    smltId?: string;
}

export interface UserSmltExecReq {
    ymd: string;
    tmnlIdList: TmnlId[];
    fltPsgList: UserSmltFltPsgSaveReq[];
    chknList: UserSmltChknSaveReq[];
    depList: UserSmltDepSaveReq[];
}

export interface UserSmltExecDto extends JsonResponse {
    smltId: string;
    smltReqId: string;
    smltFlfmtSttsCd: SmltExecStatus;
    smltFlfmtBgngDt: string;
}

/* ================= 시뮬레이션 모니터링 ================= */

export type SmltExecStatus = 'WAITING' | 'DONE' | 'RUNNING' | 'FAILED' | 'CANCELLED';

export interface SmltExecSmryDto extends JsonResponse {
    totCnt: number;
    doneCnt: number;
    runningCnt: number;
    avgExecMin: number;
    avgExecSec: number;
}

export interface SmltCastExecDto {
    rowNum: number;
    smltId: string;
    smltType: SmltType;
    rgtrId: string;
    deptNm: string;
    userNm: string;
    smltFlfmtBgngDt: string;
    smltFlfmtEndDt: string;
    execMin: number;
    smltFlfmtSttsCd: SmltExecStatus;
}

export interface SmltExecListDto extends JsonResponse {
    stdList: SmltCastExecDto[];
    userList: SmltCastExecDto[];
}

export interface SmltExecDetailDto extends JsonResponse {
    smltId: string;
    smltType: SmltType;
    ymd: string;
    tmnlId: TmnlId;
    deptNm: string;
    userNm: string;
    smltFlfmtBgngDt: string;
    smltFlfmtEndDt: string;
    execMin: number;
    smltFlfmtSttsCd: SmltExecStatus;
}

/* ================= 시설물 매핑 ================= */

export interface FcltMapItemDto {
    psgFcltCd: string;
    upPsgFcltCd: string;
    upPsgFcltNm: string;
    psgFcltNm: string;
    psgFcltExpln: string;
    smltFcltNm: string;
    tmnlId: TmnlId;
    fcltType: FcltType;
    island: string;
    sortSeq: number;
    useYn: YnFlag;
    lastMdfrId: string;
    lastMdfcnDt: string;
}

export interface FcltMapListDto extends JsonResponse {
    tmnlId: TmnlId;
    itemList: FcltMapItemDto[];
    markerList: MapMarkerDto[];
}

export interface FcltMapSaveItemDto {
    psgFcltCd: string;
    smltFcltNm: string;
}

/* ================= Cast 설정 ================= */

export interface CastConfigGroupListDto extends JsonResponse {
    tmnlId: TmnlId;
    groupList: CastConfigGroupDto[];
}

export interface CastConfigGroupDto {
    groupId: string;
    groupNm: string;
    groupNmEn: string;
    groupDesc: string;
    datasetList: CastConfigDatasetSummaryDto[];
}

export interface CastConfigDatasetSummaryDto {
    sheetNm: string;
    rowCnt: number;
}

export type CastConfigColumnType = 'TEXT' | 'NUMBER' | 'SELECT' | 'TIME' | 'READONLY';

export type CastConfigValidationKind = 'SUM' | 'CUMULATIVE';

export interface CastConfigCategoryDto {
    fixAtrbGroupId: string;
    atrbGroupNm: string;
    baseYn: YnFlag;
    prePrcsYn: YnFlag;
    cfmtnYn: YnFlag;
    groupPrcsSttsCd: string;
    frstRegDt: string;
    lastMdfcnDt: string;
}

export interface CastConfigCategoryListDto extends JsonResponse {
    totalCnt: number;
    categoryList: CastConfigCategoryDto[];
}

export interface CastConfigCategoryCloneDto {
    srcFixAtrbGroupId: string;
    atrbGroupNm: string;
}

export interface CastConfigCategoryCloneResultDto extends JsonResponse {
    fixAtrbGroupId: string;
}

export interface CastConfigOptionDto {
    code: string;
    label: string;
    shapeColumnList: string[];
}

export interface CastConfigColumnDto {
    column: string;
    label: string;
    type: CastConfigColumnType;
    optionList: CastConfigOptionDto[];
    mergeYn: YnFlag;
}

export interface CastConfigValidationDto {
    kind: CastConfigValidationKind;
    column: string;
    groupColumn: string;
    target: number;
}

export interface CastConfigDatasetDto extends JsonResponse {
    sheetNm: string;
    dimension: string;
    columnList: CastConfigColumnDto[];
    rowList: CastConfigGridRowDto[];
    shapeColumn: string;
    validation: CastConfigValidationDto | null;
}

export interface CastConfigGridRowDto {
    rowNo: number;
    atrbCd: string;
    cellList: CastConfigGridCellDto[];
}

export interface CastConfigGridCellDto {
    column: string;
    value: string;
    formula: string;
    editableYn: YnFlag;
}

export interface CastConfigSetSaveItemDto {
    tmnlId: TmnlId;
    groupId: string;
    sheetNm: string;
    rowNo: number;
    column: string;
    value: string;
}

export interface CastConfigSetDatasetDto {
    tmnlId: TmnlId | '';
    groupId: string;
    groupNm: string;
    dataset: CastConfigDatasetDto;
}

export interface CastConfigSetDto extends JsonResponse {
    fixAtrbGroupId: string;
    datasetList: CastConfigSetDatasetDto[];
}

export interface CastConfigAplySetDetailDto {
    aplySn: number;
    tmnlId: string;
    sheetNm: string;
    aplyRowCnt: number;
}

export interface CastConfigAplySetHstryDto {
    aplySetSn: number;
    srcFixAtrbGroupId: string;
    tgtFixAtrbGroupId: string;
    aplyRowCnt: number;
    cnclYn: YnFlag;
    revertableYn: YnFlag;
    frstRegDt: string;
    frstRgtrId: string;
    detailList: CastConfigAplySetDetailDto[];
}

export interface CastConfigAplySetHstryListDto extends JsonResponse {
    totalCnt: number;
    hstryList: CastConfigAplySetHstryDto[];
}

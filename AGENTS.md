# AGENTS.md — PM 예측관리 프로젝트 가이드

인천국제공항 통합정보시스템 **PM(예측관리)** 화면. 여객 혼잡도를 시뮬레이션하고 그 결과를 보여준다.

- `react/` — 화면 (Vite + React 19 + TypeScript). **이 레포에서 실제로 빌드하는 대상**
- `java/` — 백엔드 **참조 사본**. 빌드 파일(pom/gradle)이 없고 디렉터리(`java/cast/…`)가
  패키지(`aoms.pm.cast…`)와 맞지 않는다. **여기서 컴파일할 수 없다** — 읽기·대조용
- `svgFromDesigner/` — 디자이너 원본 SVG

## Git 커밋 메시지

- 앞으로 이 프로젝트의 커밋 메시지는 제목과 본문 모두 한글로 작성한다.
- 코드 식별자·파일명·제품명과 `feat`·`fix` 같은 커밋 유형 접두어는 원문을 유지할 수 있다.
- 제목에는 변경 내용을 간결하게 쓰고, 본문이 필요하면 변경 이유와 주요 영향을 한글로 설명한다.
- 예: `fix: 체크인카운터 최대 대기시간 표시 수정`

## Git 커밋·푸시 승인 범위

- 사용자가 이 프로젝트의 커밋·푸시를 요청하면, 요청 범위의 변경사항을
  `https://github.com/nsc5432/publishing.git`의 `main` 브랜치에 일반 푸시하는 것을 승인한 것으로 본다.
- 푸시 전에 `origin`이 위 URL인지 확인하고, 같으면 목적지 승인을 다시 묻지 않는다.
- 이 승인은 강제 푸시·브랜치 삭제·다른 원격으로의 전송을 포함하지 않으며, 앱의 승인 정책을 대체하지 않는다.

---

## 1. 화면과 라우트

| 화면 | 라우트 | 폴더 |
|---|---|---|
| 요약보기(대시보드) | `/rui/pm`, `/rui/pm/daily-smlt/dashboard` | `modules/pm/pages/castSmry/dashboard` |
| 맵형태보기 | `/rui/pm/daily-smlt/terminalMap` | `modules/pm/pages/castSmry/terminalMap` |
| 체크인카운터 | `/rui/pm/daily-smlt/checkinCounter` | `modules/pm/pages/castSmry/checkinCounter` |
| 출국장 | `/rui/pm/daily-smlt/departureHall` | `modules/pm/pages/castSmry/departureHall` |
| 사용자 시뮬레이션 결과 (요약 · 맵 · 체크인 · 출국장) | `/rui/pm/user-smlt/{dashboard,terminalMap,checkinCounter,departureHall}?smltId=` | 위 4개 폴더 재사용 |
| 사용자 시뮬레이션 조건설정 | `/rui/pm/user-smlt/config` | `modules/pm/pages/userSmlt` |
| 시뮬레이션 모니터링 | `/rui/pm/smlt-monitoring` | `modules/pm/pages/monitoring` |
| 시설물 매핑 | `/rui/pm/fclt-map` | `modules/pm/pages/facilityMap` |
| Cast 설정 | `/rui/pm/cast-config` | `modules/pm/pages/castConfig` |

앱 base 는 `/rui/`. 라우팅·프리로드는 `src/App.tsx`.
일일 · 사용자 결과는 같은 화면을 경로 접두어(`daily-smlt` / `user-smlt`)로 가른다 (`modules/pm/hooks/useSmltScope`).
일일 화면끼리는 LNB 가 `ymd` 만 이어 가고, 사용자 결과 4화면은 헤더의 보기 탭(`SmltViewTabs`)이 `smltId` 를 들고 오간다.
LNB 는 `smltId` 를 넘기지 않는다.
화면 접근은 롤로 갈린다 — §12.

---

## 2. 도메인 약어 사전

DTO·필드·폴더 이름에 그대로 쓰인다. **이 약어들은 표준이라 바꾸지 않는다.**

| 약어 | 뜻 | 약어 | 뜻 |
|---|---|---|---|
| `psg` | 여객 | `cgn` | 혼잡 |
| `flt` | 운항(편) | `wtng` | 대기 |
| `fclt` | 시설 | `prcs` | 처리 |
| `smlt` | 시뮬레이션 | `opr` | 운영 |
| `chkn` | 체크인카운터 | `bgn` | 시작 |
| `slfchkn` | 셀프체크인/백드롭 | `dow` | 요일 |
| `dep` | 출국장 | `aln` | 항공사(정렬) |
| `sc` | 보안검색대 | `cdnt` | 좌표 |
| `cmrc` | 상업시설 | `hrly` | 시간당 |
| `tmnl` | 터미널 | `fcst` | 예측 |
| `dsbd` | 대시보드(요약보기) | `brdg` | 탑승 |
| `mntr` | 모니터링 | `spcl` | 특이(사항) |
| `smry` | 요약 | `adj` | 조정 |
| `rslt` | 결과 | `cmpr` | 비교 |
| `stng` | 설정 | `excn` | 실행 |
| `arvl` | 유입(도착) | | |
| `Yn` | Y/N 플래그 | `Sn` | 일련번호 |
| `Cd` | 코드 | `Nm` | 명칭 |
| `Dt` | 일시 | `Ymd` | 일자(yyyyMMdd) |

시각 표기: `ymd` = `yyyyMMdd`, `hhmm` = `HHmm`, `*Dt` = `yyyyMMddHHmmss`.

---

## 3. ⚠ 절대 바꾸면 안 되는 것

리네임·리팩토링할 때 아래는 **값·이름 모두 그대로 둔다.**

1. **API DTO 필드명** — `src/types/api.types.ts` 에 정의된 모든 인터페이스 필드
   (`psgCnt`, `smltId`, `wtngPsgCnt`, `fcltTmnlId`, `oprBgnTime`, `planSn` …)
   - 예외 1건: `FcltRecommendDto.addCnt` → `reqCnt` (2026-08-28 결정). 값이 "추가 수량" 이
     아니라 "총 소요 수량" 이라 이름이 반대 의미였고, 같은 카드의 `totCnt`(보유 대수) 와
     헷갈리지 않는 이름을 골랐다. **`reqCnt` 는 이제 다시 고정이다.**
     2026-10-17 에 타입만 `number` → `number | null`(Java `int` → `Integer`)로 바꿨다. 카드가 혼잡해소 팝업과
     같은 계산(§14)을 쓰면서 산정 불가를 `null` 로 내려 화면이 `-` 로 그린다. 이름은 그대로다.
   - `CastConfigPreProcessDiffDto` · `CastConfigPreProcessRowDto` 는 2026-09-04 에 삭제됐다.
     전처리 비교·반영 화면이 운영 반영으로 흡수되면서 조회 API 자체가 없어졌다.
   - `CastConfigAplySetDetailDto.groupId` 와 그 원천 컬럼 `TH_PM_SMLT_ATRB_APLY_HSTRY.GROUP_ID`
     는 2026-09-09 에 삭제됐다. 세트 이력 상세를 화면이 그리지 않아 읽는 곳이 없었다.
   - `MapChknRsltDto` 에 `avgQueuePsgCnt` · `maxQueuePsgCnt` · `oprBoothCnt` · `reqCnt` ·
     `cgnClearMin`, `MapNoticeItemDto` 에 `reqCnt` · `cgnClearMin` 이 2026-09-04 에 늘었다
     (체크인 공용 Queue — §13). **새 이름도 이제 고정이다.**
   - 2026-10-11 사용자 현재상태 요청은 `ymd + tmnlId`로 변경하고 편집용 `smltId`를 제거했다.
     실행 요청에 `fltPsgList`·`chknList`·`depList`를 추가하고 `smltFlfmtSn`은 제거했다.
     실행·공개 조건·결과의 `smltId`는 유지한다. 새 계약도 고정이며 상세는 §11과 API 문서를 따른다.
   - 2026-10-24 혼잡등급 대기시간 전환(§13·§14)으로 `cgnStatus` 를 `CongestionStatus | null` 로 넓혔다
     (`TmnlSmryDto` · `FcltUnitDto` · `DsbdFcltCardDto` · `MapUnitRsltDto` · `MapNoticeDto` · `FcltQueueScenarioDto`).
     null 은 산정 불가다. 새 필드 `cgnWtngSec`(카드 · 맵 결과 · 알림 항목), `FcltQueueScenarioDto` 의
     `normalUpperExclusiveSec` · `wtngAvgSec` · `wtngAvgPrcsPsgCnt` · `wtngAvgMetric`, `FcltQueueClearDto` 의
     `fcstWtngSec` · `fcstDt` · `fcstWtngMetric` 을 더했다. `targetQueueCnt` 는 명 단위 계약 그대로 두고 `null` 로 내린다.
     `PsgPrcsGradeRawDto.minVl` · `maxVl` 은 `BigDecimal` → `int`(분). **새 이름도 이제 고정이다.**
   - 2026-10-28 `TmnlSmryDto.cgnWtngSec` 를 더했다. 대표 등급을 정한 시설(같은 등급이면 대기시간이 긴 시설)의
     판정값이며 요약정보 '평균 대기시간'이 이 값을 읽는다. `intrvlAvgWtngSec` 는 남아 있지만 화면이 읽지 않는다.
   - 2026-11-01 요약정보를 Prime Time 대상(랜드사이드 / 아일랜드 / 출국장)으로 바꿨다. 요청에 `category` 를,
     `TmnlSmryDto` 에 `smryWtngPsgCnt` · `smryAvgWtngSec` · `smryArvlPsgCnt` · `smryPrcsPsgCnt` 를 더했다.
     이전 요약정보 필드 `TmnlSmryDto.cgnWtngSec` · `intrvlMaxWtngPsgCnt` · `intrvlAvgWtngSec` · `intrvlPrcsPsgCnt` 와
     그 원천 `CastDsbdMapper.retrieveRsltByIntrvl` · `DsbdIntrvlRawDto` 는 같은 날 삭제했다 (`docs/dashboard-summary.md`).
     카드 · 맵 · 알림의 `cgnWtngSec` 는 그대로다. **새 이름도 이제 고정이다.**
   - 2026-11-01 맵형태보기 팝업 비교 기준으로 `SmltMapSlotDto.chknCmpr` · `dptgtCmpr`(`MapCgnCmprDto`: `unitCnt` ·
     `totWtngPsgCnt` · `avgPrcsPsgCnt` · `avgWtngHr` · `avgPrcsHr`)를 더했다. `FcltWtngDay.cmprOf` 가 슬롯 `[hhmm, hhmm+30)` 에서
     대기인원은 전 시설 합, 나머지는 운영 부스 0 이고 처리 0 인 시설을 뺀 평균(시간은 처리인원 가중)으로 낸다.
     같은 날 출국장 팝업 지표 4종의 원천을 `retrieveMapRsltDayList`(30분 MAX · 단순 AVG)에서 `FcltWtngDay`(DEP = LGT) `slotOf` 로
     바꿨다 — 아일랜드와 같은 정의다. 맵 혼잡 알림의 출국장 대기인원은 여전히 `retrieveMapRsltDayList` 를 읽는다. **새 이름도 이제 고정이다.**
   - 2026-11-01 체크인카운터 결과 지표에 `ChknCounterDto.maxWaitMin`(당일 처리 여객 최대 대기, 분)을 더했다. 원천은 터미널 공용 Queue
     `ChknQueueSeries.waitDistribution` 의 최대 칸이다. 같은 날 화면 지표에서 처리용량 사용률을 빼고, 최대 Queue 는 `kpi.maxQueuePsgCnt`(터미널 합)
     대신 슬롯 `MapChknRsltDto.maxQueuePsgCnt` 의 아일랜드 단위 최댓값과 그 아일랜드 · 슬롯 시각을 그린다. **새 이름도 이제 고정이다.**
     2026-11-11 최대 Queue 는 슬롯 안 최댓값(`maxQueuePsgCnt`) 대신 아일랜드 칩과 같은 슬롯 끝 Queue(`stat.wtngPsgCnt`)의 하루 최댓값으로 바꿨다.
     칩을 눌러 같은 숫자를 확인할 수 있는 대신 30분 슬롯 안의 1분 피크는 보지 않는다.
     같은 날 최대 대기도 `maxWaitMin`(여객 1명 최대) 대신 아일랜드 칩과 같은 슬롯 평균 대기(`stat.wtngHr`, 미운영 칸 제외)의
     하루 최댓값과 그 아일랜드 · 슬롯 시각으로 바꿨다. `maxWaitMin` 은 응답에 남지만 화면이 읽지 않는다.
   - 2026-11-15 혼잡해소 팝업 막대 차트용으로 `FcltQueueScenarioDto.cntClearList`(`FcltQueueCntClearDto`: `fcltCnt` · `cgnClearMin` ·
     `cgnClearDt` · `clearMetric` · `goalMetYn`)를 더했다. TIME 모드에서만 1개 ~ 최대수(모르면 현재 · 추천 중 큰 값, 최대 60개)를 채운다.
     `goalMetYn` 은 추천과 같은 판정(`FcltQueueClearance.goalMetOf` = `WaitAvgForecast.verify`)이다. **새 이름도 이제 고정이다.**
     같은 날 시간축 차트용으로 `FcltQueueCntClearDto.fcstList`(`FcltQueueFcstDto`: `fcstDt` · `fcstWtngSec` · `wtngPsgCnt`)와
     `FcltQueueScenarioDto.clearJudgeMin` · `arvlProfileYn` · `arvlList`(`FcltQueueArvlDto`: `secEndDt` · `arvlPsgCnt`)를 더했다(TIME 전용).
     `FcltQueueRecommendDto.stableMinCnt` 는 참고값으로만 남고 `stableAplyYn` 은 '지속 해소 조건으로 수량이 늘었으면 Y' 로 뜻이 바뀌었다. **새 이름도 이제 고정이다.**
   - 2026-11-01 체크인카운터 Queue 차트 비교선으로 `ChknCounterSlotDto.xovisWtngPsgCnt`(`Integer`, 없으면 null)를 더했다. 원천은
     `CastChknMapper.retrievePsgWtngSumBySlotList` — `TN_PM_PSG_WTNG_INFO` `Queue` 행의 슬롯 `[hhmm, hhmm+30)` 안 마지막 스냅샷 터미널 합이다.
     Xovis 는 A · G · I 를 재지 않으므로 Cast(CC 전 아일랜드) 선과 범위가 다르다. `-SBD` 줄은 2026-11-02 부터 뺀다. **새 이름도 이제 고정이다.**
   - 2026-11-02 운항 수정 비율을 시간대별로 넓혔다. `FltPsgHourDto.ajmtRt`(그 시간대에 적용되는 비율),
     저장 요청 `UserSmltFltPsgSaveReq.hourList`(`UserSmltFltPsgHourReq`: `bgnTime` · `ajmtRt`)를 더했다.
     원천은 `TN_PM_SMLT_USER_FLT_PSG_TMZN_AJMT` 이고 시간대 값이 `ajmtRt` 를 덮어쓴다. **새 이름도 이제 고정이다.**
   - 2026-11-02 요약보기 피크시간을 매시 정각 결과 스냅샷(결과 시각 = 10분 구간 끝) 기준으로 바꾸고 `PeakDto.maxWtngHr` → `avgWtngHr`,
     `hrlyPrcsPsgCnt` → `prcsPsgCnt` 로 고쳤다. 값이 최대 · 시간당이 아니라 피크 시각 10분 구간의 처리인원 가중평균 대기시간(분)과 처리인원이다.
     `DsbdFcltCardDto.hrlyPrcsPsgCnt` 는 이름 그대로다(2026-11-08 부터 값은 `[hhmm, hhmm+60)` 처리인원 합, §14). 피크는 정각 스냅샷 중 CC + LGT
     대기인원 합이 가장 큰 시각(`HH00`)이고, PSG · FLT 시간대별 차트도 같은 조회(`CastDsbdMapper.retrieveRsltHourSnapshotList`)를 읽는다.
     같은 날 Xovis `Queue` 조회 전부에서 `-SBD` 줄을 뺐고, 요약보기 CHKN 차트의 Cast 선에서도 SBD 기기 대기를 뺐다(§13). **새 이름도 이제 고정이다.**
   - 2026-11-04 요약보기 시간대별 차트의 운항편 막대용으로 `DsbdRsltDto.fltCnt`(시간당 운항편수)를 더했다. 카테고리와 무관하게 채우며,
     FLT 카테고리의 `psgCnt` 와 같은 값이다. Prime Time 운항편 피크(`toPrimeTime`)도 이 값을 읽는다. **새 이름도 이제 고정이다.**
   - 2026-11-05 요약정보를 6칸으로 늘리며 `TmnlSmryDto.smryIntvArvlPsgCnt` · `smryIntvPrcsPsgCnt`(조회 시각 10분 결과 `[hhmm−10, hhmm)` 행의
     유입 · 처리)를 더했다. 원천은 `FcltWtngDay.intrvlOf` 가 대기인원 · 평균 대기시간과 같이 읽는 행이다. `MapLandsideSmryDto` 에는 없다. **새 이름도 이제 고정이다.**
   - 2026-11-08 시설 카드 지표 줄 개편(§14)으로 `DsbdFcltCardDto.hrlyArvlPsgCnt`(`Integer`, `[hhmm, hhmm+60)` 유입 합, 없으면 null)와
     `oprCgnClearTime`(현재 운영 수량 유지 시 해소 HHmm, 없으면 '') · `oprCgnClearMin`(`Integer`, 이미 해소면 0, 산정 · 해소 불가면 null)을 더했다.
     유입 원천은 `FcltWtngDay.arvlPsgCntOf`. **새 이름도 이제 고정이다.**
   - 2026-11-10 시설 카드 지표 줄을 현재 / 추천 적용 두 칸으로 나누며 `DsbdFcltCardDto.reqHrlyPrcsPsgCnt`(`Integer`, 추천 수량을
     평가시각부터 적용했을 때 `[hhmm, hhmm+60)` 예측 처리인원, 출국장은 보안검색대, 산정 불가면 null)를 더했다. 원천은
     `FcltQueueClearance.prcsPsgCntOf` → `WaitAvgForecast.forecastPrcsPsgCnt`(해소 예측과 같은 1분 유체 FIFO)다. **새 이름도 이제 고정이다.**
   - 2026-11-11 체크인 대기인원 표시를 CAST 원값으로 바꿨다 (이름은 그대로). 체크인 `DsbdFcltCardDto.wtngPsgCnt` 와 CHKN 카테고리
     `TmnlSmryDto.smryWtngPsgCnt` 는 평가시각 결과(`SMLT_ACTL_DT = hhmm`)의 CC 부스 `WTNG_PSG_CNT` 아일랜드 합이다(`CastSmryServiceImpl.retrieveChknRsltWtngMap`).
     랜드사이드 대기인원과 같은 원천이라 체크인 + 출국장 = 랜드사이드다. 등급 · 대기시간 · 추천 · 해소와 맵 · 체크인 상세의 대기인원은 공용 Queue(§13) 그대로다.
   - 2026-11-22 사용자 시뮬레이션 체크인을 부스 × 시간 × 항공사 배정으로 바꿨다. `ChknBoothDto` 를 `{ boothNo, altmntList }` 로,
     새 `ChknBoothAltmntDto`(`alnCd` · `operBgngHour` · `operEndHour`)를 더하고 `ChknBoothDto.alnCd` · `cstmAltmntYn`, `ChknIslandDto.oprTimeList` 를 지웠다.
     저장 요청 `UserSmltChknSaveReq.islandList` 와 실행 요청 `chknList` 도 같이 바뀐다. 같은 부스의 구간은 겹치지 않고 서버가 붙은 같은 항공사 구간을 합친다.
     `OprTimeDto` 는 출국장이 계속 쓴다([계획](docs/plans/2026-11-22-user-smlt-chkn-booth-altmnt.md)). **새 이름도 이제 고정이다.**
   - 2026-11-29 사용자 시뮬레이션 실행 요청에 실행 대상 터미널 `UserSmltExecReq.tmnlIdList`(`TmnlId[]`, Java `List<TerminalKind>`)를 더했다.
     꺼진 터미널은 CAST 에 전달하지 않는다(§11.1, [점검](docs/plans/2026-11-27-user-smlt-terminal-scope-review.md)). **새 이름도 이제 고정이다.**
   - `UserSmltDepItemDto.planList` 와 `ScPlanDto`, 그 원천 `TN_PM_SMLT_SCSH_OPER_PLAN` 은 2026-10-12 에
     삭제됐다. CAST SC 리소스에 시각이 없어 시간별 계획이 도달하지 않았다. 보안검색대는 출국장별
     `scshCntom` 하나가 최종 수량이다 (`docs/plans/2026-10-11-user-smlt-cast-insert-review.md` §3-2).
2. **enum 문자열 값**
   `'T1'|'T2'` · `'Y'|'N'` · `'FREE'|'NORMAL'|'BUSY'|'VERY_BUSY'` ·
   `'CHKN'|'SLFCHKN'|'DEP'|'SC'|'CMRC'` · `'PSG'|'FLT'` · `'DAILY'|'USER'` ·
   `'RATIO'` · `'DONE'|'RUNNING'` · `'WEEKDAY'|'PRE_WEEKEND'|'WEEKEND'|'HOLIDAY'`
3. **모든 `className` 문자열** — CSS 와 1:1로 묶여 있다
4. **CSS 커스텀 프로퍼티** — `--i1`~`--i6`, `--gut`, `--col`, `--rgt`, `--x`, `--y`,
   `--stage-ar`, `--oper-cols`, `--pm-header-h`, `--line-wait`, `--val`, `--slots`
5. **DOM id** — `term-T1`, `term-T2`, `timeRange`, `baseDate`, `popupIslandTitle` …
6. **뷰모델의 CSS 결합 값** — `StatIcon`(`wait-people`…), `NoticeLevel`(`easy|normal|busy|severe`),
   `CongestionLevel`(`normal|busy|crowded`), `BlockColor`(`i1`~`i6`), `IconName`(`data-ic` 속성으로 나간다)
7. **ECharts / Recharts 옵션 키** — `renderItem`, `splitLine`, `markPoint`, `dataKey` …
8. **서버 값과 문자열 비교하는 한글 리터럴**
   - `HeaderSummary.tsx` 의 `SPECIAL_NOTES` (`spclNote` 와 `===` 비교)
   - `TerminalChart.tsx` 의 시리즈명 `'예측'` / `'실적'` (툴팁 필터가 이름으로 거른다)

> 반대로 **자체 뷰모델 필드 · 지역변수 · 헬퍼 함수명은 자유롭게 고쳐도 된다.**
> 판단 기준: `api.types.ts` 에 있으면 DTO(고정), `pages/*/types.ts` 에 있으면 뷰모델(변경 가능).

---

## 4. 폴더 구조

```
react/src/
  api/pm/
    client.ts        axios 인스턴스 + 인터셉터(로딩바 · 에러 정규화)
    endpoints.ts     API_ENDPOINTS (38개)
    result.ts        unwrap() — 본문 error 플래그를 catch 경로로 던진다
    services/*.service.ts   도메인별 서비스 객체 (목업/실통신 분기도 여기서)
    mock/            USE_MOCK 토글 + 화면별 목업 데이터
  components/
    charts/EChart.tsx        ECharts 래퍼
    icons/index.tsx          SVGR 배럴 (<SearchIcon /> 형태, 55개)
    icons/InlineIcon.tsx     인라인 SVG 레지스트리 (<Icon name="search" /> 형태)
    lnb/                     좌측 네비게이션 (배럴 있음)
    ui/                      kebab-case: alert-dialog, dialog, dialog-provider,
                             loading-bar, pill-select, time-range-selector
  config/env.ts      ENV (import.meta.env 래핑)
  hooks/             usePageScope, useUserInfo, useBaseInfo, useErrorAlert, useFetched
  lib/               chart, dialog, echarts, format, loading-bar, time-range
  modules/pm/
    hooks/useTimeline.ts     타임라인 (맵형태보기 · 출국장 공용)
    types/map.types.ts       도면 공용 타입 (마커 · 혼잡 알림 · 터미널)
    pages/castSmry/<요약화면>/
      types.ts       뷰모델 타입 + 라벨 맵
      view.ts        DTO → 뷰모델 매퍼 + EMPTY_* 기본값
      hooks/         화면 전용 조회 훅
      <Page>.tsx     화면 루트
      components/    화면 전용 컴포넌트
      <화면>.css
    pages/<기타화면>/
      types.ts       뷰모델 타입 + 라벨 맵
      view.ts        DTO → 뷰모델 매퍼 + EMPTY_* 기본값
      hooks/         화면 전용 조회 훅
      <Page>.tsx     화면 루트
      components/    화면 전용 컴포넌트
      <화면>.css
  types/api.types.ts  서버 DTO 전체 (여기가 유일한 원본)
```

**페이지 아키텍처**: `types.ts → view.ts → hooks/use*Data.ts → <Page>.tsx → components/*`
DTO→화면 변환은 전부 `view.ts` 에 모은다. 컴포넌트가 직접 `toLocaleString` 을 부르기 시작하면
같은 값이 화면마다 다르게 보인다.

---

## 5. 네이밍 / 스타일 규칙

- 컴포넌트 파일·함수: PascalCase. **단 `components/ui` 만 kebab-case 파일명**
- 훅: `useX.ts` · 서비스: `*.service.ts` · 목업: `*.mock.ts` · 타입: `*.types.ts`
- **named export 기본** (default export 는 페이지 루트와 `api/pm/client.ts` 뿐)
- 배럴(`index.ts`)은 `components/lnb`, `api/pm/mock` 만
- import 경로: **레이어를 넘으면 `@/`, 같은 기능 안이면 상대경로**
- Prettier: 4칸 들여쓰기 · 작은따옴표 · 100칸 · trailing comma · 세미콜론
- 타입 전용 import 는 `import type` (verbatimModuleSyntax 가 켜져 있어 필수)
- Java 문자열의 빈 값 검사는 `isEmpty()`를 사용한다. `trim().isEmpty()`처럼 두 메서드를 함께 사용하지 않는다.
- Java 예외 처리는 PMD `AvoidCatchingGenericException`을 따른다. 발생 가능한 구체적인 예외 타입만 `catch`하고,
  `Exception`·`RuntimeException`·`Throwable`·`NullPointerException`을 포괄 처리용으로 잡지 않는다.
  null은 사전에 검사하고 예상하지 못한 예외는 상위로 전파한다.
- Java · 매퍼 XML 은 보안약점 재발 방지 규칙(§16 — MyBatis `${}` 금지 등)을 따른다.
- **새로 작성하는 주석은 필요한 경우에만 단다.** 코드가 무엇을 하는지 설명하는 주석(변수·함수명으로 이미 드러나는 내용),
  작업 이력·호출자 설명("~때문에 추가", "~에서 사용")은 달지 않는다. 없어도 읽는 사람이 헷갈리지
  않으면 주석을 달지 않는다. 예외적으로 남길 만한 것은 코드만 봐서는 알 수 없는 이유
  (숨은 제약, 특정 버그의 우회, 서버 쪽 비정상 동작에 대한 대응)뿐이고 그마저도 한 줄로 짧게.
  함수 위 요약 doc 주석(`/** ... */`)도 같은 기준 — 코드를 읽으면 알 수 있는 동작 설명은 쓰지 않는다.
- **기존 주석은 임의로 삭제하거나 정리하지 않는다.** 주석의 필요 여부는 사용자가 검토하고 결정한다.
  파일을 수정하더라도 기존 주석은 보존하며, 사용자가 명시적으로 요청한 경우에만 삭제하거나 정리한다.
  위 주석 작성 기준은 새로 추가하는 주석에만 적용하며, 기존 주석을 삭제하는 근거로 삼지 않는다.

### 파일 내 배치 순서

```
imports
→ 모듈 doc 주석
→ 타입 / 인터페이스 (props 포함)
→ 모듈 상수
→ 순수 헬퍼 함수
→ 메인 export
→ 서브 컴포넌트
→ default export
```

- 컴포넌트 안: `state → 파생값(useMemo) → callback → effect → handler → JSX`
- `view.ts`: `타입 → 상수 맵 → to*() 매퍼(호출 순서대로) → EMPTY_* (맨 아래)`
- 기준 파일: `pages/castSmry/departureHall/components/Header.tsx`

---

## 6. 공용 유틸 — 새로 만들기 전에 여기부터 확인

| 필요한 것 | 쓸 것 |
|---|---|
| 서버 조회 + 늦은 응답 버리기 | `@/hooks/useFetched` (`useFetched`, `Fetched<T>`, `EMPTY_FETCHED`) |
| 조회 실패 알럿 | `@/hooks/useErrorAlert` |
| 기준정보(smltId·계산시각) 조회 | `@/hooks/useBaseInfo` |
| 날짜·숫자 표기 | `@/lib/format` (`formatYmd`, `formatHhmm`, `formatMinutes`, `formatCount`, `formatDiff`, `pad2`, `dowLabel`, `todayYmd`) |
| 운영시간 구간 | `@/lib/time-range` (`TimeRange`, `formatHour`, `toHourList`, `isHourInRanges`, `totalHours`, `formatRanges`) |
| 차트 공통 | `@/lib/chart` (`AXIS_LABEL`, `TOOLTIP_TEXT_STYLE`, `toTooltipItems`, `toStagePosition`, `CHART_FONT_FAMILY`) |
| 타임라인 | `@/modules/pm/hooks/useTimeline` (화면은 `TIMELINE_RANGE` 만 정의) |
| 도면 마커·혼잡알림 타입 | `@/modules/pm/types/map.types` |
| 확인/알림 다이얼로그 | `@/lib/dialog` (`dialog.alert`, `dialog.confirm`) |

---

## 7. 빌드 · 실행 · 검증

```bash
cd react
npm run dev        # 개발 서버
npx tsc -b         # 타입체크 (빌드 산출물 없이)
npx eslint .       # lint
npm run verify:user-smlt # 목업 저장 분리·자동 저장·불변 실행 시나리오
npm run build      # tsc -b + vite build (dev 모드)
npm run build:prd  # 운영 빌드
```

- **테스트 러너 없음.** 검증은 `tsc -b` + `eslint` + 화면 육안 확인
- `tsc` 설정이 `strict` + `noUnusedLocals` + `noUnusedParameters` + `verbatimModuleSyntax` 라
  **리네임 실수는 대부분 `npx tsc -b` 가 잡아 준다.** 리팩토링 후 반드시 돌릴 것
- 목업 토글: `.env` 의 `VITE_ENABLE_MOCK` (`true` = 목업, `false` = 실통신)
- dev 프록시: `/pm` → `http://localhost:8080` (`vite.config.ts`)
- 경로 별칭: `@/` → `react/src/` (vite.config.ts + tsconfig.app.json 양쪽에 선언)

### 변경 범위별 검증 기준

위 명령은 사용 가능한 명령 목록이며, 매 작업마다 전부 실행하는 체크리스트가 아니다.
사용자가 검증 범위를 지정했다면 그 지시를 우선하고, 그 외에는 아래 기준으로 필요한 검사만 실행한다.
전체 검증이 필요한 변경인지 판단하는 것은 에이전트가 맡으며, 일상적인 검증 범위를 사용자에게 매번 묻지 않는다.

| 변경 범위 | 기본 검증 |
|---|---|
| 문서만 변경 | diff · 공백 오류 확인. 타입 검사 · lint · 빌드 · 회귀검사는 실행하지 않는다 |
| React TypeScript 코드 변경 · 리팩토링 | `npx tsc -b` + 변경한 `.ts` · `.tsx` 파일만 lint |
| CSS · SVG 등 화면 자산만 변경 | 영향받은 화면 육안 확인. TypeScript 변경이 없으면 타입 검사 · 도메인 회귀검사는 생략 |
| 도메인 동작 변경 | 해당 파일의 기본 검증 + 직접 관련된 도메인 회귀검사 |
| 공용 코드의 광범위한 변경 · 의존성 · 빌드/lint 설정 변경 | 영향 범위에 맞춰 전체 lint · 빌드 · 관련 회귀검사로 확대 |
| 최종 통합 검증 요청 | 전체 lint · 빌드 · 준비된 환경에서 실행 가능한 전체 회귀검사 |

- **lint 기본값은 변경 파일이다.** `react/`에서 `npx eslint src/경로/파일A.ts src/경로/파일B.tsx`처럼
  실제 변경한 대상 파일을 명시한다. 전체 lint(`npx eslint .` · `npm run lint`)를 매번 실행하지 않는다.
  공용 파일 하나를 고쳤다는 이유만으로 전체 검증하지 말고, 호출부와 동작 영향 범위를 먼저 판단한다.
- **빌드는 산출물 · 번들링 · 설정 확인이 필요할 때 실행한다.** 일반 코드 수정은 타입 검사를 기본으로 하고,
  `npm run build` · `build:dev` · `build:prd`를 실행할 때는 포함된 `tsc -b`로 타입 검사를 대신한다.
  빌드 전에 별도 타입 검사를 반복하거나, 같은 목적의 여러 빌드 모드를 연이어 실행하지 않는다.
- **통과한 검사는 관련 코드 · 설정 · 의존성이 바뀌지 않았다면 반복하지 않는다.** 검사 후 수정했다면
  그 수정이 영향을 주는 검사만 다시 실행한다. 서로 독립적인 검사는 병렬 실행할 수 있다.
- **실패는 이번 변경과의 관련성을 먼저 확인한다.** 이번 변경이 만든 실패는 해결하고 재검증한다.
  무관한 기존 실패는 검사명 · 실패 내용 · 관련성 판단을 보고하며, 요청 범위 밖의 수정을 임의로 진행하지 않는다.
  권한 · 도구 · 의존성 문제로 실행하지 못한 검사는 통과로 간주하지 않고 실행 불가 사유를 보고한다.

### 도메인 회귀검사 선택

| 영향받은 동작 | 실행할 검사 (`react/` 기준) |
|---|---|
| 사용자 시뮬레이션 조건 · 저장 · 실행 | `npm run verify:user-smlt` |
| 모니터링 조회 · 집계 · 상태 표시 | `npm run verify:monitoring` |
| 대시보드 요약 · 피크 · 시설 비교 | `npm run verify:dsbd` |
| 맵 · 출국장 혼잡 비교 표시 | `npm run verify:cgn` |

- 여러 도메인에 영향을 주면 관련 검사들을 함께 선택하되, 단순 문구 · 스타일 변경만으로 회귀검사를 전부 실행하지 않는다.
  검증 스크립트 자체를 변경했다면 해당 스크립트를 실행한다.
- `java/verify`는 관련 Java 계산 · 변환 로직이나 SQL을 변경했을 때만 해당 검사를 선택한다.
  실행 조건과 범위는 `java/verify/README.md`를 따른다. 필요한 컴파일 클래스 · Lombok 등 환경이 없으면
  실행 불가 사유와 실제 백엔드 환경에서 필요한 확인을 보고하고, 임의의 대역 클래스로 빌드 환경을 재구성하지 않는다.
  이 검사는 저장소 전체 Java 빌드 · Oracle · CAST 통합 검증을 대신하지 않는다.

---

## 8. API 엔드포인트

전부 `POST`. prefix `/pm/cast`. 원본은 `src/api/pm/endpoints.ts`.

| 화면 | 상수 | 경로 |
|---|---|---|
| 공통 | `USER_INFO_BY_SESSION` | `/user/retrieveUserInfoBySession` |
| 요약보기 | `DSBD_BASE_INFO` | `/smry/retrieveDailySmltBaseInfo` |
| 〃 | `DSBD_HEADER` | `/smry/retrieveDailySmltHeader` |
| 〃 | `DSBD_TMNL_SMRY` | `/smry/retrieveDailySmltTmnlSmry` |
| 〃 | `DSBD_TMNL_RSLT` | `/smry/retrieveDailySmltTmnlRsltByTime` |
| 〃 | `DSBD_FCLT_CARD` | `/smry/retrieveDailySmltFcltCard` |
| 〃 | `DSBD_FCLT_QUEUE_SCENARIO` | `/smry/retrieveFcltQueueScenario` |
| 맵형태보기 | `MAP_INFO` | `/map/retrieveSmltMap` |
| 체크인카운터 | `CHKN_COUNTER_INFO` | `/chkn-counter/retrieveChknCounter` |
| 출국장 | `DEP_HALL_INFO` | `/dep-hall/retrieveDepHall` |
| 사용자 시뮬레이션 | `USER_SMLT_INFO` | `/user-smlt/retrieveUserSmltInfo` |
| 〃 | `USER_SMLT_FLT_PSG` / `_SAVE` | `/user-smlt/retrieveFltPsgInfo` · `saveFltPsgInfo` |
| 〃 | `USER_SMLT_CHKN` / `_SAVE` | `/user-smlt/retrieveChknCounterInfo` · `saveChknCounterInfo` |
| 〃 | `USER_SMLT_DEP` / `_SAVE` | `/user-smlt/retrieveDepInfo` · `saveDepInfo` |
| 〃 | `USER_SMLT_FCLT_MAP` | `/user-smlt/retrieveFcltMap` |
| 〃 | `USER_SMLT_EXECUTE` | `/user-smlt/executeUserSmlt` |
| 모니터링 | `MNTR_EXEC_SMRY` | `/mntr/retrieveSmltExecSmry` |
| 〃 | `MNTR_EXEC_LIST` | `/mntr/retrieveSmltExecList` |
| 〃 | `MNTR_EXEC_DETAIL` | `/mntr/retrieveSmltExecDetail` |
| 시설물 매핑 | `FCLT_MAP_LIST` / `_SAVE` | `/fclt/retrieveFcltMapList` · `saveFcltMapList` |
| Cast 설정 | `CAST_CONFIG_GROUP_LIST` | `/cast-config/retrieveGroupList` |
| 〃 | `CAST_CONFIG_DATASET` | `/cast-config/retrieveDataset` |
| 〃 | `CAST_CONFIG_CATEGORY_LIST` | `/cast-config/retrieveCategoryList` |
| 〃 | `CAST_CONFIG_CATEGORY_CLONE` | `/cast-config/cloneCategory` |
| 〃 | `CAST_CONFIG_SET_SAVE` | `/cast-config/saveCategorySet` |
| 〃 | `CAST_CONFIG_SET_RETRIEVE` | `/cast-config/retrieveCategorySet` |
| 〃 | `CAST_CONFIG_SET_APPLY` | `/cast-config/applyCategorySet` |
| 〃 | `CAST_CONFIG_SET_HSTRY` | `/cast-config/retrieveApplySetHistory` |
| 〃 | `CAST_CONFIG_SET_REVERT` | `/cast-config/revertApplySet` |

Cast 설정 백엔드는 `CastConfigController` · `CastConfigServiceImpl` · `CastConfigMapper.xml` 에 있다.
데이터 모델은 `java/ddl/cast-ddl.sql` 의 `TN_PM_SMLT_FIX_ATRB_GROUP`(속성그룹=화면의 '카테고리')과
`TN_PM_SMLT_{PSG,SHOW_UP,SRVC}_ATRB` 를 따른다 — 이 세 테이블은 `FIX_ATRB_GROUP_ID` 가 PK 선두라
**카테고리가 데이터의 1차 축**이고, '기준정보'와 '테스트정보'는 서로 다른 그룹 ID 일 뿐이다.

**속성그룹 ID 중 두 개와 한 구간은 예약값이다.**

| ID | 뜻 | 누가 쓰나 |
|---|---|---|
| `001` | 기준정보. CAST 가 `PS001` 로 읽어 가는 **일일 시뮬레이션의 실제 입력** | 화면에서 셀 직접 편집 불가. 운영 반영으로만 바뀐다 |
| `999` | 전처리 결과. `data-processing/run_pipeline.py` 가 주단위로 전량 교체 | 읽기전용. 화면은 비교·반영에만 쓴다 |
| `500~998` | 사용자 실행 전용 PropertySet `PS5xx` (§11.3). 그룹 행 없이 PS001과 USER_MSTR의 시설 리소스 참조로 렌더 | 카테고리 채번(`retrieveAvailableCategoryId`)은 `002~499` 만 쓴다 |

- 체크인유형도 `TN_PM_SMLT_CKNCT_TYPE_ATRB` 하나에서 관리한다. `CKNCT_TYPE_ATRB_ID` 가 카테고리
  축이며 전처리 결과는 `999`, 운영 기준정보는 `001` 이다. `_PRC` 별도 테이블은 사용하지 않는다.
- `TN_PM_SMLT_STNG.PRPT_SET_RSRC_ID` 는 CAST 가 결과에 실어 보내는 값을 서버가 **기록만** 하는 칸이다
  (`CastApiMapper.xml#insertSimSet`). 앱에서 일일 시뮬레이션이 쓸 PropertySet 을 바꿔 지정할 수 없고,
  **`001` 의 내용을 바꾸는 길뿐이다.**
- 반영 대상 행은 카탈로그 `TN_PM_SMLT_PSG_FIX_PARA_CD.PRE_PRCS_YN = 'Y'` 로 가른다.
  파이프라인에 태스크를 더하면 `java/ddl/2026-09-02-atrb-pre-process.sql` (2) 의 코드 목록도 함께 늘린다.
- 반영은 `TH_PM_SMLT_ATRB_APLY_HSTRY(_DTL)` 에 **적용 직전 값을 먼저 스냅샷**한 뒤 복사한다.
  되돌리기는 그 스냅샷을 `updateAtrbValue` 로 되쓴다. 스냅샷을 복사 뒤에 찍으면 되돌릴 값이 이미 덮인다.
  이력 일련번호(`APLY_SN` · `APLY_SET_SN`)는 시퀀스 없이 `MAX + 1` 이다 (2026-10-28). 채번 전에 `001` 그룹 행을
  `retrieveCategoryForUpdate` 로 잠가야 동시 반영이 같은 번호를 받지 않는다.
- **운영 반영(카테고리→001)이 001 을 갱신하는 유일한 화면 경로다.** 카테고리 바 오른쪽 버튼 하나가
  **T1/T2 전체 설정을 한 번에** 밀고, 반영 세트 아래 시트마다 이력 1건을 남긴다. `999` 를 고르면 구 '전처리 반영'과
  같은 동작이라 그 버튼은 없애고 이쪽으로 흡수했다 (2026-09-04 결정).
  **소스가 `999` 일 때만 값 컬럼을 전처리 산출 컬럼으로 좁힌다** — 사용자 카테고리는 편집 가능한 전
  컬럼을 밀지만, `999` 는 파이프라인이 산출 컬럼만 채워 NULL 이 기준정보를 비운다.
- 카테고리 복제는 `insertFromGroup`, 운영 반영과 전처리 값 덮어쓰기는 `copyFromGroup` 을 쓴다.
  `copyFromGroup` 은 UPDATE 만 하므로 001 에 없는 행은 반영되지 않고 조용히 빠진다 —
  반영 전에 행 키를 대조해 걸러 낸다.
- 엑셀업로드·디폴트속성적용·전처리 반영은 **화면과 서버 양쪽에서 걷어냈다.** 그리드의 행 선택
  체크박스도 같이 사라졌다 — 선택값을 쓰던 곳이 디폴트속성적용 하나뿐이었다.
- 개별 카테고리 생성·저장·운영 반영·이력 조회·되돌리기 API는 제거했다. 카테고리 생성은 복제로,
  저장·반영·이력·되돌리기는 세트 단위로 처리한다. 전용 DTO·Mapper SQL·React 구현도 제거했으며,
  `CastConfigSaveItemDto` · `CastConfigAplyHstryDto` 등 Java 세트 API의 공용 참조는 유지한다.
- **터미널은 그룹이 아니라 속성코드가 가른다.** 전처리 결과가 `999` 하나에 모이므로 T1/T2 가 같은
  `PSG_ATRB_CD` 를 쓰면 뒤엣것이 앞엣것을 지운다. `step5_save.assert_unique_keys` 가 이걸 막는다.

**서버는 처리 실패도 HTTP 200 으로 내려보내고 본문의 `error` 플래그로 알린다.**
그래서 모든 조회는 `unwrap(dto, fallback)` 을 거쳐 통신 실패와 같은 catch 경로로 흘려보낸다.

**맵형태보기 · 출국장 · 체크인카운터는 하루치를 한 번에 받는다.** 세 응답 모두 30분 슬롯
배열(`slotList`)을 갖고, 화면은 타임라인 시각(`hhmm`)으로 슬롯을 찾아 읽는다. 그래서 조회 조건은
`smltId` + `tmnlId` 뿐이고 **눈금 이동·재생·마커 팝업은 서버를 부르지 않는다**.

체크인카운터는 **차트 보기와 표 보기가 모두 30분 슬롯을 읽는다** — 차트는 하루치 슬롯을 훑고
표는 타임라인이 가리키는 한 칸을 읽는다. 시간대별 자원 배열(`rsrcList`, 24칸)은 시간 단위 자원
요약을 쓰는 호환 경로로 남아 있고, 그 `wtngPsgCnt` 는 두 슬롯의 합이 아니라 **매시 마지막 Queue** 다.
구 메뉴의 `셀프체크인/백드롭` 은 별도 화면·API 가 아니라 이 응답의 아일랜드 자원(`kioskCnt`,
`bagDropCnt`)으로 흡수됐다 (사용자 시뮬레이션 탭이 합쳐진 것과 같은 이유다).

**CAST 가 가져가는 일일 자료(`001`)의 기준일자는 서버가 정해 `#{baseYmd}` 로 바인딩한다.**
CAST 는 `REQ_GetResource` 요청에 날짜를 싣지 않는다 — 본문이 `@RequestBody String` 으로 들어와
`resourceType` · `resourceID` 두 개만 파싱되므로 서버가 채우는 수밖에 없다. 결정 지점은
`CastApiServiceImpl.resolveBaseYmd()` 하나뿐이고, **mapper 에 `SYSDATE` 를 기준일자로 다시 쓰지
않는다** (`LastModified` 표기·ID 채번용은 예외). `TN_PM_SMLT_DALY_CRTR_YMD`(2026-10-26 `DROP_TMP`
대체) 의 사용(`USE_YN='Y'`) 행 중 최대 `CRTR_YMD` 를 쓰고, 행이 없으면 당일로 떨어진다.
고정을 풀려면 행을 `USE_YN='N'` 으로 바꾼다 (`FIXED_BASE_YMD` 상수는 2026-10-26 제거).
일일 결과의 `STNG.EXCN_YMD` 도 결과 수신 시 같은 함수로 정한다 — CAST 실행 중에 기준일자를 바꾸면
결과가 바뀐 일자로 저장된다. 사용자 자료(`002~999`)는 발행 시점에 `#{excnYmd}` 로 행에 굳으므로
이 값과 무관하다 (§11.2).

시설 운영시간 3종(`retrieveFcltyOpngTblDptg` · `..Immig` · `..TrnstScrtyCntrl`)은 날짜를
`TN_PM_SMLT_SCHDL_ATRB` 의 그룹 행에서 꺼내는데, **일일(`001`) 그룹을 채우는 주체가 없어**
`NVL(…, #{baseYmd})` 로 받는다. NVL 을 걷어내면 서브쿼리가 NULL → `BETWEEN` 이 false 라
운영시간표가 **에러 없이 빈 채로** 발행된다.

---

## 9. 알아 두면 좋은 것

- **화면은 한 화면에 꽉 차게 짜여 있다.** `.wrap` / `.body` 가 `flex:1` 로 남은 높이를 먹는다.
  flex 사슬이 한 번이라도 끊기면 안쪽 높이가 auto 로 풀려 하단 버튼이 화면 밖으로 밀려난다.
- **대시보드는 세로가 모자라면 화면 전체를 높이 비율로 줄인다** (2026-11-10). 기본 배치인
  **T1/T2 가로 2단은 절대 세로 스크롤하지 않는다** — 한눈에 보는 화면이라는 성격이 그렇다.
  폭 `1350px` 이상에서 뷰포트 높이가 기준 `1150px` 보다 낮으면 `hooks/useFitToViewport` 가
  `html[data-dsbd-fit]` 과 `--dsbd-fit`(= 뷰포트 높이 / 1150) · `--dsbd-fit-h` 를 걸고, `.pm-shell`(헤더 · LNB 포함)이
  `zoom` 으로 줄어든 채 1150px 높이로 배치된다. 1920×1080 모니터에서 브라우저를 띄우면 안쪽 높이가 약 919px 이라
  0.8배 — 브라우저 zoom 80% 와 같은 모습이다.
  - 기준이 1080 이 아니라 1150 인 이유: 1080 에서는 시설 카드 지표 줄의 현재 · 추천 처리 도넛 칸이 17px 로 눌려
    도넛이 사라진다. 1150 이 도넛 기본 크기(72px)가 나오는 높이다.
  - `transform: scale` 이 아니라 `zoom` 인 이유는 축소된 크기로 레이아웃이 다시 계산되기 때문이다.
  - **미디어쿼리는 `zoom` 을 반영하지 않는다.** 그래서 높이 기준 미디어쿼리를 대시보드에 두지 않는다.
    예전의 여백 압축(`--lost` 를 여백 다섯 곳에 나누기) · 높이 기준 촘촘 모드 · `.main` zoom 5단계는 이 방식으로 대체됐다.
    `--lost` 는 남아 있지만 축소 중에는 `0` 으로 못박는다. `common.css` 의 세로 900px 이하 헤더 축소도 축소 중에는 기본값으로 되돌린다.
  - body 로 포털되는 팝업(혼잡해소 시나리오 등)은 축소되지 않는다.
- **2단을 포기하는 조건은 폭 하나뿐이다.** `1350px` 미만이면 세로 1단 + 스크롤로 내려가고 축소하지 않는다.
  스크롤 구간에서는 `--lost: 0` 으로 여백을 원래 값에 되돌리고 `.body`·`.row--panels` 의 `min-height` 를 `auto` 로 푼다 —
  `0` 이면 내용의 min-content 높이가 위로 전달되지 않아 스크롤 대신 눌린다.
- **촘촘 모드는 폭 `1350px~1599px` 에서만 걸린다** — 게이트 카드의 글자와 게이지(`--donut-size` 72px → 58px)를 한 단계 낮춘다.
  폭 미디어쿼리도 실제 뷰포트 폭을 보므로, 축소로 레이아웃 폭이 넓어져도 이 구간이면 촘촘 모드다.
  시설 카드는 위쪽(시설 요약 · 현재/+1시간)이 내용 높이만 쓰고, 남는 높이는 지표 줄(`.gauge-row`, 최소 100px · 촘촘 80px)이 받는다
  (2026-11-08, `flex: 1 1 0` — 내용 높이가 아니라 남는 높이). 현재 · 추천 처리 도넛은 그 높이가 모자라면
  `--donut-size` 아래로 줄고 `GaugeDonut` 이 글자를 같은 비율로 줄인다. 위쪽 유입 도넛은 고정 크기다 (2026-11-10).
- **폭 쪽 임계값은 전부 브라우저에서 잰 값이다.** 출발/도착 여객수가 겹치기 시작하는 폭이
  `1700px`(한 줄 4장) · `1350px`(전체폭 4장) · `830px`(2열 그리드)라 각각 접는 지점이 됐다.
  `1350px` 아래는 `flex-wrap` 이 아니라 **2열 그리드**다 — wrap 은 폭에 따라 한 줄에 서는
  카드 수가 4→3→2 로 요동쳐 특정 폭에서만 다시 겹친다.
- `.row--top` 은 고정 높이가 아니라 `min-height` 다. 카드 폭이 줄면 기상정보의 풍속/기압이
  두 줄이 돼 내용이 176px 을 넘긴다. 실제 높이는 대개 기상정보 카드의 내용이 정한다.
- 헤더 높이(`--pm-header-h` 58px · 세로 900px 이하 52px)와 헤더↔본문 여백(`--pm-shell-top`)은
  대시보드 기준값으로 `common.css` 한 곳에서 전 화면이 같이 쓴다 (2026-11-05). 요약보기는 화면 축소 중 기본값(58px)을 쓴다. 화면 제목은 공용 클래스
  `pm-title` 로 `PM 예측관리 <span>/ 화면명</span>` 형태를 따른다.
- 더 좁아지면 폭 기준으로 1400 → 상단 카드·PRIME TIME 두 줄, 1100 → 정보카드 2×2,
  860 → 패널 내부(차트·게이트)까지 세로로 푼다. 전부 `dashboard.css` 맨 아래 '반응형' 절.
- 조회 버튼은 **조건이 그대로여도 다시 조회**해야 한다. 그래서 `useFetched` 는
  조건을 값이 아니라 **참조**로 비교한다 (새 객체를 만들면 다시 조회된다).
- **대시보드 조회 시각은 터미널별이다** (2026-11-01). 상단 바에는 기준일자만 있고 시·분 선택이 없다.
  `Dashboard.tsx` 는 상단 요약용 `query` 하나와 T1·T2 각각의 `terminalQueries` 를 따로 든다.
  - 진입 · 날짜 변경: `defaultTime(avlTimes)` 하나로 세 조건을 같이 맞춘다
  - Prime Time: **터미널마다 자기 피크**로 맞춘다 (`usePrimeTime` 이 `times.T1` · `times.T2` 를 낸다).
    피크를 못 구한 터미널은 보던 시각을 유지하고, 둘 다 없을 때만 실패다. 상단 요약은 다시 조회하지 않는다
  - `TerminalChart` 클릭: 그리드 아무 곳이나 가장 가까운 시의 **정각(HH00)** 으로 그 터미널만 조회한다.
    점(5px) 클릭이 아니라 `onChartReady` 로 zrender click 을 받는다 — 차트가 10초마다 `key` 로 다시 마운트돼
    인스턴스가 바뀌므로 콜백은 ref 로 최신값을 읽는다. 조회 중인 시는 `markLine` 점선으로 표시한다
  - `p-title` 오른쪽 `.p-time-step` 위/아래 버튼: 10분 앞뒤로 바로 조회한다(`stepHhmm`). 00:00~23:50 에서 멈춘다
  - 조회 버튼: 날짜가 같으면 터미널별 시각을 유지한 채 새 객체로 다시 조회한다
  - '…가장 많을 때' 문구는 그 터미널이 피크 시각에 있을 때만, 상단 Prime Time 강조는 한 터미널이라도 피크에 있을 때만 켜진다
  - 시설 팝업 · 상세 화면 이동은 그 터미널의 시각을 쓴다
- 아이콘 체계가 두 가지다 — 파일 기반 `@/components/icons` 와
  인라인 레지스트리 `@/components/icons/InlineIcon`. 둘은 배럴을 공유하지 않는다.
- `java/` 를 고쳤다면 실제 백엔드 레포에서 빌드해야 한다. 여기서는 컴파일 검증이 안 된다.

---

## 10. Read 토큰 절약 가이드

큰 파일(특히 `api.types.ts`, `mock/*.mock.ts`, 화면별 대형 컴포넌트)을 다룰 때는 아래 순서를 지킨다.

- **전체 파일 read 를 기본값으로 삼지 않는다.** 위치를 모르는 상태에서 파일 전체를 읽지 말고,
  먼저 Grep/Glob 으로 찾는 대상(필드명·함수명·className 등)의 위치를 좁힌 다음, 그 주변만 읽는다.
- **큰 파일은 나눠서 읽고, 답을 찾으면 그 자리에서 멈춘다.** `offset`/`limit` 로 필요한 범위만
  읽고, 다음 구간을 이어서 읽기 전에 "지금까지 읽은 부분으로 충분한가"를 먼저 판단한다.
  확인이 끝났으면 나머지 구간은 읽지 않는다 — 끝까지 다 읽는 것을 기본 동작으로 삼지 않는다.
- **여러 파일에 걸친 탐색은 Explore 서브에이전트에 맡긴다.** "이 필드를 쓰는 곳 전부",
  "이 패턴이 어디에 있는지" 같은 질문은 메인 컨텍스트에서 하나씩 Read 하지 말고 위임해서
  요약만 받는다.
- **이미 읽은 파일은 검증 목적으로 다시 읽지 않는다.** Edit/Write 가 에러 없이 끝났다면 반영된
  것으로 간주한다.
- **목업·상수처럼 반복 구조인 파일은 앞부분 일부만으로 패턴을 파악한다.** 항목이 수십~수백 개
  반복되는 파일(`*.mock.ts`, 슬롯 배열 목업 등)은 처음 몇 항목만 읽고 구조를 확인한 뒤, 나머지는
  Grep 으로 예외 여부만 확인한다 — 전체를 순차로 다 읽지 않는다.

---

## 11. 사용자 현재상태·공통 실행 ID와 CAST 연계

2026-10-11 재설계 후 2026-10-16 공통 마스터를 제거했다. 최초 계획은
docs/plans/2026-10-11-user-smlt-master-redesign.md이며 현재 API·적용·복구 절차는
docs/user-smlt-master-redesign.md를 따른다.
이 저장소의 Java는 참조 사본이며 실DB 적용·실백엔드 빌드가 완료된 것으로 간주하지 않는다.

### 11.1 현재상태와 실행

- 편집용 7개 테이블의 키는 (OWNER_USER_ID, EXCN_YMD, TMNL_ID, 기존 시설·시간·부스 키)다.
  체크인은 아일랜드(`TN_PM_SMLT_USER_CHKN_ISL`)와 부스 배정 구간(`TN_PM_SMLT_USER_CHKN_BOOTH_ALTMNT`) 두 개다. 아일랜드 운영시간 · 부스 항공사 테이블은
  2026-11-22 에 없앴다(`java/ddl/2026-11-22-user-chkn-booth-altmnt.sql`, [계획](docs/plans/2026-11-22-user-smlt-chkn-booth-altmnt.md)).
  운항 시간대별 비율 `TN_PM_SMLT_USER_FLT_PSG_TMZN_AJMT` 는 2026-11-02 추가(`java/ddl/2026-11-02-user-flt-psg-hourly-ratio.sql`).
  OWNER_USER_ID는 세션 사용자로 강제하며 요청의 사용자 필드를 신뢰하지 않는다.
- 현재상태 조회·저장은 ymd + tmnlId를 사용한다. 과거 결과 ID가 없어도 조회·저장한다.
  비교 KPI만 별도 일일 결과 ID를 쓴다. 없는 영역은 해당 일자 운영자료, 운항 조정률은 0%다.
- TN_PM_SMLT_CURRENT_SAVE는 제거했다. 체크인·출국장은 현재상태 부모 행이 없으면 운영자료를 사용하며,
  빈 배열 저장과 미저장을 구분하지 않는다. 부모 행이 남아 있는 전체 미운영 조건은 그대로 사용한다.
  saveDt는 남아 있는 운항·체크인·출국장 부모 행의 등록·수정시각 중 최댓값이며 행이 없으면 빈 문자열이다.
- 체크인·출국장은 세션 사용자·일자·터미널 범위의 자식부터 삭제하고 부모부터 다시 넣는다.
  수동 저장은 탭별 독립 트랜잭션이다.
- 실행 API는 변경한 영역만 자동 저장하고, 나머지는 저장 조건→운영자료 순으로 채운다.
  두 터미널 확정·공통 ID·리소스 발행·이력·요청을 한 트랜잭션으로 처리한다.
  실패하면 자동 저장까지 롤백한다. 프런트는 방문 탭과 양 터미널의 미확정 편집을 유지한다.
- 확정 조건 DTO를 발행 SQL에 직접 넘긴다. SQL은 `<foreach>` 인라인 행으로 받아 원천 리소스 테이블에 넣는다.
  중간 정규화 테이블·GTT·조건 JSON·입력 XML 사본을 두지 않는다. 실행 중 USER_*를 다시 읽지 않는다.
- 공개 조건 조회는 STNG의 리소스 ID를 우선 사용하고 결과가 없으면 USER_MSTR를 참조한다.
  지정된 리소스 원천의 의도된 변경은 조회에 반영한다. 현재 편집 상태를 과거 실행 조건으로 대신 읽지 않는다.
- 화면의 터미널 선택이 실행 대상이다(2026-11-29, 이전에는 항상 T1·T2 전체). 실행 요청 `tmnlIdList` 의 터미널만
  확정 · 자동 저장 · 발행하고, 꺼진 터미널은 FS(운항 원천 터미널 그룹 기준) · CA(환승 체크인 포함) · SBD · 출국장 · 보안검색 어디에도 싣지 않는다.
  입국심사 · 환승보안은 `001` 참조라 두 터미널 행이 그대로 간다. 수동 저장은 실행 대상과 무관하게 양 터미널을 저장한다.
  운항편 0편 실패는 대상 터미널 전부가 0편일 때만이다. 0편인 터미널은 체크인 · 출국장 운영자료 검사를 건너뛰고 조건 그대로 발행한다.
  저장·실행·결과 수신·상태 통보를
  직렬화하는 잠금은 없고(2026-10-16 ID_LOCK 제거), 다른 실행의 RUNNING 상태로 추가 실행을 막지 않는다.
  동시 실행이 같은 리소스 번호를 고르면 원천 ATRB PK 위반으로 늦은 쪽이 실패한다.

### 11.2 ID와 테이블

| 이름 / 테이블 | 의미 |
|---|---|
| SQ1_TN_PM_SMLT_RSLT | 사용자 등록·일일 결과 최초 수신 양쪽에서 공통 SMLT_ID 채번 |
| TN_PM_SMLT_USER_MSTR | 사용자 실행의 원천이자 CAST WhatIf 요청. 신규 요청 ID는 WI + 공통 ID를 8자리로 0 채움(WI00008061). 정상 비어 있지 않은 CAST 상태 목록에 없는 요청은 DB 상태와 관계없이 삭제한다 |
| TN_PM_SMLT_STNG | 같은 실행 ID 아래의 모델별 설정. PK는 (SMLT_ID, SMLT_MDL_SN). SMLT_TYPE은 Auto·WhatIf만 사용한다. USER_MSTR에 없는 Auto만 모니터링에 표시하고, 삭제된 WhatIf 결과는 보존하되 표시하지 않는다 |
| TN_PM_SMLT_RSLT_DTL(_REG_EXCL) | 같은 실행 ID의 상세·미매핑 결과 |

공통 ID는 SQ1_TN_PM_SMLT_RSLT.NEXTVAL을 0 채움 없이 그대로 쓰며(8061) 99999999를 넘기면 실패한다
(2026-10-19 변경, 이전 신규 ID는 00008061처럼 8자리). 자리수가 섞이므로 SMLT_ID의 최대·정렬은
TO_NUMBER로 비교한다. 결과 수신은 WI 뒤 8자리로 요청을 찾으므로 요청 ID만 8자리를 유지한다.
이관된 기존 1~8자리 숫자 ID는 보존한다. 시퀀스는 NOCYCLE이며 USER_MSTR·STNG의 기존 최대 ID보다
높게 맞춘다. 롤백에 따른 결번은 허용하며 회차는 사용하지 않는다. 별도 TN_PM_SMLT_MSTR는 사용하지 않는다.
USER_MSTR의 RSLT_SMLT_ID·SMLT_RSLT_SFX는 2026-10-26 제거했다. 결과는 같은 SMLT_ID로 STNG와 잇고,
CAST의 simulationResultSuffix는 SMLT_REQ_ID를 그대로 내보낸다(`java/ddl/2026-10-26-user-mstr-drop-rslt-cols.sql`).
구 회차·요청·결과 ID는 이관 대응표와 원본 LGC에서만 보존한다.

### 11.3 CAST 리소스 참조

이 저장소의 CAST 연계 구현은 `java/castapi/` (`aoms.pm.castapi`)에 둔다. 클래스명은 `CastApi`로
시작하며 외부 API URL은 기존 `/castrest/rest/json`을 유지한다. 실제 백엔드에서 동료의 `castrest`와
함께 둘 경우 두 컨트롤러의 `@RestController`를 주석 전환해 하나만 등록한다.

CAST는 /castrest/rest/json/REQ_GetResourceInformation.do, REQ_GetResource.do,
REQ_SetResource.do를 호출한다. 서버가 CAST를 호출하거나 선점하는 스케줄러를 두지 않는다.
CAST가 New 요청을 polling하고 Executing / Finished / Failed를 통보한다.

- FS001 / CA001 / SBD001은 일일 운영자료다. 사용자 자료는 002~999 번호를 FS·CA·SBD·DepartureGate·
  SecurityControl 5종이 공유한다. 출국장 렌더 SQL이 번호로 FS 그룹 일자를 찾으므로 타입별 번호를 분리하지 않는다.
  입국심사·환승보안은 2026-11-25 부터 번호로 복사하지 않고 `Immigration001` · `TransferSecurityControl001` 을 그대로 참조한다.
  레인 수는 001 과 같고, 운영시간 기간(`dplOperHrRows`)만 실행일자가 아니라 CAST 조회 시점의 일일 기준일자로 고른다 —
  두 일자 사이에 운영시간 개편이 끼면 어긋난다. SecurityControl 은 발행할 행이 001 행과 같으면(`countScrtyCntrlDiffFromDaily` = 0)
  발행하지 않고 `SecurityControl001` 을 참조한다. 이전 실행이 만든 번호 입국심사·환승보안 행은 지우지 않는다.
  환승보안 운영표(`retrieveFcltyOpngTblTrnstScrtyCntrl`)는 시작 = 종료 행(미운영 West 0000~0000)을 뺀다(2026-11-23). 길이 0 구간이 섞이면 CAST 가 결과 없이 끝난다.
- FS001은 매일 변경 가능한 일일 세트다. 그 외 지정 리소스는 자동으로 덮어쓰거나 재사용하지 않는다.
  원천에 대한 의도된 변경은 그대로 참조한다. 기존 001계열의 일일 운영자료 조회 경로는 유지한다.
- 사용자 FS002~999·PS500~998은 USER_MSTR·STNG에 쓰인 최대 번호 다음의 미사용 번호를 할당하고, 그 위가 차면
  가장 작은 미사용 번호로 돌아간다. 요청·결과·원천에 남아 있는 번호는 상태와 관계없이 제외하고, 빈 번호가 없으면
  명확히 실패한다. 다시 쓰이는 번호는 운영자가 오래된 실행을 정리해 비운 번호뿐이다. 리소스 DELETE 후 INSERT·lease를 두지 않는다.
- PropertySet은 `CastPropertySetRenderer.DAILY_PRPT_SET_RSRC_ID`로 고정한 PS001을 읽고 해당 요청의 시설 리소스 ID로 참조를 바꿔 렌더한다.
  원천 PS ID는 USER_MSTR에 저장하지 않는다(2026-10-17 SRC_PRPT_SET_RSRC_ID 제거).
  XML 사본을 저장하지 않는다. 모델·서비스시간·체크인유형·출국심사·리포팅은 지정된 원본 ID로 조회한다.
- COND_SNAPSHOT·INPUT_SNAPSHOT·RSRC_LEASE를 제거했다. 적용·복구 절차와 최종 목록은
  docs/resource-reference-cleanup.md를 따른다. 최초 설계·구 이관 스크립트는 역사 기록이며 현재 계약의 근거로 쓰지 않는다.
- CA 블록은 P01CKINInt / P01CKINDom / P03CKIN, SBD는 P01SBD / P03SBD,
  키오스크는 P01Self / P03Self다. 발행과 조회의 값이 같아야 한다.
  CA001 · 사용자 CA 에는 환승 체크인 `P01TransferCKIN`(01~11) · `P02TransferCKIN`(01~12) · `P03TransferCKIN`(01~14)을
  실행 일자 전날 12:00 ~ 익일 03:00 으로 덧붙인다(2026-11-25, `CastApiMapper.transferCheckinRows`). ICN001 모델 기본 배정이
  2026-02-11 ~ 02-13 에 묶여 다른 일자에서는 닫혀 있었다. CAST 가 같은 블록을 교체하는지 덧붙이는지는 실연계로 확인한다.
  사용자 CA 는 같은 번호 FS 에 운항편이 있는 터미널 그룹(P02 는 P01)만 붙인다(2026-11-29, 실행 대상 터미널 — §11.1).
  SBD AirlineCode는 ALN_CD가 아니라 CHKN_TYPE_DTL_INFO다.
  키오스크 기기 ID는 ICN1SB01 형식이라 아일랜드는 SUBSTR(ID, -3, 1)이다. 첫 글자로 자르면 전부 I가 되어 키오스크가 0대로 발행된다.
  사용자 SBD·키오스크 T2는 OPER_END_DT의 HHMI 4자리로 렌더한다(2026-10-27). 시만 자르면 24시(2359)가 23:00이 되어
  23–24 구간이 0분이 되고, CAST는 SBD를 읽은 직후 결과 없이 Finished로 끝낸다.
  같은 이유로 체크인 기본 운영시간(`CastChknMapper.retrieveChknList`)은 일일 CA001과 같은 시각을 쓰고
  NULL·시작=종료 행을 빼며, 종료 시가 시작 시 이하면 24로 올린다.
  일일 CA001 · 체크인 운영 부스(`retrieveChknBoothOperList`) · 기본 운영시간 · 대시보드 항공사 배정(`CastDsbdMapper.retrieveChknAlnAssignmentList`)은
  예정 시작 · 종료가 둘 다 있으면 예정, 아니면 최종 한 벌에서 시각을 읽는다(2026-11-22, 이전 칸별 NVL(EST, LAST) · 대시보드는 최종 우선).
  익일 종료는 원천 `*_RON_YN` 대신 시작 > 종료로 판정한다 — 시각과 어긋난 플래그가 08:00~익일 10:00 같은 26시간 배정을 만들었다.
  배정 일시는 공용 조각의 `ALOT_BGN_DT` · `ALOT_END_DT`(일자 + 분)만 읽는다(2026-11-26). `TO_DATE(OPER_YMD || HHMI)` 는 종료 `2400` 에서 실패한다.
  사용자 CA 는 부스 배정 구간 1건(`TN_PM_SMLT_USER_CHKN_BOOTH_ALTMNT`)마다 1행이다(2026-11-22). 운영자료 기본값은 `retrieveChknList` 행을 부스별로 묶고,
  시 단위 내림 · 올림으로 겹친 칸은 시작이 늦은 구간의 항공사로 정한다. 사용자 SBD 는 일일 SBD001 과 같은 조각 `CastApiMapper.dailySbdIslandRows`
  (아일랜드 정책 항공사 출발편 첫 편 −5시간 ~ 마지막 편 −1시간)의 시각 · 항공사, 키오스크는 전날 12:00 ~ 당일 23:59 이고 사용자는 대수만 정한다.
  정책 항공사 출발편이 없는 아일랜드는 SBD 를 발행하지 않는다.
  원천 `GOOWN.TI_GO_CKNCT_DALY_ALOT` 는 재전송마다 INSERT 되므로 위 네 조회와 사용자 탭 항공사 목록은 공용 조각 `CastApiMapper.cknctDailyAlotLatestRows` 로
  키 `(OPER_YMD, TMNL_ID, CKNCT_ID, ALN_CD)` 안에서 구간이 겹치는(같은 구간 포함) 나중 `ALOT_SN` 행이 있으면 앞 행을 버리고, 남은 행이 `CHKN_TYPE_CD = 'C'` · `USE_YN = 'Y'` 일 때만 쓴다. 편 기준(`'D'`)은 쓰지 않는다.
  이 판정은 원천을 한 번 읽은 `MATERIALIZE` CTE 를 같은 키끼리 조인해 덮인 `(키, ALOT_SN)` 을 빼는 방식이다(2026-11-26). 행마다 `NOT EXISTS` 로 원천을 다시 읽으면 이 조각만 4초가 걸렸다.
  `ALOT_SN` 이 등록 키라 유일하다는 전제이고, 조각이 WITH 로 시작하므로 `FROM (…)` 인라인 뷰로만 include 한다.
  2026-11-22 에는 키별 최신 1행만 남겨 같은 카운터 · 항공사의 하루 여러 근무조(2026-02-12 기준 420건)가 마지막 한 구간으로 줄었다. 2026-11-23 에 겹침 기준으로 바꿨다.
  겹치지 않는 시각으로 다시 보낸 재배정은 앞 구간과 구분할 수 없어 둘 다 남는다.
  2026-11-23 에 더했던 대체 배정(배정 없는 편에 빈 연속 부스 4개를 여는 `cknctDailyAlotFallbackRows`)은 2026-11-25 에 없앴다 — 시간 · 부스 수 가정의 근거가 없었다.
  대신 **체크인 배정이 없는 출발편은 운항편에서 뺀다** (`CastApiMapper.gdDataChknAlotCond`). 출발 기준 시각(예측, 없으면 계획 · 12시간 규칙 동일) −3시간 ~ −1시간과
  겹치는 같은 터미널(P02 는 P01) · 항공사 배정이 CA001(`cknctDailyAlotRows`)에 있어야 남는다. 배정 누락은 원천 정합성 문제로 보고 메우지 않는다.
  FS001 · 사용자 FS(`dailyFlightScheduleRows`)와 화면 조회 `retrieveFltSmry` · `retrieveFltPsgHourList` 가 같은 조각을 읽으므로 요약보기 운항편 · 여객수도 빠진 편을 세지 않는다.
  이 조각은 WITH 의 `CHKN_ALOT`(`gdDataChknAlotWith`)을 읽으므로 호출부가 함께 둔다 — 인라인 뷰였을 때 운항편마다 배정 원천을 다시 계산해 1분을 넘겼다(2026-11-26).
  FS `CheckinRange` 도 같은 구간 겹침으로 고르므로 남은 출발편은 범위가 비지 않는다. SBD 운영시각(`dailySbdIslandRows`)과 과거 대표 게이트 · 캐로셀 조회에는 걸지 않는다.
  사용자 FS 의 `CKNCT_RANGE_CN` 은 CA 발행 뒤 그 실행의 CA 행에서 같은 구간 겹침으로 다시 계산해 덮어쓴다(`CastUserSnapshotMapper.updateSchdlAtrbCknctRange`).
  부스를 고친 사용자 조건과 FS 범위가 어긋나지 않게 하려는 것이며, 사용자 CA 가 실행 일자 하루치라 01:00 이전 출발편은 범위가 비어 있다.
- 사용자 FS(일일 운영자료 기반)는 FS001과 같은 SQL 조각 `CastApiMapper.dailyFlightScheduleRows`의 행을 저장한다
  (2026-10-19). 게이트·주기장 3자리 패딩·fallback, OperatorCat·ContactRemote·CheckinRange·SBDAvailable 등을
  따로 만들지 않는다 — GO 원값을 그대로 쓰면 출발편이 게이트에 배정되지 않고 CAST가 계산 없이 끝난다.
  PK 때문에 같은 편 중복은 ROW_NUMBER로 1행만 남긴다.
  FS 는 일일 · 사용자 모두 출발편(`ARR_DEP_SE_CD = 'D'`)만 보낸다(2026-11-25). 화면이 출국 프로세스만 쓰는데 도착편이 섞이면 CAST 계산 시간 · 결과량이
  두 배였다. 사용자 FS 를 다른 FS 에서 복사할 때(`insertSchdlAtrbFromSrc`)도 출발편만 옮긴다. 입국심사 운영표(`FacilityOpeningTable_Immigration001`)는
  FS 와 무관하게 그대로 발행한다. 아래 도착편 전용 값(`ArrivalGate` · `BaggageT1` · `T2` · `Belt`)은 이제 항상 비고 그 계산 CTE 만 남아 있다.
  좌석수(`ARCFT_STGCP`) 0·NULL 편은 이 조각에서 제외한다(2026-10-27). 섞이면 CAST가 결과 없이 Finished로 끝난다.
  여객수는 실탑승 합(유상 + 무상 + 환승) > 0 이면 실탑승, 아니면 예약승객수이며, 둘 다 없는 편은 제외한다.
  `INPT_YN` 은 보지 않는다(2026-11-21) — `N` 인데 실탑승이 들어 있는 편이 잦다. 환승객도 같은 기준으로 실탑승 · 예약 중 하나를 고른다.
  과거 3개월 평균·좌석×0.75 추정은 쓰지 않는다(castrest 원본 fallback 제거).
  FS 부속 자원 원천 `GOOWN.TI_GO_FLTSH_RSRC` 는 2026-11-21 에 뺐다. `Bus` 는 2026-11-25 부터 게이트 마스터
  `CAOWN.TN_CA_GATE.BUS_NEED_YN`(사용 행 중 하나라도 `Y`)이고, 게이트 기본값 `112` 로 나간 편은 `N` 이다. 도착편 `ArrivalGate` 는 터미널별 최빈 출구
  (P01 `E` · P02 `D` · P03 `A`), `BaggageT1` · `T2` 는 도착편 기준 시각(실제 → 예정 → 계획) + 20분 · + 40분 추정값이다. 출발편은 둘 다 비운다.
  2026-11-22 FS 조각 정리: 대표값을 `DBMS_RANDOM` 으로 고르지 않는다 — 과거 3개월 대표 게이트는 `FLTNM` · 출도착 · 터미널 그룹(T1 = P01 + P02 / T2 = P03)별,
  최근 1개월 대표 캐로셀은 `FLTNM` · 게이트 · 주기장별이며 둘 다 사용 빈도 → 최근 일자 → 번호 순이다. 과거 편 대조에 `DDLN_FLTNM` 을 쓰지 않는다. 게이트가 기본값 `112` 이면 `DepArrTerminal` · `ArrivalGate` 는 운항 원천 터미널을 쓴다.
  원천에 예측 일자가 없어 예측 · 실제 시각이 계획보다 12시간 넘게 이르면 다음 날로 본다(사용자 FS 읽기 · 수하물 시각도 같은 규칙).
  `SBDAvailable` 과 SBD001 기기 배정은 기준일 하루와 겹치는 `TN_PM_SBD_OPER_PLCY` 정책만 본다. 편별 캐로셀(`TI_GO_CRSL_DALY_OPER`)은 `ALTMNT_YMD` 기준일 ±1일만 읽는다.
- 운항 조정은 국제선 출발 GREATEST(예약-환승,0) 몫만 늘린다. 조회와 발행의 필터를 맞춘다
  (발행 INSERT 의 ROW_NUMBER 는 위 PK 보호용이고 조회에는 두지 않는다, 2026-11-04).
  기준 여객수는 FS001 값이고, 늘리는 몫만 조회 화면과 같은 예약 기준이다.
  비율은 편의 시간대 `SUBSTR(NVL(TRIM(PREDC_HM), SCHDL_HM), 1, 2)` 로 찾는다(2026-11-02). 조회 집계와 발행이
  같은 식이어야 화면에서 바꾼 시간대의 편이 바뀐다. 결과 여객수는 `GREATEST(…, 0)` — 실탑승 입력 편은
  감소 조정이 음수를 만들 수 있다. 운항편 수는 조정하지 않는다(화면 운항편 차트도 배수를 걸지 않는다).
- 운항 원천 `GOOWN.TN_GO_GD_DATA` 의 `ARCFT_USE_SE_CD` 는 CAST 발행(`CastApiMapper`)과 화면 조회 모든 SQL 에서
  `IN ('0', '1')` 이다(2026-11-04). 한 곳만 `'0'` 으로 좁히면 발행과 조회의 대상 편이 갈린다.
- 요약보기 운항편 · 여객 조회 `CastDsbdMapper.retrieveFltSmry`(헤더 · 터미널 패널 · 요약 구간 · 맵 요약)와
  `CastFltPsgMapper.retrieveFltPsgHourList`(시간대별 차트 · 사용자 시뮬레이션 운항)는 대상 편 조건(P01~P03 · 좌석수 > 0 ·
  `FRY_YN` · `LCRFT_YN` = `'N'` · `SCHDL_HM` NOT NULL 등)과 편별 `GREATEST(예약-환승,0)` 을 같게 둔다 (2026-11-04).
  원천이 편 키(`ARR_DEP_SE_CD` · `FLTNM` · `GD_SE_YMD` · `SCHDL_HM`) 유일을 보장하므로 두 조회는 중복 제거 `ROW_NUMBER` 를 두지 않는다. 정각 1시간 요약 구간(Prime Time 현재 / +1시간 / +2시간)이 차트의 그 시 막대와 같아야 하므로 한쪽 조건을 바꾸면
  다른 쪽도 함께 바꾼다. 목업도 같은 곡선(`toHourlyFlt`)을 쓰며 `npm run verify:dsbd` 가 대조한다.
- 사용자 DepartureGate는 운영 Y 출국장 × 운영구간 × `001` 조합(East/West·SD·FR)마다 1행이다 (2026-10-20,
  [계획](docs/plans/2026-10-20-user-smlt-dptgt-lane-chkn-type.md)). 레인은 스마트패스 = FR `Y`, 일반 = FR `N` 그룹 안에서
  `001` 레인 비율로 나눈다(내림 후 잔여는 소수부 큰 순). `001` 조합이 없는 운영 Y 출국장은 발행 전에 실패한다.
  운영자료 기본 레인 수도 출국장별 `001` FR 그룹 합계다. 시각은 ATRB의 OPER_BGNG_HM·OPER_END_HM
  (HHMM, 24시는 2359)에 싣는다. 이 칸이 빈 행(일일 001)만 운영계 출국장 운영시간을 조인한다.
  sideDoor·facialRecognition은 NVL(' ')로 감싸 배열 길이를 맞춘다.
- 사용자 CA의 `CHKN_TYPE_CD`는 일일 CA001과 같은 `'C'`(항공사 기준)다. `'M'`이면 CAST가 편명 기준 배정으로 읽어
  처리 인원이 0이 된다.
- SecurityControl은 일일·사용자 모두 시각 없이 수량만 보낸다. 사용자는 운영 Y·scshCntom > 0 출국장마다 1행.
  그 행 집합이 001(`TMNL_ID` · `FCLT_SE_CD` · `GATE_NO` · `FCLTY_CNT`, 행 수 포함)과 같으면 001 을 참조한다.
  001 의 `FCLTY_CNT = 0` 행은 비교에서 뺀다 — 사용자 행은 0대를 만들지 않아 이 행이 있으면 항상 '다름'이 된다(2026-11-25 실DB 확인).
- 사용자가 편집하지 않는 모델(ICN001)·원천 PS·서비스시간·체크인유형·출국심사·입국/환승보안 원천·리포팅은
  일일과 같은 001 원천이다. 원천 PS는 `CastPropertySetRenderer`, 나머지는 `CastUserSnapshotServiceImpl` 상수다(2026-10-16 INPUT_BASE 제거). 실행 등록 시
  리소스를 미리 렌더해 검사하지 않으므로 원천 누락은 CAST 단계에서 드러난다.
  운영자료가 없는 것과 사용자가 저장한 미운영 조건을 구분한다.

### 11.4 결과·상태·공개 조회

- 현재상태는 사용자별 비공개, 권한 있는 실행이력·결과·확정 조건 조회는 공개다.
  mode=view&smltId=...는 현재상태가 아닌 실행 당시 JSON을 읽는다.
- 사용자 결과는 FS 번호 후보가 유일해야 하며, 확인 가능한 WI 식별자와 모델·입력 리소스를 대조한다.
  모호하거나 다른 입력이면 최신 요청에 임의 연결하지 않는다. 사용자 결과에 새 ID를 발급하지 않는다.
  일자는 대조하지 않는다 — `StartTime` 은 CAST 실행 시각이고, FS 가 요청 일자로 발행돼 리소스 대조로 충분하다.
  STNG.EXCN_YMD 는 요청의 EXCN_YMD 를 쓴다. CAST 가 CA 를 `""` 로 보내므로 CA 는 값이 올 때만 대조하고
  STNG 에는 요청의 CA 를 기록한다. 리소스 ID 는 대소문자를 구분하지 않는다 (2026-10-19).
  CAST 는 PropertySet 참조값을 그대로 돌려보내는데, PS 가 `CheckInCounterServiceTime001` 로 발행해 목록 ID(`CheckinCounterServiceTime001`)와
  달랐다. 2026-11-22 에 PS 참조값을 `CheckinCounterServiceTime` 으로 맞췄다. pName `CheckInCounterServiceTimeResourceID` 는 CAST 이름이라 그대로다.
- STNG 의 `PLAN_BGNG_DT`·`PLAN_END_DT` 는 CAST `StartTime`·`StopTime`(실제 수행 시각), `SMLT_BGNG_DT`·`SMLT_END_DT` 는
  시뮬레이션 속 시각(대상일 전날 12시~)이다. 모니터링의 시작·종료·소요시간과 일일 기간 필터는 `PLAN_*` 를 읽는다 (2026-10-19).
- 일일(Auto)은 Run 하나에 모델 결과 1건이라 결과마다 새 공통 ID를 받는다(2026-10-16 RESULT_GROUP·
  CAST_CONTRACT 제거). 다중 모델을 도입하면 STNG의 SMLT_TYPE·EXCN_ID(RunID)·계획/실제 시각·FS로 묶는다.
- 원문은 REQUIRES_NEW 수신함에 먼저 보존한다. 파싱·매칭·저장 실패 이유도 남긴다.
  CAST는 결과를 재전송하지 않는다. RESULT_IDENTITY와 원천 식별키·payload hash 비교를 제거했다.
  동일 실행·모델의 결과가 STNG에 있으면 내용 비교 없이 실패 처리한다.
- 결과 저장·이력·요청 완료는 같은 트랜잭션이다. 사용자 실행은 Failed이면 FAILED, STNG 결과가
  있으면 DONE, 나머지는 RUNNING이다. Finished 통보만으로 결과 없는 실행을 완료시키지 않는다.
- 상태는 이전 상태 조건의 CAS UPDATE다. CAST는 결과 저장 성공 응답 후 Finished를 통보한다.
  정상 비어 있지 않은 상태 목록을 기준으로 목록에 없는 요청은 DB 상태와 관계없이 삭제한다.
  빈 목록·잘못된 형식·파싱 실패 시에는 삭제하지 않는다.
  삭제된 요청은 모니터링 목록·집계·상세에서 제외하고 해당 사용자 PS의 목록 제공·재조회를 종료한다.
  STNG·결과 상세·발행 원천은 보존하며, 요청 삭제만으로 리소스 번호를 회수하지 않는다.
  활성 요청 부분 유니크 제약과 추가 실행 차단을 사용하지 않는다.
- LISTAGG의 NULL 누락을 막는 NVL(' ')과 모든 컬럼의 동일 정렬 순서를 유지한다.

### 11.5 적용 전 확인할 사항

참조 DDL은 사진 판독본이다. java/ddl/2026-10-11-user-smlt-preflight.sql로 실스키마·인덱스·코드·ID를 대조한다.
이전 2026-08-27-user-smlt-alter.sql을 새 환경에 순서대로 적용하지 않는다.
기존 stage→executions→input-base-seed→verify→cutover는 과거 절차다. 현재 executions 파일은 손상되어
그대로 실행할 수 없다. 이미 cutover가 완료된 DB는 2026-10-16-remove-smlt-master.sql로 전환한다.
신규 DB는 최신 cast-ddl.sql을 기준으로 생성하며 적용·복구 상세는 docs/user-smlt-master-redesign.md를 따른다.
stage는 전송 7쌍의 002~999 행을 *_LGC로 백업하고 RSRC_FS 시작점을 기존 요청의 최대 FS 번호로 둔다.
원본·대응표·미확정 사유를 보존하고, 모든 미확정 건과 별도 환경 검증을 해결하기 전 cutover하지 않는다.

실연계 검증 대상: 키오스크 기기 ID 4자리 제약 (GO FS 부속 NULL 컬럼·아일랜드 추출은 2026-10-19 결과 대조로 확인·수정),
EMI/IMMI 컬럼 의미, PS5xx 리소스 왕복(사용자 PS 안의 001 입국심사/환승보안 · 보안검색 참조 포함)과 리소스 목록 대조 여부,
결과 묶음 키·전체 완료 단위, 실제 시각/대상일자 의미다.
Java 실제 빌드·Oracle 이관·CAST 통합 검증은 실제 백엔드/검증 DB에서 수행한다.

---

## 12. 화면 접근 권한

권한은 `CAOWN.TN_CA_ROLE` · `CAOWN.TN_CA_USER_ROLE` 의 PM 롤 6종(`PMR0001`~`PMR0006`)으로
가른다. **롤 ID 값은 운영 계정 체계가 정한 것이라 바꾸지 않는다.**

| 화면 / 정보 | `PMR0001`<br>기본 | `PMR0002`<br>통합운영센터 | `PMR0003`<br>운영기획 | `PMR0004`<br>매출조회 | `PMR0005`<br>예측관련 | `PMR0006`<br>시스템 관리 |
|---|:--:|:--:|:--:|:--:|:--:|:--:|
| 일일 시뮬레이션 4화면 | – | ✓ | ✓ | ✓ | ✓ | ✓ |
| 사용자 시뮬레이션 | – | ✓ | ✓ | ✓ | ✓ | ✓ |
| 시뮬레이션 모니터링 | – | ✓ | ✓ | ✓ | ✓ | ✓ |
| 시설물 매핑 | – | ✓ | ✓ | – | – | ✓ |
| Cast 설정 | – | – | – | – | – | ✓ |
| 아일랜드 매출 정보 | – | – | – | ✓ | – | – |

- **롤은 합집합**이다. 한 사용자가 여러 롤을 갖는다(운영의 `PM001` = `PMR0001`+`PMR0005`+`PMR0006`).
  `PMR0001` 은 아무 화면도 더하지 않아 단독으로는 접근 가능한 화면이 0개다.
- 접근 가능한 화면 안에서는 **저장·실행을 포함한 모든 기능을 쓴다.** 읽기전용 롤은 없다.
- 매출은 `PMR0006` 도 못 본다 — `PMR0004` 단독 조건이다.

**정책의 단일 원본은 `react/src/modules/pm/auth/access.ts`** 다. 경로 → 허용 롤 맵(`PATH_ROLES`)
하나를 LNB 필터(`filterNavItems`)와 라우트 가드(`AccessGuard`)가 같이 읽는다. `PATH_ROLES` 에
없는 경로는 **기본 거부**이므로 라우트를 추가하면 여기에도 넣어야 한다.

- 서버는 `UserDto.roleIdList` 로 **롤 ID 원본만** 내려준다. 메뉴·경로는 화면 개념이라 서버가 모른다.
- 롤이 하나도 없는 사용자는 오류가 아니다. `roleIdList: []` 를 정상 응답으로 받고 화면이
  `NoAccess` 를 그린다.
- **매출은 화면에서 감추는 게 아니라 서버가 응답에서 뺀다.** `CastSmryDtlServiceImpl.getChknInfoList()`
  가 `PmRole.SALES` 를 확인해 `MapChknInfoDto.sales` 를 null 로 내리고, 화면은 `sales == null`
  만 본다 — 같은 규칙이 두 곳에 중복되지 않는다.
- 매출 외 다른 API 에는 서버 권한 검사가 없다. 프론트 차단은 URL 직접 입력으로 우회된다.
  전 컨트롤러 강제가 필요해지면 `PmRole` + `UserService.retrieveRoleIdList` 를 재사용한다.
- 목업에서 롤별 화면을 보려면 `api/pm/mock/common.mock.ts` 의 `MOCK_ROLE_ID_LIST` 를 바꾼다.
  `map.mock.ts` 도 같은 상수를 읽어 매출을 비운다.

---

## 13. 체크인 아일랜드 공용 Queue

**부스별 결과는 계산 원천으로만 쓰고, 업무 API·화면에는 아일랜드 단위 공용 `Queue` 하나만 내보낸다**
(2026-09-04, `docs/plans/2026-09-04-checkin-common-queue.md`). 대시보드 체크인 카드 · 터미널맵
체크인 마커/팝업 · 체크인 상세가 **같은 계산 결과를 나눠 쓴다** — 같은 `smltId` · 터미널 · `hhmm`
에서 세 화면의 혼잡등급 · 평균 대기시간(`cgnWtngSec`) · 추천이 어긋나면 그건 버그다.

| 무엇 | 어디 |
|---|---|
| 원천 조회 (30분으로 자르지 않은 부스별 결과) | `CastChknMapper#retrieveChknQueueRawList` |
| 구간 조립 · 배정 부스 · 로그 | `CastChknQueueServiceImpl` |
| 상태 없는 계산기 (FIFO 코호트) | `domains/chkn/ChknQueueCalculator` |
| 분 단위 궤적 · 30분/1시간 롤업 | `domains/chkn/ChknQueueSeries` |
| 슬롯 조회 · 1분 경로 지표(차트 · KPI) | `domains/chkn/ChknQueueDay` |
| 혼잡등급 기준정보 (대시보드 공용) | `domains/CgnGradeScale` + `CastCgnGradeService` |

- **Queue 대상은 유인 카운터 `CC` 뿐이다.** `CK`(셀프체크인) · `SBD`(셀프백드롭)는 자원 정보로만
  남고 Queue·혼잡·추천 계산에서 빠진다.
- 요약보기 시간대별 CHKN 차트도 `CC` 공용 Queue 만 쓴다. 2026-10-15 에 더했던 아일랜드별 SBD 기기 대기는
  2026-11-02 에 뺐고, Xovis 쪽도 `-SBD` 줄을 뺀다
  ([이전 구현 계획](docs/plans/2026-10-15-dsbd-chkn-chart-island-queue.md)).
- 산식은 `wtngEndPsgCnt[t] - wtngEndPsgCnt[t-1] + intvPrcsPsgCnt[t]` 로 유입을 역산해 1분 단위
  FIFO 로 흘린다. **`QueueLength_Current` 는 부스별 독립 값이고 `FinishedClients_Abs` 는 누적이
  아니라 구간 처리인원**이라는 두 전제가 깨지면 산식 전체가 무너진다.
- 처리시간 fallback 순서는 **원천 → 같은 아일랜드 최근 60분 가중평균 → 터미널 CC 가중평균 →
  관측 처리량**이고, 모두 없으면 처리용량 0 + 로그다. 소수 처리용량은 버리지 않고 다음 분으로
  이월해 **반복 실행이 같은 결과**를 낸다.
- **처리용량의 부스 수는 CAST 활성 부스**(구간 안에 대기 또는 처리가 있던 CC 부스)다 (2026-11-11). 이전에는 `max(배정 부스, 활성 부스)` 였다.
  CAST 는 항공사 부스에만 줄을 세워 배정 부스 상당수가 노는데, 배정 부스로 아일랜드 한 줄을 처리하면 Queue 가 0 으로 비워진다
  (사용자 CA 는 아일랜드 운영시간 내내 전 부스를 열어 특히 크다). 배정 부스(STNG CA 리소스)는 마지막 결과 뒤 꼬리 구간과 결과 전 분의
  운영 대수에만 쓴다. 운영 대수(`oprCnt` · `oprBoothCnt`)와 추천의 현재 운영 수량도 이 활성 부스다.
  이전 기준으로 저장된 CHKN 10분 결과는 `java/ddl/2026-11-11-fclt-wtng-rslt-chkn-recalc.sql` 로 지운다(배포 후 실행).
- **혼잡등급 220 명 같은 하드코딩 fallback 을 두지 않는다.** 기준정보(`TN_PM_PSG_PRCS_GRD`)가
  없거나 겹치면 조회 실패로 떨어뜨린다. 인원 기준 판정(`CongestionStatus.ofWtngPsgCnt`)은 2026-10-24 에 없앴다.
- 추천 `reqCnt` 는 추가 수량이 아니라 **현재 운영분을 포함한 총 소요 부스 수**다. 2026-10-17 부터
  `FcltWtngDay.recommendOf` 는 혼잡해소 팝업 기본값과 같은 공용 평가기 `domains/wtng/FcltQueueClearance`
  (목표 30분, §14)를 쓴다 ([계획](docs/plans/2026-10-17-fclt-card-domain-queue.md)). λ·μ·Q0·s 는
  평가시각 직전 10분 `[hhmm−10, hhmm)`(2026-11-03, 이전 30분)에서 뽑고 **그 유입이 그대로 이어진다고 가정**한다 — 곧 몰려올 피크를
  미리 반영하지 못한다. **2026-11-08 부터 λ 만 기준시각부터 1시간 CAST 유입 평균으로 바꿨다 (§14)** — 1시간 안의 피크는 평균으로 녹는다. `cgnClearMin` 은 추천 수량을 적용했을 때 평가시각부터 처리 여객 평균 대기시간이
  NORMAL 상한 미만이 되는 분(1분 해상도)이다.
  **2026-11-15 부터 예측 유입은 10분 CAST 결과를 그대로 흘리고, 해소는 판정 구간 끝까지 기준 미만이 유지되기 시작하는 분이다 (§14).**
- **요약보기 카드 · 맵형태보기 · 체크인 상세의 `reqCnt` · `cgnClearMin` 도 같은 조건에서 같아야 한다.**
  카드는 `clearanceOf` 를, 맵 · 상세는 `recommendOf` 를 부르지만 내부 계산은 하나다.
- 처리시간이 없어(`UNAVAILABLE`) 산정할 수 없으면 `reqCnt` · `cgnClearMin` 을 **`null` 로 내려** 화면이
  `-` 로 그린다. 해소가 불가능(`UNREACHABLE`)하거나 하루를 넘는 해소도 `cgnClearMin = null` 이다.
  보유 부스보다 큰 소요량이 나와도 **자르거나 숨기지 않는다.**
- 마지막 결과 시각 뒤에는 **유입 0 인 꼬리 구간**을 붙여 남은 Queue 를 배정 부스로 흘려보낸다.
  이 구간을 빼면 마지막 Queue 가 24:00 까지 그대로 남아 미운영 시각에 대기인원이 서 있게 된다.
- 공용 `CastMapMapper#retrieveMapRsltDayList` 는 **고치지 않는다** — 출국장 등 다른 화면이 같이 쓴다.

### 13.1 혼잡등급 = 직전 10분 처리 여객 평균 대기시간 (2026-10-24 · 2026-11-03)

[계획](docs/plans/2026-10-24-cgn-grade-wait-time-impact.md). 체크인(CC 공용 Queue)·출국장(LGT) 모두 같은 규칙이다.
출국장 기준은 2026-11-01 에 SC+SR 에서 LGT 로 바꿨다 ([계획](docs/plans/2026-11-01-dep-lgt-basis.md)). SC+SR 은 보안검색대 추천 · 해소에만 쓴다(§14).
아래가 이 절의 옛 '대기인원 상한 · 다음 30분 슬롯' 설명을 대체한다.
관측구간은 2026-11-03 에 30분에서 **10분(평가시각 스냅샷 한 행)** 으로 줄였다 ([계획](docs/plans/2026-11-03-cgn-window-10min.md)).
등급 · 해소 판정 · 추천의 λ·μ·Q0·s 가 같은 상수 `QueueWaitWindow.WINDOW_MIN` 하나를 따른다 — 등급만 따로 바꾸지 않는다.

- **평가시각 t = 화면의 `hhmm`**, 판정값 W(t) = `[t−10분, t)` 처리 여객의 처리인원 가중평균 대기시간(초, 소수 원값).
  10:10 이면 10:00~10:10 행 하나다(`WTNG_PSEC_SUM / PRCS_PSG_CNT`). 요약정보 '평균 대기시간'(`FcltWtngIntrvl`)과 같은 정의다.
  표시용으로 반올림한 값을 판정·정렬에 쓰지 않는다.
- 기준표 `TN_PM_PSG_PRCS_GRD`(체크인 `02` · 출국장 `04`)는 **정수 분**이다. `CgnGradeScale` 이 한 곳에서
  `[MIN×60, (MAX+1)×60)` 초 구간으로 바꾼다 — 19분 59.5초는 FREE, 20분은 NORMAL. 4등급 · 연속 · 0 시작을 검증하고
  어긋나면 조회 실패다. 20/40/60 같은 경계를 코드에 다시 쓰지 않는다. 적용 SQL: `java/ddl/2026-10-24-psg-prcs-grd-wait-minute.sql`.
- **산정 불가 = `cgnStatus: null`** (중립 회색). 처리 여객 0명, 10분 중 결과가 빈 분, 하루 첫 10분에 전날 결과가 없음,
  출국장 원천 대기시간 NULL, 기준 범위(9999분) 초과. FREE/NORMAL 로 메우지 않고 enum 에 값을 더하지 않는다.
  화면은 `toLevelKey`/`toLevelLabel`(`modules/pm/types/map.types.ts`)로 `*--unknown` 중립 클래스를 그린다.
- 대표 등급(알림 단계 · 터미널 패널 색)은 산정 가능한 시설 중 최고 심각도, 전부 불가면 null 이다.
  카드 · 알림 순서는 W 내림차순(불가는 뒤로, 같으면 대기인원 내림차순 → 코드). PRIME TIME 은 기존 대기인원 피크 그대로다.
- **맵형태보기 · 출국장 · 체크인 상세의 지표 4종(`stat`)과 차트는 여전히 슬롯 `[hhmm, hhmm+30)` 값이다.**
  요약보기 상단(요약정보 · 피크 · 시간대별 차트)은 이와 별개로 10분 결과 스냅샷이다. 등급 · `cgnWtngSec` · 추천만 평가시각 기준이라
  맵/상세 팝업의 대기인원(슬롯 끝)과 요약보기 카드의 대기열(평가시각 t)은 30분 차이가 난다.
- 체크인 FIFO 는 전날 결과가 있으면 그 시각부터 계산한다(`ChknQueueSeries.originMinute` ≤ 0). 그래서 자정의 대기열을
  이어 받는다. 관측 여부는 터미널 CC 결과 시각과 최소 결과 간격으로 정한다 — 마지막 결과 뒤 꼬리 구간은 미관측이다.
- 출국장은 `DepQueueDay`(`FcltType.DEP` = LGT, `FcltType.SC` = SC/SR 하루치)를 `DepWtngSecBuilder` 가 10분 통계로 바꾸고 `FcltWtngDay` 가 평가한다. 결과 시각은
  구간 끝으로 보고 10분 구간 양 끝 시각이 터미널에 있어야 관측이라 `t−10, t` 두 시각이 모두 있어야 한다. 대기시간은 `SUM(AVG_WTNG_HR × TRNST_PSG_CNT)` 로 받는다
  (`retrieveRsltByUnitList.WTNG_SEC_SUM`).
- 체크인도 결과 시각 = 구간 끝이다 (2026-11-02, CAST 확인). 결과 시각 m 은 `[직전 결과 시각, m)`, 첫 결과는 `[m−10, m)` 이고
  계산 시작 분은 `CastChknQueueService.originMinuteOf` 하나가 정한다(보완 계산 · 저장 완전성 검사 공용). 그 전에 저장된 `CHKN` 10분 결과는
  구간 시작 해석이라 다시 쓰지 않고 지운다.

---

## 14. 시설 카드 혼잡해소 시나리오 팝업

요약보기 체크인카운터·출국장 카드의 `+` 는 상세 화면 이동이 아니라 **중앙 팝업**을 연다
(2026-10-13, `docs/plans/2026-10-13-fclt-card-queue-popup.md`). 운영 검토용이며 저장·CAST 실행은 없다.

| 무엇 | 어디 |
|---|---|
| 정책 · 응답 조립 | `CastFcltQueueScenarioServiceImpl` |
| 공용 평가기 (카드 · 팝업 · 체크인 추천) | `domains/wtng/FcltQueueClearance` (계산은 `domains/queue` 클래스만 호출) |
| 원천 어댑터 | `FcltWtngDay.sourceOf` (체크인 · 출국장 공통, 10분 통계 기준) |
| 팝업 · 요청 경쟁 처리 | `dashboard/components/FcltQueueScenarioModal.tsx` · `hooks/useFcltQueueScenario.ts` |
| 일반 Dialog (포커스 트랩 · 복귀) | `components/ui/dialog.tsx` (`@radix-ui/react-dialog`) |

- **팝업은 수량별 해소시간 막대 차트 한 화면이다** (2026-11-15, 이전 '수량 조정 / 목표 해소시간' 두 탭을 대체). 목표 시간 스테퍼만 서버를 부르고
  (TIME 모드, `cntClearList` 로 전 수량을 한 번에 받는다) 막대 선택은 서버를 부르지 않는다. 화면은 COUNT 모드를 더 이상 부르지 않지만 API 는 남아 있다.
  막대 색은 `goalMetYn`(추천과 같은 판정)이다. 지속 해소 판정(아래) 뒤로는 목표선 아래인 막대가 회색이 되는 경우가 없다.
  막대를 고르면 그 수량의 시간축 차트가 나온다 — 위 칸은 10분 간격 평균 대기 + 해소 기준 점선 + 목표 시각, 아래 칸은 10분 유입이다.
  단위가 달라 두 칸으로 나누고 이중 축을 쓰지 않는다. 막대가 15개를 넘으면 현재 · 추천 수량 주변만 보인다(`view.ts` `toVisibleBars`).
  λ·μ·대기확률·새로 줄 서면 대기 등은 접힌 '계산 근거' 안에만 있다.
- **혼잡해소 시간은 처리 여객 평균 대기시간 예측(`WaitAvgForecast`), 대기확률·이론 대기시간은 M/M/s 정상상태값**이다.
  둘을 같은 라벨로 보여주지 않는다. 2026-10-24 전의 '대기인원 Q* 까지 유입/처리 차이 계산'은 대체됐다.
- 예측: 수량 s 를 평가시각 t 부터 적용하고 미래 시각 u 의 `[u−10, u)` 처리 여객 평균을 낸다. 창의 t 이전은 실제 처리 이력,
  이후는 1분 유체 FIFO 예측이다. 남은 대기자의 대기시간은 t 에서 0 으로 되돌리지 않는다(체크인은 FIFO 재구성,
  출국장은 10분 보존식 유입을 분 단위로 나눈 근사로 도착 시각을 얻는다).
  **해소는 지속 해소다 (2026-11-15).** 판정 구간 `[t, t+J]`(J = `WaitAvgForecast.JUDGE_MIN` 60분, 목표가 더 길면 목표 시간 · `clearJudgeMin`) 안에서
  W(u) < `normalUpperExclusiveSec` 가 된 뒤 J 까지 다시 기준 이상이 되지 않는 첫 u 다. 처리 여객이 없는 분은 대기열이 비었을 때만 해소 상태로 본다.
  **t+J 의 예측 대기인원이 t 보다 많으면(반올림 인원 비교) 해소가 아니다** — 평균 대기는 줄이 길어지는 동안에도 잠시 기준 아래일 수 있어
  60분 창만 보면 처리능력이 유입보다 훨씬 작은 수량도 통과한다(목업 T1 D: 유입 약 950명/시간에 부스 6개가 추천됐다).
  그런 u 가 없으면 `UNREACHABLE`(잠깐 내려갔다 다시 오르는 수량 포함)이고, 원천 결손은 `UNAVAILABLE` 이다. 예전의 '처음 미만이 되는 시각 · 24시간 탐색'은 대체됐다.
  카드의 현재 운영 · 추천 해소 시각도 같은 판정이다(목표 30분 → J = 60분).
- '새로 줄 서면 대기'(`FcltQueueClearDto.nextWtngSec`, 2026-10-14)는 `(Q0+1)/(s·μ)` 다. Q0 를 반영하고 λ 와 무관해
  ρ ≥ 1 에서도 나온다. 정상상태 이론 대기와 다른 값이며, Q0 = 0 이면 0, 운영 0개면 `UNREACHABLE` 이다.
- λ·μ·Q0·s 는 **카드와 같은 관측구간 `[hhmm−10, hhmm)`** 에서 뽑고, 계산 기준시각(`baseDt`)은 평가시각 `hhmm`(Q0 스냅샷)이다
  (2026-11-03. 2026-10-24 ~ 11-02 는 `[hhmm−30, hhmm)`, 그 전에는 `[hhmm, hhmm+30)` · 슬롯 끝). 화면은 기준시각에 30분을 더하지 않는다.
  10분 표본이라 유입·처리율과 추천 수량이 30분 때보다 출렁인다.
- 해소 기준은 혼잡등급 **NORMAL 상한의 배타적 초**(`normalUpperExclusiveSec`, 현재 2400초 = 40분 미만)다. 명 단위
  `targetQueueCnt` 는 환산 인원이 없어 `null` 이다. 기준정보가 없으면 실패로 내린다.
- 출국장 팝업은 **SC+SR 합산을 한 큐**(`FcltType.SC`)로 본다 (LGT 제외). 요청 `fcltType` 은 `'DEP'` 그대로이고 서버가 SC 결과를 읽는다.
  직렬·병렬 관계는 미검증이라 응답의 적용 가정에 싣는다. 팝업의 등급 · 평균 대기 · 대기인원도 보안검색대 값이라 제목이 '보안검색대'다.
- 추천 총수량은 **목표 시간 H 안에 지속 해소되는**(구간 끝 대기인원 조건 포함) 최소 s 다 (2026-11-15. 그 전에는 H 안 W < 목표 + 목표 시각 W 재확인 + `s·μ > λ` 안정 하한
  `floor(λ/μ)+1`). 유입이 시각마다 달라 하나의 λ 와 비교하는 안정 조건은 지속 해소 판정으로 대체했고, `stableMinCnt` 는 1시간 평균 λ 기준 참고값이다.
  후보마다 같은 시작 상태에서 따로 예측하고(단조성 가정 없음) 0 부터
  포화 수량(대기열 + 판정 구간 최대 분당 유입을 그 분에 다 처리하는 수량, 상한 100000)까지 훑는다. 포화 수량에서도 못 닿으면 `UNREACHABLE` 이다.
  `flowBasedReqCnt` 는 목표 인원이 없어 `null`, `stableAplyYn` 은 지속 조건 때문에 '목표 시간 안에 한 번 미만이 되는 최소 수량'보다 커졌을 때 Y 다.
  기존 `FacilityQueueCalculator.estimateClearTimeSec` · `estimateRequiredServerCnt`(인원 목표)는 의미를 바꾸지 않고 남겨 두었다.
- **카드는 팝업 첫 화면(TIME 모드 · 목표 30분)과 같은 계산이다** (2026-10-17,
  [계획](docs/plans/2026-10-17-fclt-card-domain-queue.md)). 같은 `smltId` · 터미널 · `hhmm` · 시설에서 카드의
  대기열/예상인원 = 팝업 `wtngPsgCnt`, 카드 `reqCnt` = 팝업 `recommend.reqCnt`, 카드 해소 시각 = 팝업
  `scenario.cgnClearDt` 의 시각이어야 한다. 카드는 **평가시각 직전 10분 기준**이며 CAST 의 앞으로 올 피크를 보지 않는다.
  카드 `cgnStatus` · `cgnWtngSec` 는 팝업 `cgnStatus` · `wtngAvgSec` 와 같다.
  체크인 카드 대기인원은 2026-11-11 부터 CAST 원값(§3)이라 팝업 `wtngPsgCnt`(공용 Queue Q0)와 다를 수 있다.
  **출국장은 예외다** (2026-11-01): 카드의 대기열 · `cgnStatus` · `cgnWtngSec` 는 LGT, 팝업은 보안검색대 큐라 다를 수 있다.
  `reqCnt` · 해소 시각 · 부하율은 출국장도 팝업과 같다. 카드 처리인원은 LGT 다 (2026-11-08). 카드 `totCnt` · `oprCnt` 는 팝업과 같은 보안검색대 수
  (시설 마스터 SC 수 · 실행 리소스 운영표)다. LGT 가 막혀 카드 위쪽은 혼잡인데 추천은 추가 0대인 조합은 의도된 결과로 둔다.
  - 카드 지표 줄은 3칸이다 (2026-11-08): 왼쪽 시간당 유입 · 처리 도넛 2개와 그 차이(대기열 증감), 가운데 추천, 오른쪽 현재 운영 수량 · 추천 수량의
    해소 시각. 유입 `hrlyArvlPsgCnt` 는 처리인원과 같은 구간 · 같은 큐(출국장은 LGT)의 보존식 유입이다. 두 도넛은 같은 눈금(카드 안 시설의
    유입 · 처리 중 최댓값 = 1)이고 안쪽 링은 각각의 활성 시설(운영 > 0 · 값 > 0, 2개 이상) 단순 평균이다. 현재 운영 해소
    `oprCgnClearTime` · `oprCgnClearMin` 은 팝업 COUNT 모드에 현재 운영 수량(`source.oprCnt`)을 넣은 결과와 같다. 운영 해소값이 없고 추천은
    있으면 화면이 '해소 불가'로 그린다(원천은 있으니 하루 안에 해소되지 않는 경우다). 아래 처리인원 링 · 혼잡해소 게이지 설명은 그 전 화면 기록이다
  - 2026-11-10 배치: 유입 도넛은 위쪽 현재 → +1시간 사이(`fclt-flow-link`)로 옮겼고 대기열 증감은 뺐다. 지표 줄은
    왼쪽 '현재'(운영 수량 · 부족 표시 · 처리 `hrlyPrcsPsgCnt` · 운영 해소) / 가운데 추천 / 오른쪽 '추천'(추천 수량 · 단축 배지 · `reqHrlyPrcsPsgCnt` · 추천 해소)이다.
    추천 도넛은 평균 링이 없고 눈금(최댓값)에 추천 처리인원도 넣는다. 왼쪽 처리는 CAST 결과, 오른쪽은 예측 모델 값이라 원천이 다르다.
    해소 시각 아래 타임라인 바는 지금 → +60분 축에 해소 지점을, 30분에 목표선을 그린다. 분은 표시 시각과 어긋나지 않게 두 칸 모두
    `HHmm − 평가시각`(자정 넘김 보정)으로 구한다. 추천이 더 빠르면 '추천' 칸 수량 아래에 'N분 단축'(현재가 해소 불가면 '해소 가능') 배지를 단다.
    유입 도넛은 흐름 카드 사이에 absolute 로 떠 있다(76px · 촘촘 60px)
  - **해소 예측 유입률 λ 는 기준시각부터 1시간 CAST 유입이다** (2026-11-08). `FcltWtngDay` 가 `[t, t+60)`(24시에서 자른다) 유입 합을
    `FcltQueueSource.fcstArvlPsgCnt` 로 싣고 `FcltQueueClearance` 가 시간당으로 바꿔 쓴다(`EXTERNAL_INPUT`). 그 구간 결과가 없을 때만
    관측구간 보존식으로 떨어진다. μ · Q0 · s 는 그대로 직전 10분이다. 공용 평가기라 카드 · 팝업 · 맵 · 체크인 상세의 추천 · 해소가 같이 바뀐다.
    **2026-11-15 부터 예측은 1시간 평균 하나 대신 10분 CAST 유입(`FcltWtngDay.arvlSecListOf` → `FcltQueueSource.fcstArvlSecList`)을 그 10분에 균등하게 나눠 흘린다.**
    마지막 결과 뒤 · 24시 이후는 유입 0 이다(체크인 꼬리 구간과 같다). 1시간 평균 λ 는 표시 · M/M/s 참고값과 결과 없음 판정(`fcstArvlPsgCnt == null` 이면
    관측구간 유입률 하나를 이어 쓰고 `arvlProfileYn = N`)에만 쓴다.
    출국장 해소는 보안검색대(SC) 큐 유입이라 카드 왼쪽 유입(LGT)과 숫자가 다를 수 있다
  - 카드 처리율 중앙 숫자는 요약정보 '시간당 처리인원'과 같은 정의인 `[hhmm, hhmm+60)` 처리인원 합이다 (24시에서 자른다, 2026-11-08.
    이전에는 관측구간 처리인원의 시간당 환산). 평가시각 직전 10분 기준인 추천 · 해소와 달리 앞으로 1시간 CAST 결과를 읽는다.
    요약정보가 아일랜드면 체크인 카드 합, 출국장 · 랜드사이드면 출국장 카드 합 = 요약정보 값이다. 단, 조회 시각에 결과가 없어 카드가 없는 시설(다음 1시간 안에 개장)은
    요약정보에만 들어가 카드 합이 작다. 링은 같은 카드 안 시설 중 최대 처리인원을 1 로 둔 비율이고,
    안쪽 링은 같은 눈금의 활성 시설(운영 > 0 · 처리인원 > 0, 2개 이상일 때만) 단순 평균이다 (2026-11-04, 화면 계산). 부하율 ρ(`hrlyPrcsRate`)는 화면이 읽지 않는다
  - 추천이 보유 수량을 넘으면 카드는 자르지 않고 **추천 수량 가정** 해소값을 그린다. 최대수 전량 배정 결과(`totScenario`)는 팝업에만 있다
  - 혼잡해소 게이지는 `max(30 − 해소분, 0) / 30`. 산정 불가 값은 그 칸만 `-`
- 원천 변경 감지용 버전(`contextVersion` · `ctxChgYn`)은 두지 않는다 (2026-10-17 제거). 매 요청이 원천을 다시 읽어 계산한다.

---

## 15. 체크인 · 출국장 10분 대기 결과

CAST 결과 수신 트랜잭션 안에서 실행 · 모델마다 `TN_PM_SMLT_FCLT_WTNG_RSLT`에 10분 기본 통계를 한 번 저장하고,
카드 · 맵 · 체크인 상세 · 혼잡해소 팝업 · 출국장 화면의 등급 · 추천 · 해소는 이 통계를 읽는 공통 평가
`domains/wtng/FcltWtngDay` 하나로 계산한다 ([설계 · 구현](docs/plans/2026-10-24-fclt-wtng-rslt-db-design.md) §12 · §14).

`TN_PM_SMLT_FCLT_WTNG_RSLT` 는 2026-10-26 컬럼을 줄였다. 시작 대기 · 도착은 앞 행 종료 대기로 도출하고 관측은 `OBSRVN_YN` 만 둔다 ([계획](docs/plans/2026-10-26-fclt-wtng-rslt-slim.md)).

2026-11-13 구간 키를 `SEC_BGNG_DT`에서 `SEC_END_DT`로 변경했다. 한 행은 `[SEC_END_DT−10분, SEC_END_DT)`이며,
원천 `SMLT_ACTL_DT`와 같은 구간 종료시각을 저장한다. 평가시각 t의 현재 결과는 `SEC_END_DT = t`,
앞으로의 `[t, u)` 집계는 종료시각 `(t, u]`를 읽는다. 수신 · 조회를 중지한 상태에서
`java/ddl/2026-11-13-fclt-wtng-rslt-sec-end.sql`로 기존 시각을 10분 이동하고 새 코드를 배포한다.

이 테이블의 데이터 수치 컬럼은 표본 수 `WTNG_NOCS` 만 `NUMBER(2,0)`, 나머지 11개는 `NUMBER(12,0)` 을 쓴다. `WTNG_PSEC_SUM` · `PRCS_PSEC_SUM` 은 정수 초 합계다. 저장 · 조회 경계에서 소수 합계와 12자리 범위 초과를 거부하며, 평균 · 1분 분배의 소수 계산은 유지한다.

- `FCLT_TYPE_CD` 는 `CHKN`(CC 공용 Queue) · `DEP`(LGT) · `SC`(SC+SR) 세 가지다 (2026-11-01). 2026-11-01 전 `DEP` 행은 SC+SR 이라
  `java/ddl/2026-11-01-fclt-wtng-rslt-dep-lgt.sql` 로 `SC` 로 옮긴다. 이 스크립트는 새 코드 배포 **전에** 실행한다 — 제약이 `SC` 를 막으면 결과 수신이 롤백된다.
  과거 결과의 `DEP`(LGT) 는 아래 보완 계산으로 채운다.
- 저장 결과가 없거나 기대 시설 · 범위를 채우지 못하면 응답에서만 Java로 계산해 같은 10분 구조로 평가한다. 보완 결과는 저장하지 않는다.
- 등급 문자열 · 추천 · 해소는 저장하지 않는다. 혼잡등급 기준표는 조회 시점 값이다.
- 같은 ID를 다시 산출하거나 저장 행을 지우는 경로, 계산 상태 테이블은 두지 않는다. 중복 삽입은 PK로 거부한다.
- 체크인 배정 부스는 운영표 직접 조회가 아니라 STNG CA 리소스(`retrieveChknBoothOperList`)를 분 단위로 읽는다.
- 요약보기 시간대별 차트 · PRIME TIME과 체크인 상세의 일일 KPI · 슬롯 지표는 기존 1분 경로를 유지한다.
- 공통 평가는 10분 경계 시각만 받는다. 조회 API는 경계가 아닌 `hhmm`을 조건 오류로 거절한다.
- 패키지 방향: `chkn` · `dsbd` → `wtng` → (루트) → `queue`. `wtng` 는 원천 계산 패키지를 참조하지 않는다
  ([계획](docs/plans/2026-10-25-domains-package-dependency.md)).

---

## 16. 보안약점 재발 방지 (Sparrow SAST)

2026-11-10 Sparrow SAST 진단(행안부 보안약점 2021, 결과는 `보안점검결과/`)에서 138건이 나왔다.
**지적 건은 소명(오탐 처리) 없이 전부 코드로 조치한다.** 검출은 값의 출처가 아니라 코드 형태로 정해지므로,
서버 상수 · enum 에서 온 안전한 값이라도 아래 금지 형태를 쓰지 않는다.
조치가 끝나기 전 기존 코드에 같은 형태가 남아 있어도 본보기로 삼지 않는다.

### 16.1 SQL 삽입 — 매퍼 XML 에 `${}` 금지

- 값 · 테이블명 · 컬럼명 · 정렬 · `<include>` 속성 어디에도 `${...}` 를 쓰지 않는다. 값은 `#{}` 로 받는다.
  `LIKE` 는 `'%' || #{keyword} || '%'` 로 잇는다.
- `<include>` 조각에 파라미터를 고르게 하려고 `<property name="ymdParam" …/>` + `#{${ymdParam}}` 를 쓰지 않는다.
  호출하는 statement 에서 `<bind name="fsYmd" value="baseYmd"/>` 로 같은 이름을 만들고 조각은 `#{fsYmd}` 를 읽는다.
- 시트 · 리소스마다 달라지는 테이블 · 컬럼 · 정렬은 `<choose>` 안의 리터럴로 쓴다. Java 에서 enum 으로 검증한 키를 넘기고,
  매퍼는 enum 값을 빠짐없이 `<when>` 으로 나열한다.

  ```xml
  <choose>
      <when test='sheet == "PSG_ATRB"'>PMOWN.TN_PM_SMLT_PSG_ATRB</when>
      <when test='sheet == "SHOW_UP_ATRB"'>PMOWN.TN_PM_SMLT_SHOW_UP_ATRB</when>
  </choose>
  ```

  `test` 의 문자열은 큰따옴표로 감싼다 — OGNL 은 `'A'` 같은 한 글자를 char 로 읽어 String 과 같지 않다고 본다.
- 점(`.`)으로 이어지는 스키마 · 별칭은 분기 리터럴 안에 같이 쓴다(`PMOWN.TN_…` · `A.INPT_VL`). `A.<include …/>` 처럼
  조각 앞에 두면 `A. INPT_VL` 로 렌더돼 동작하지 않는다. 별칭이 여럿이면 별칭별 조각을 둔다.
- 자가 점검: `rg -n '\$\{' --glob '*.xml' java/mapper` 가 주석 줄을 빼고 0건이어야 한다.

### 16.2 경로 조작 · 자원 삽입

- 파일 경로 · 파일명 · URL · 포트 같은 자원 식별자를 요청값으로 만들지 않는다. 요청값으로 조회한 DB 값도 외부 입력으로 본다.
- 파일 다운로드는 서버 ID 로 파일을 찾는다. 설정된 기준 디렉터리와 합친 경로를 `normalize()` 한 뒤
  기준 디렉터리 하위(`startsWith(baseDir)`)가 아니면 거부한다.
- 파일명은 경로 없이 이름만 받고 허용 문자(영문 · 숫자 · 한글 · `.` `_` `-`) 밖의 문자를 제거한다.
  후보가 정해진 식별자는 미리 정한 목록(enum · `switch`)에서 고른다.

### 16.3 HTTP 응답 분할

- 응답 헤더(`Content-Disposition` · `Set-Cookie` · `Location` …)에 외부 입력이나 그로부터 나온 값을 넣기 전에 `\r` · `\n` 을 제거한다.
- 다운로드 파일명 헤더는 문자열 연결(`"attachment; filename=\"" + name + "\""`) 대신
  `ContentDisposition.builder("attachment").filename(name, StandardCharsets.UTF_8).build().toString()` 으로 만든다.

### 16.4 XML 외부 개체 참조 (XXE)

`DocumentBuilderFactory` 는 아래 7개를 모두 설정한다. feature 3개만 켜고 attribute 2개를 빠뜨려도 검출된다.

```java
dbf.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
dbf.setFeature("http://xml.org/sax/features/external-general-entities", false);
dbf.setFeature("http://xml.org/sax/features/external-parameter-entities", false);
dbf.setAttribute(XMLConstants.ACCESS_EXTERNAL_DTD, "");
dbf.setAttribute(XMLConstants.ACCESS_EXTERNAL_SCHEMA, "");
dbf.setXIncludeAware(false);
dbf.setExpandEntityReferences(false);
```

- `SAXParserFactory` · `XMLInputFactory` · `TransformerFactory` · `SchemaFactory` 도 외부 DTD · 엔티티 접근을 막고 쓴다.
- 파서 생성 코드를 클래스마다 복사하지 않고 공용 메서드 한 곳에 둔다.

### 16.5 정수 오버플로우

- `int` 누적(`+=`) · 곱셈과 외부 입력 · DB 값을 쓰는 연산은 `Math.addExact` · `Math.multiplyExact` 또는 `long` 으로 한다.
  Mapper 가 돌려준 처리 건수를 반복문에서 더하는 코드(`cnt += mapper.update(…)`)도 검출됐다.
- 배열 · 컬렉션 크기로 쓰는 값은 음수 · 상한을 먼저 검사한다.

### 16.6 Null 역참조

- null 을 반환할 수 있는 호출은 결과를 지역 변수로 받아 검사한 뒤 쓴다. 호출 체인으로 바로 역참조하지 않는다.
  - 표준 라이브러리: `Map.get` · `TreeMap.firstEntry`/`lastEntry`/`floorEntry`/`ceilingEntry` · `NodeList.item` ·
    `Document.getDocumentElement` · `BufferedReader.readLine` · `File.listFiles`/`getParentFile` · `System.getProperty`
  - 자체 코드: Mapper 단건 조회, `orElse(null)` 로 끝나는 조회(`CastConfigSheet.fromSheetNm` 등)
  - `isEmpty()` 검사 뒤의 `map.lastEntry().getValue()` 도 검출된다. `Map.Entry` 를 받아 null 을 검사한다.
- 한 번 null 검사한 변수는 이후 역참조마다 검사하거나, 검사 지점에서 반환 · 예외로 흐름을 끊어 뒤에서는 null 이 아니게 한다.
- null 이 데이터 오류를 뜻하면 업무 예외를 던지고, 화면 표시값이면 null 그대로 내린다(§13 · §14 의 산정 불가).
  NPE 를 `catch` 해서 넘기지 않는다(§5).

### 16.7 자원 해제

- 스트림 · Reader · Writer · Connection 등 `AutoCloseable` 은 try-with-resources 로 연다.
  닫을 필요가 없는 `StringWriter` 를 감싼 `PrintWriter` 도 검출되므로 예외 없이 같은 형태로 쓴다.

### 16.8 예외 처리

- §5 의 PMD `AvoidCatchingGenericException` 규칙을 따른다. 발생 가능한 구체 예외를 나눠 잡고,
  예상하지 못한 예외는 삼키지 않고 상위로 전파한다.

### 16.9 세션 간 데이터 누출

- 싱글톤 빈(`@Controller` · `@Service` · `@Component` · `@Repository`)과 서블릿에 요청마다 바뀌는 값을 멤버 필드로 두지 않는다.
  필드는 `final` 주입 의존성과 불변 상수만 둔다.
- 요청 처리 중 메서드 사이에 나눌 상태는 지역 변수 · 파라미터 · 요청 단위 객체로 넘긴다.

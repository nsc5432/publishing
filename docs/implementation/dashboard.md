# 요약보기 구현

[요약정보 지표와 DTO 매핑](../dashboard-summary.md)에서 카테고리별 집계 원천을 확인한다. 시설 추천과 해소 예측은 [혼잡해소 시나리오](queue-clearance.md)를 함께 본다.

## 조회 시각과 피크

- `Dashboard.tsx`는 상단 요약용 `query`와 T1·T2별 `terminalQueries`를 관리한다. 진입과 날짜 변경 시 `defaultTime(avlTimes)`로 셋을 맞춘다. 같은 날짜의 재조회는 터미널별 시각을 유지하고 새 조건 객체를 전달한다.
- Prime Time은 터미널마다 자체 피크 시각으로 이동한다. 피크를 구하지 못한 터미널은 기존 시각을 유지하고, 양쪽 모두 없을 때 실패한다. 상단 요약을 다시 조회하지 않는다. 해당 터미널이 피크 시각일 때만 피크 문구를 그리고, 한 터미널이라도 피크 시각이면 Prime Time을 강조한다.
- `TerminalChart`에서 그리드를 클릭하면 가장 가까운 정각으로 해당 터미널만 조회한다. `onChartReady`에서 zrender 클릭을 받고 콜백은 ref로 최신 값을 읽는다. 10초마다 차트 `key`가 바뀌어 인스턴스가 교체된다. 선택한 시는 `markLine` 점선으로 표시한다.
- `.p-time-step`은 `stepHhmm`으로 10분씩 이동하며 00:00~23:50에서 멈춘다. 시설 팝업과 상세 화면 이동은 해당 터미널의 조회 시각을 사용한다.
- 피크는 정각 10분 결과 스냅샷 중 CC + LGT 대기인원 합이 가장 큰 시각이다. `PeakDto.avgWtngHr`는 그 구간의 처리인원 가중평균 대기시간(분), `prcsPsgCnt`는 처리인원이다. PSG·FLT 시간대별 차트도 `CastDsbdMapper.retrieveRsltHourSnapshotList`를 읽는다.
- `DsbdRsltDto.fltCnt`는 카테고리에 관계없이 시간당 운항편수를 담는다. FLT 카테고리의 `psgCnt`와 같으며 `toPrimeTime`도 운항편 피크에 `fltCnt`를 쓴다.

## 시설 카드 지표

- 체크인 카드 `wtngPsgCnt`와 CHKN 요약정보 `smryWtngPsgCnt`는 `retrieveChknRsltWtngMap`이 조회한 평가시각 `SMLT_ACTL_DT = hhmm`의 CC 부스 `WTNG_PSG_CNT` 아일랜드 합이다. 같은 원천을 사용해 체크인 + 출국장 = 랜드사이드가 성립한다. 등급·대기시간·추천·해소는 [공용 Queue](congestion.md)를 사용한다.
- 유입 `hrlyArvlPsgCnt`와 현재 처리 `hrlyPrcsPsgCnt`는 `[hhmm, hhmm+60)` 합이며 24시에서 자른다. 출국장에는 LGT를 쓴다. 유입은 `FcltWtngDay.arvlPsgCntOf`가 읽는 보존식 유입이다. 처리인원은 아일랜드 요약정보와 체크인 카드 합, 출국장·랜드사이드 요약정보와 출국장 카드 합이 같다. 조회 시각 결과가 없어서 카드에 표시되지 않는 시설은 요약에만 들어갈 수 있다.
- 카드 위쪽의 `fclt-flow-link`에 유입 도넛을 두고, 지표 줄에는 현재 운영 수량·처리·해소, 추천 수량, 추천 적용 시 처리·해소를 표시한다. `reqHrlyPrcsPsgCnt`는 `FcltQueueClearance.prcsPsgCntOf` → `WaitAvgForecast.forecastPrcsPsgCnt`가 계산한 같은 1시간의 예측 처리인원이다. 출국장 추천에는 SC를 쓴다.
- 도넛은 카드 안 유입·현재 처리·추천 처리의 최댓값을 같은 눈금으로 사용한다. 유입·현재 처리의 안쪽 링은 같은 지표의 활성 시설(운영 > 0, 값 > 0, 2개 이상)의 단순 평균이다. 추천 도넛에는 평균 링이 없다. `hrlyPrcsRate`는 화면이 읽지 않는다.
- 해소 타임라인은 현재부터 60분까지 그리고 30분에 목표선을 둔다. 표시 분은 해소 `HHmm`에서 평가시각을 빼고 자정 넘김을 보정한다. 현재 운영으로 해소할 수 없는데 추천 해소값이 있으면 현재 칸의 '해소 불가'와 추천 칸의 '해소 가능'을 표시한다. 현재보다 빨라지면 'N분 단축'을 표시한다.

## 화면 배치와 반응형

- `.wrap`과 `.body`의 `flex: 1` 연결이 끊기면 안쪽 높이가 `auto`로 풀려 하단 버튼이 밀린다. 공통 헤더 높이(`--pm-header-h`, 기본 58px, 높이 900px 이하 52px)와 본문 여백(`--pm-shell-top`)은 `common.css`에서 관리한다. 제목은 `pm-title`로 `PM 예측관리 <span>/ 화면명</span>` 형태를 쓴다.
- 폭 1350px 이상은 가로 2단으로 세로 스크롤 없이 그린다. 높이 1150px 미만이면 `useFitToViewport`가 `html[data-dsbd-fit]`, `--dsbd-fit`, `--dsbd-fit-h`를 설정하고 `.pm-shell` 전체를 `zoom`으로 줄인다. 1150px은 시설 처리 도넛의 기본 높이가 확보되는 기준이다. 축소 중 `--lost`는 0이고 헤더는 기본 높이를 쓴다. `body` 포털의 팝업에는 축소가 적용되지 않는다.
- 미디어쿼리는 `zoom`을 반영하지 않는다. 대시보드에 높이 기준 미디어쿼리를 더하면 축소 후 레이아웃과 엇갈릴 수 있다. 1350px~1599px는 실제 폭으로 촘촘 모드를 적용하고 도넛 기본 크기를 72px에서 58px로 줄인다.
- 폭 1350px 미만은 1단 스크롤로 전환한다. `--lost: 0`을 적용하고 `.body`·`.row--panels`의 `min-height`를 `auto`로 풀어 내용 높이를 전달한다. 상단 카드 배치·패널 내부 브레이크포인트는 `dashboard.css`의 반응형 절을 확인한다. 출발·도착 여객수 카드의 주요 경계는 1700px·1350px·830px이며 1350px 아래에는 2열 그리드를 적용한다.
- `.row--top`은 내용에 맞춰 커지도록 `min-height`를 쓴다. 시설 카드의 상단은 내용 높이를 쓰고 `.gauge-row`는 남은 높이(`flex: 1 1 0`, 최소 100px·촘촘 80px)를 받는다. 공간에 맞춰 `GaugeDonut`의 처리 도넛과 글자가 함께 줄고, 유입 도넛은 고정 크기(76px·촘촘 60px)다.

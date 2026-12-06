# 시설 카드와 혼잡해소 시나리오

요약보기 체크인·출국장 카드의 `+`는 운영 검토용 팝업을 연다. 조회만 하며 저장이나 CAST 실행이 없다. [시설 카드 표시](dashboard.md#시설-카드-지표)와 [등급·기준표](congestion.md#혼잡등급)를 함께 확인한다.

| 역할 | 구현 |
|---|---|
| 정책·응답 조립 | `CastFcltQueueScenarioAssembler` (`CastSmryService` 진입) |
| 공용 평가기 | `domains/wtng/FcltQueueClearance` → `domains/queue` 계산기 |
| 원천 어댑터 | `FcltWtngDay.sourceOf` |
| 팝업·조회 경쟁 처리 | `dashboard/components/FcltQueueScenarioModal.tsx` · `dashboard/hooks/useFcltQueueScenario.ts` |
| 포커스 트랩·복귀 | `components/ui/dialog.tsx` |

## 예측 입력

- 평가시각 `t = hhmm`가 `baseDt`다. 처리율 `μ`, 초기 대기 `Q0`, 현재 수량 `s`는 `[t−10, t)` 관측을 사용한다. `Q0`는 `t`의 스냅샷이며 화면은 `baseDt`에 30분을 더하지 않는다.
- 유입 예측은 `FcltWtngDay.arvlSecListOf` → `FcltQueueSource.fcstArvlSecList`의 10분 CAST 유입을 각 구간의 분에 균등하게 배분한다. 마지막 결과 뒤와 24시 이후에는 유입 0이다. `[t, t+60)` 유입 합의 시간당 `λ`는 표시 및 M/M/s 참고값이다. `fcstArvlPsgCnt == null`이면 관측구간 보존식의 유입률을 이어 쓰고 `arvlProfileYn = N`으로 응답한다.
- 수량을 `t`부터 적용하고 미래 시각 `u`의 `[u−10, u)` 처리 여객 평균 대기시간을 계산한다. `t` 이전은 실제 처리 이력, 이후는 1분 유체 FIFO 예측이다. 남아 있던 여객의 대기시간을 `t`에서 초기화하지 않는다. 체크인은 FIFO를 재구성하고, 출국장은 10분 보존식 유입을 분 단위로 나눠 도착 시각을 근사한다.
- 해소시간은 `WaitAvgForecast`, 대기확률과 이론 대기시간은 M/M/s 정상상태값이다. `nextWtngSec`는 새로 줄 서는 사람의 대기 `(Q0+1)/(s·μ)`다. `λ`와 무관해 `ρ ≥ 1`에서도 산정하며, 운영 0개면 `UNREACHABLE`, `Q0 = 0`이면 0으로 표시한다.

## 해소 판정과 추천 수량

- 해소 기준은 NORMAL 등급의 배타적 상한 `normalUpperExclusiveSec`다. 기준정보가 없으면 조회 실패다. 명 단위 `targetQueueCnt`에는 `null`을 내려준다.
- 판정 구간은 `[t, t+J]`, `J`는 60분(`WaitAvgForecast.JUDGE_MIN`)과 목표 시간 중 큰 값이다. 평균 대기시간이 기준 미만이 된 뒤 `t+J`까지 다시 기준 이상이 되지 않는 첫 분을 해소로 본다. 처리 여객이 없는 분은 대기열이 비었을 때만 해소로 본다. `t+J`의 대기인원이 `t`보다 많으면 해소로 보지 않는다. 이 비교는 반올림한 인원 기준이다.
- 지속 해소가 없으면 `UNREACHABLE`, 원천 결손이면 `UNAVAILABLE`이다. 목표 안에 같은 조건을 충족하는 최소 수량이 `reqCnt`다. 후보는 같은 시작 상태에서 따로 계산하며 0부터 포화 수량(대기열과 판정 구간 최대 분당 유입을 그 분에 전부 처리하는 수량, 상한 100000)까지 검사한다. 포화 수량에서도 조건을 달성하지 못하면 `UNREACHABLE`이다.
- `stableMinCnt`는 1시간 평균 `λ` 기준 참고값이다. 지속 조건으로 인해 목표 내 한 번만 기준을 밑도는 최소 수량보다 추천이 늘면 `stableAplyYn = Y`다. `flowBasedReqCnt`는 `null`이다. `FacilityQueueCalculator.estimateClearTimeSec`와 `estimateRequiredServerCnt`는 기존 인원 목표 계산을 유지한다.

## 카드와 팝업의 수치

- 같은 시뮬레이션·터미널·시각·시설에서 카드 추천 수량과 해소 시각은 TIME 모드 목표 30분의 `recommend.reqCnt`, `scenario.cgnClearDt`와 일치한다. 현재 운영 해소 `oprCgnClearTime`·`oprCgnClearMin`은 현재 운영 수량의 COUNT 평가와 같다. 이미 해소면 분은 0, 산정·해소 불가면 분은 `null`, 시각은 빈 문자열이다.
- 체크인 카드·팝업의 등급과 평균 대기시간은 공용 Queue 평가를 쓴다. 대기인원은 카드에 CAST CC 원값의 합, 팝업에 공용 Queue의 `Q0`를 표시한다.
- 출국장 카드의 대기인원·등급·평균 대기시간·현재 처리는 LGT 기준이다. 팝업의 요청 `fcltType`은 `DEP`이며 서버는 `FcltType.SC`(SC+SR을 한 큐로 합산)를 사용해 '보안검색대'로 표시한다. 직렬·병렬 관계가 검증되지 않아 응답의 적용 가정에 싣는다. 카드의 보유·운영 수량, 추천, 해소와 추천 처리인원은 보안검색대 기준이다. LGT가 혼잡해도 보안검색대 추가 수량이 0일 수 있다.
- 추천이 보유 수량을 넘으면 추천 가정을 그대로 표시한다. 보유 최대수 전량 배정 결과 `totScenario`는 팝업에서 제공한다. 산정 불가 값은 해당 칸을 `-`로 표시한다.

## 차트 요청과 응답

- 팝업은 초기 진입과 목표 스테퍼 변경 때 TIME 모드로 조회한다. `cntClearList`는 1부터 최대수까지 전달한다. 최대수를 모르면 현재·추천 수량 중 큰 값을 쓰고 목록은 최대 60개다. `goalMetYn`는 `FcltQueueClearance.goalMetOf` → `WaitAvgForecast.verify`로 추천과 같은 판정을 쓴다. 15개를 넘으면 `view.ts`의 `toVisibleBars`로 현재·추천 주변을 보여 준다.
- 막대 선택은 받아 둔 해당 수량의 `fcstList`(`fcstDt`, `fcstWtngSec`, `wtngPsgCnt`)를 사용한다. 위 차트는 10분 간격 평균 대기·해소 기준·목표 시각, 아래 차트는 `arvlList`(`secEndDt`, `arvlPsgCnt`)의 10분 유입이다. `clearJudgeMin`과 `arvlProfileYn`도 TIME 응답에 포함한다. `UNREACHABLE`은 판정 구간 끝 시각(`baseDt` + `clearJudgeMin`, 없으면 60분)으로 범례 'HH:mm까지 미해소', 막대 상세 'HH:mm까지 해소되지 않음'을 표시한다. `λ`, `μ`, 대기확률, 새로 줄 서면 대기 등은 '계산 근거'에 표시한다.
- COUNT API는 유지한다. 요청마다 원천을 다시 읽으므로 `contextVersion`·`ctxChgYn`은 사용하지 않는다.

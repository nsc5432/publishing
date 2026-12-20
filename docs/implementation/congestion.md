# 체크인 공용 Queue와 맵·출국장 결과

카드, 맵, 체크인 상세의 등급·평균 대기시간·추천은 같은 조건에서 일치해야 한다. 평가시각의 등급과 30분 슬롯의 화면 지표는 각자 시간 기준을 따른다. [10분 결과 저장·조회](wait-results.md), [혼잡해소 판정](queue-clearance.md)을 함께 확인한다.

## 체크인 아일랜드 공용 Queue

| 역할 | 구현 |
|---|---|
| 부스별 원천 조회 | `CastChknMapper.retrieveChknQueueRawList` |
| 구간 조립·배정 부스·로그 | `service/support/CastChknQueueCalculator` |
| FIFO 코호트 계산 | `domains/chkn/ChknQueueCalculator` |
| 분 단위 궤적·30분/1시간 롤업 | `domains/chkn/ChknQueueSeries` |
| 슬롯·차트·KPI | `domains/chkn/ChknQueueDay` |
| 등급 기준 | `domains/CgnGradeScale` · `CastCgnGradeReader` |

- API와 화면에는 유인 카운터(`CC`)의 아일랜드별 공용 Queue를 노출한다. `CK`·`SBD`는 `kioskCnt`·`bagDropCnt` 같은 자원 정보로 남는다. 요약보기 CHKN의 Cast 선도 CC만 쓰고 Xovis `Queue` 조회에서는 `-SBD` 행을 제외한다.
- `wtngEndPsgCnt[t] - wtngEndPsgCnt[t-1] + intvPrcsPsgCnt[t]`로 유입을 역산해 1분 FIFO에 적용한다. `QueueLength_Current`는 부스별 독립 값이고 `FinishedClients_Abs`는 구간 처리인원이다.
- 처리시간은 원천 → 같은 아일랜드 최근 60분 가중평균 → 터미널 CC 가중평균 → 관측 처리량 순으로 보완한다. 모두 없으면 처리용량 0과 로그를 남긴다. 소수 처리용량은 다음 분으로 이월한다.
- 처리용량과 현재 운영 수량(`oprCnt`, `oprBoothCnt`)은 대기나 처리가 있었던 CAST 활성 부스 수를 사용한다. 배정 부스는 결과 전 운영 대수와 마지막 결과 뒤의 꼬리 구간에 사용한다. 꼬리에서는 신규 유입을 0으로 두고 남은 Queue를 처리한다. 이전 기준으로 저장한 CHKN 결과 정리는 `java/ddl/2026-11-11-fclt-wtng-rslt-chkn-recalc.sql`을 배포 후 실행하는 절차를 따른다.
- `FcltWtngDay.clearanceOf`와 `recommendOf`는 공용 평가기를 사용한다. 카드·맵·체크인 상세의 `reqCnt`와 `cgnClearMin`은 같은 조건에서 같다. `reqCnt`는 현재 운영분을 포함한 총 소요 수량이다. 산정 불가는 `null`로 내려 `-`로 표시하며, 해소 불가도 `cgnClearMin = null`이다. 추천 수량은 보유 수량을 넘더라도 표시한다.

## 혼잡등급

- 평가시각 `t = hhmm`의 판정값은 `[t−10분, t)` 처리 여객의 가중평균 대기시간 `WTNG_PSEC_SUM_CNT / PRCS_PSG_CNT`(초)다. DTO 라벨은 기존 이름(`WTNG_PSEC_SUM`)을 유지한다. 판정과 정렬은 반올림 전 원값을 사용한다. 관측구간은 `QueueWaitWindow.WINDOW_MIN`을 공유한다.
- 기준표 `TN_PM_PSG_PRCS_GRD`의 체크인 `02`, 출국장 `04`는 정수 분 단위다. `CgnGradeScale`은 `[MIN×60, (MAX+1)×60)`으로 환산하고 4등급·연속·0 시작을 검증한다. 기준 부재, 중복, 범위 오류는 조회 실패로 처리한다. 경계값을 하드코딩하지 않는다. [분 단위 기준 적용 SQL](../../java/ddl/2026-10-24-psg-prcs-grd-wait-minute.sql)
- 체크인은 CC, 출국장은 LGT를 사용한다. SC+SR은 보안검색대 추천·해소에 사용한다. 처리인원 0, 10분 결과 일부 미관측, 자정 경계의 전날 결과 부재, 출국장 대기시간 NULL, 기준 범위를 넘긴 값은 `cgnStatus: null`이다. `toLevelKey`·`toLevelLabel`은 중립 `*--unknown`을 사용한다.
- 대표 등급은 산정 가능한 시설의 최고 심각도이며 전부 산정 불가면 `null`이다. 카드·알림은 대기시간 내림차순, 산정 불가를 뒤에 두고 동률이면 대기인원 내림차순 → 코드 순이다.
- 체크인 FIFO는 전날 결과가 있으면 자정에 대기열을 이어받는다. 관측 여부는 터미널 CC 결과 시각과 최소 간격으로 정하며 꼬리 구간은 미관측이다. 결과 시각 `m`은 `[직전 결과, m)`의 끝이며 첫 행은 `[m−10, m)`이다. 계산 시작 분은 `CastChknQueueCalculator.originMinuteOf`에서 정한다.
- 출국장 `DepQueueDay`는 `DepWtngSecBuilder`가 10분 통계로 변환한다. 구간 양 끝의 터미널 결과가 있어야 관측으로 본다. 대기시간 분자는 `retrieveRsltByUnitList.WTNG_SEC_SUM`의 `SUM(AVG_WTNG_HR × TRNST_PSG_CNT)`다.

## 30분 슬롯 조회와 비교

- 맵·출국장·체크인 상세는 `smltId`와 `tmnlId`로 하루치 `slotList`를 받는다. 화면은 타임라인의 `hhmm`으로 `[hhmm, hhmm+30)` 슬롯을 고른다. 눈금 이동, 재생, 마커 팝업에서 다시 조회하지 않는다. 상세·팝업 `stat`과 차트는 슬롯 지표를 사용하고 등급·`cgnWtngSec`·추천은 평가시각 기준이다.
- `SmltMapSlotDto.chknCmpr`, `dptgtCmpr`는 `FcltWtngDay.cmprOf`를 읽는다. `totWtngPsgCnt`는 전체 시설 합이다. 평균은 운영 부스와 처리인원이 모두 0인 시설을 빼고, 시간은 처리인원으로 가중한다. 출국장 팝업의 `stat`은 `FcltWtngDay.slotOf`(DEP = LGT)에서 읽는다. 맵 출국장 혼잡 알림의 대기인원은 공용 `CastMapMapper.retrieveMapRsltDayList`를 사용한다. 체크인 계산을 위해 이 공용 쿼리를 변경하지 않는다.
- 체크인 차트와 표는 30분 슬롯을 쓴다. 시간 단위 자원 요약용 `rsrcList`는 24칸이며 `wtngPsgCnt`는 매시 마지막 Queue다.
- 체크인 최대 Queue와 최대 대기는 아일랜드 칩과 같은 지표의 하루 최댓값이다. 각각 슬롯 끝 `stat.wtngPsgCnt`, 운영 슬롯의 평균 `stat.wtngHr`를 사용한다. 해당 아일랜드와 슬롯 시각을 표시한다. 응답의 `maxQueuePsgCnt`(슬롯 안 피크)와 `maxWaitMin`(당일 처리 여객 1명 최대)은 호환 필드다.
- 체크인 비교선 `ChknCounterSlotDto.xovisWtngPsgCnt`는 `CastChknMapper.retrievePsgWtngSumBySlotList`가 조회한 `TN_PM_PSG_WTNG_INFO`의 슬롯 내 마지막 `Queue` 스냅샷 터미널 합이다. 미관측은 `null`이다. Xovis는 A·G·I를 재지 않아 Cast CC 전 아일랜드와 비교 범위가 다르다.

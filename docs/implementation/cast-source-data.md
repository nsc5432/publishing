# CAST 운항·체크인 원천

FS·CA·SBD 발행과 화면 조회가 함께 쓰는 조건을 다룬다. 번호 할당, PS, 시설 리소스는 [CAST 리소스 연계](cast-integration.md)를 참고한다.

## 체크인·셀프백드롭 배정

- CA 블록은 P01CKINInt / P01CKINDom / P03CKIN, SBD는 P01SBD / P03SBD,
  키오스크는 P01Self / P03Self다. 발행과 조회의 값이 같아야 한다.
  CA001 · 사용자 CA 에는 환승 체크인 `P01TransferCKIN`(01~11) · `P02TransferCKIN`(01~12) · `P03TransferCKIN`(01~14)을
  실행 일자 전날 12:00 ~ 익일 03:00 으로 덧붙인다(2026-11-25, `CastApiMapper.transferCheckinRows`). ICN001 모델 기본 배정이
  2026-02-11 ~ 02-13 에 묶여 다른 일자에서는 닫혀 있었다. CAST 가 같은 블록을 교체하는지 덧붙이는지는 실연계로 확인한다.
  사용자 CA는 같은 번호 FS에 운항편이 있는 터미널 그룹(P02는 P01)만 붙인다. [실행 대상 터미널](user-simulation.md#현재상태와-실행)
- SBD `AirlineCode`는 `CKNCT_TYPE_DTL_INFO`(인라인 뷰 라벨 `CHKN_TYPE_DTL_INFO`)를 사용한다.
  키오스크 기기 ID는 ICN1SB01 형식이라 아일랜드는 SUBSTR(ID, -3, 1)이다. 첫 글자로 자르면 전부 I가 되어 키오스크가 0대로 발행된다.
  실DB `TN_PM_SMLT_SBD_ATRB.CKNCT_ID` 가 `VARCHAR2(4)` 라 사용자 키오스크는 뒤 4자리(`SB01`)만 저장하고, CAST 발행 때 `BLCK_ID` 로
  앞 4자리(P01Self = `ICN1`, P03Self = `ICN2`)를 붙여 SBD001과 같은 ID로 보낸다(2026-12-28). 아일랜드 추출식은 저장값에도 그대로 맞는다.
  터미널별 `ICN1S` · `ICN2S` + 3자리 형식이 아닌 기기는 되돌릴 수 없어 사용자 발행에서 뺀다. 저장과 발행은 함께 바꾼다.
  사용자 SBD·키오스크 T2는 SBD_OPER_END_DT의 HHMI 4자리로 렌더한다(2026-10-27). 시만 자르면 24시(2359)가 23:00이 되어
  23–24 구간이 0분이 되고, CAST는 SBD를 읽은 직후 결과 없이 Finished로 끝낸다.
- 체크인 기본 운영시간(`CastChknMapper.retrieveChknList`)은 일일 CA001과 같은 시각을 쓰고
  NULL·시작=종료 행을 빼며, 종료 시가 시작 시 이하면 24로 올린다.
  일일 CA001 · 체크인 운영 부스(`retrieveChknBoothOperList`) · 기본 운영시간 · 대시보드 항공사 배정(`CastDsbdMapper.retrieveChknAlnAssignmentList`)은
  공용 조각 `cknctDailyAlotActualRows` 의 예정 시작 · 종료(`EST_BGNG_HM` · `EST_END_HM`)만 읽는다(2026-12-04). 원천에서 두 칸은 NOT NULL 이다.
  이전에는 예정 시작 · 종료가 둘 다 있으면 예정, 아니면 최종 한 벌을 읽었다(2026-11-22, 그 전은 칸별 NVL(EST, LAST) · 대시보드는 최종 우선).
  익일 종료는 원천 `*_RON_YN` 대신 시작 > 종료로 판정한다 — 시각과 어긋난 플래그가 08:00~익일 10:00 같은 26시간 배정을 만들었다.
  배정 일시는 공용 조각의 `ALOT_BGN_DT` · `ALOT_END_DT`만 읽는다(2026-11-26). 원천 HHMI 칸에는 `2400` 이 들어가지 않으므로
  `TO_DATE(OPER_YMD || HHMI, 'YYYYMMDDHH24MI')` 로 만들고, 겹침 판정도 이 일시로 한다(2026-12-06).
- 사용자 CA는 부스 배정 구간 1건(`TN_PM_SMLT_USER_CKNCT`)마다 1행이다. 운영자료 기본값은 `retrieveChknList` 행을 부스별로 묶고,
  시 단위 내림 · 올림으로 겹친 칸은 시작이 늦은 구간의 항공사로 정한다. 사용자 SBD 는 일일 SBD001 과 같은 조각 `CastApiMapper.dailySbdIslandRows`
  (아일랜드 정책 항공사 출발편 첫 편 −5시간 ~ 마지막 편 −1시간)의 시각 · 항공사, 키오스크는 전날 12:00 ~ 당일 23:59 이고 사용자는 대수만 정한다.
  정책 항공사 출발편이 없는 아일랜드는 SBD 를 발행하지 않는다.
- 원천 `GOOWN.TI_GO_CKNCT_DALY_ALOT` 는 재전송마다 INSERT 되므로 위 네 조회와 사용자 탭 항공사 목록은 공용 조각 `CastApiMapper.cknctDailyAlotActualRows` 로
  키 `(OPER_YMD, TMNL_ID, CKNCT_ID, ALN_CD)` 안에서 구간이 겹치는(같은 구간 포함) 나중 `ALOT_SN` 행이 있으면 앞 행을 버리고, 남은 행이 `CHKN_TYPE_CD = 'C'` · `USE_YN = 'Y'` 일 때만 쓴다. 편 기준(`'D'`)은 쓰지 않는다.
  이 판정은 원천을 한 번 읽은 CTE(`ALOT_SRC`)를 같은 키끼리 조인해 덮인 `(키, ALOT_SN)` 을 `ALOT_REPLACED` 로 모으고, 본 쿼리에서 키 동등 조건의 `NOT EXISTS` 로 빼는 방식이다(2026-11-26). 행마다 `NOT EXISTS` 안에서 원천을 다시 읽어 겹침을 판정하면 이 조각만 4초가 걸렸다.
  `ALOT_SN` 이 등록 키라 유일하다는 전제이고, 조각이 WITH 로 시작하므로 `FROM (…)` 인라인 뷰로만 include 한다.
  2026-11-22 에는 키별 최신 1행만 남겨 같은 카운터 · 항공사의 하루 여러 근무조(2026-02-12 기준 420건)가 마지막 한 구간으로 줄었다. 2026-11-23 에 겹침 기준으로 바꿨다.
  겹치지 않는 시각으로 다시 보낸 재배정은 앞 구간과 구분할 수 없어 둘 다 남는다.
- **체크인 배정이 없는 출발편은 운항편에서 뺀다** (`CastApiMapper.gdDataChknAlotCond`). 출발 기준 시각(예측, 없으면 계획 · 12시간 규칙 동일) −3시간 ~ −1시간과
  겹치는 같은 터미널(P02 는 P01) · 항공사 배정이 CA001(`dailyCknctAlotRows`)에 있어야 남는다. 배정 누락은 원천 정합성 문제로 보고 메우지 않는다.
  FS001 · 사용자 FS(`dailyFlightScheduleRows`)와 화면 조회 `retrieveFltSmry` · `retrieveFltPsgHourList` 가 같은 조각을 읽으므로 요약보기 운항편 · 여객수도 빠진 편을 세지 않는다.
  조각은 `EXISTS (…)` 만 담고 호출부가 `AND` 를 붙인다. 도착편도 세는 `retrieveFltSmry` 만 `ARR_DEP_SE_CD != 'D' OR` 로 감싸 출발편에만 건다.
  예외로 상단 '일일 운항계획' 카드(`retrieveFltPlanSmry`)는 이 조각을 걸지 않는다(2026-11-29). 터미널 패널의 운항편 · 여객수도 이 쿼리를 쓴다(2026-11-30).
  이 조각은 WITH 의 `CHKN_ALOT`(`dailyCknctAlotRows` 의 `CHKN_TYPE_CD = 'C'` 행)을 읽으므로 호출부가 WITH 에 직접 적는다 — 인라인 뷰였을 때 운항편마다 배정 원천을 다시 계산해 1분을 넘겼다(2026-11-26).
  FS `CheckinRange` 도 같은 구간 겹침으로 고르므로 남은 출발편은 범위가 비지 않는다. SBD 운영시각(`dailySbdIslandRows`)과 과거 대표 게이트 조회에는 걸지 않는다.
  빠진 출발편과 사유(좌석 · 여객 · 체크인 배정)는 저장하지 않고 실행경과 조회 때 지금 원천으로 판정한다. 사용자 실행은 지금 원천과 사용자 FS 를 비교한다 ([실행경과 조회 원천](cast-integration.md#실행경과-조회-원천)).
  사용자 FS 의 `CKNCT_RANGE_CN` 은 CA 발행 뒤 그 실행의 CA 행에서 같은 구간 겹침으로 다시 계산해 덮어쓴다(`CastUserSmltMapper.updateSchdlAtrbCknctRange`).
  부스를 고친 사용자 조건과 FS 범위가 어긋나지 않게 하려는 것이며, 사용자 CA 가 실행 일자 하루치라 01:00 이전 출발편은 범위가 비어 있다.

## 운항편과 여객수

- 사용자 FS(일일 운영자료 기반)는 FS001과 같은 SQL 조각 `CastApiMapper.dailyFlightScheduleRows`의 행을 저장한다
  (2026-10-19). 게이트·주기장 3자리 패딩·fallback, OperatorCat·ContactRemote·CheckinRange·SBDAvailable도 해당 조각을 쓴다. GO 원값을 쓰면 출발편이 게이트에 배정되지 않아 CAST가 계산 없이 끝날 수 있다.
  PK 중복을 막으려 같은 편은 `ROW_NUMBER`로 1행만 남긴다. `DALY_FLTSH_ID`에는 남긴 행의 `GD_DATA.FLTSH_ID`를 저장하며(2026-12-21) CAST 발행에는 쓰지 않는다.
- 일일·사용자 FS와 사용자 FS 복사(`insertSchdlAtrbFromSrc`)는 출발편(`ARR_DEP_SE_CD = 'D'`)만 보낸다. 도착편 전용 필드(`ArrivalGate`, `BaggageT1`, `T2`, `Belt`)는 `NULL`로 고정한다(2026-12-27 캐로셀 · 수하물 시각 계산 제거). 사용자 FS 저장이 이 컬럼을 읽으므로 컬럼은 남긴다. 입국심사 운영표는 FS와 별도로 발행한다.
- 좌석수(`ARCFT_STGCP`)가 0 또는 NULL인 편은 제외한다. 이 편이 섞이면 CAST가 결과 없이 Finished로 끝날 수 있다. 여객수는 실탑승 합계(유상·무상·환승)가 양수면 실탑승, 그 외에는 예약이다. 둘 다 없으면 제외하고 환승객도 같은 기준으로 원천을 고른다. `INPT_YN`은 판정에 사용하지 않는다.
- `Bus`는 게이트 마스터 `CAOWN.TN_CA_GATE.BUS_NEED_YN`의 사용 행 중 하나라도 `Y`면 `Y`다. 게이트 기본값 `112`를 쓴 편은 `Bus = N`이며 `DepArrTerminal`에는 운항 원천 터미널을 쓴다.
- 대표 게이트는 최근 1개월(기준일 포함)의 `FLTNM`·출도착·터미널 그룹(T1 = P01 + P02, T2 = P03)별로 구한다(2026-12-04, 이전에는 3개월 · 기준일 전날까지). 사용 빈도 → 최근 일자 → 번호 순으로 고르고 과거 편 대조에는 `FLTNM`을 사용한다.
- 원천에 예측 일자가 없어 예측·실제 시각이 계획보다 12시간 넘게 이르면 다음 날로 본다. 사용자 FS도 같은 규칙을 읽는다. `SBDAvailable`과 SBD001 기기 배정은 기준일과 겹치는 `TN_PM_SBD_OPER_PLCY` 정책을 쓴다.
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

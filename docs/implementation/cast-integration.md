# CAST 외부 API와 리소스 연계

## API 등록과 호출 방향

이 저장소의 CAST 연계 구현은 `java/castapi/` (`aoms.pm.castapi`)에 둔다. 클래스명은 `CastApi`로
시작하며 외부 API URL은 기존 `/castrest/rest/json`을 유지한다. 실제 백엔드에서 동료의 `castrest`와
함께 둘 경우 두 컨트롤러의 `@RestController`를 주석 전환해 하나만 등록한다.

CAST는 /castrest/rest/json/REQ_GetResourceInformation.do, REQ_GetResource.do,
REQ_SetResource.do를 호출한다. 서버가 CAST를 호출하거나 선점하는 스케줄러를 두지 않는다.
CAST가 New 요청을 polling하고 Executing / Finished / Failed를 통보한다.

로그 저장 구조와 설정은 [CAST API 로그](../castrest-api-log.md)를 참고한다.

## 일일 기준일자

**CAST 가 가져가는 일일 자료(`001`)의 기준일자는 서버가 정해 `#{baseYmd}` 로 바인딩한다.**
CAST 는 `REQ_GetResource` 요청에 날짜를 싣지 않는다 — 본문이 `@RequestBody String` 으로 들어와
`resourceType` · `resourceID` 두 개만 파싱되므로 서버가 채우는 수밖에 없다. 결정 지점은
`CastApiServiceImpl.resolveBaseYmd()` 하나뿐이고, **mapper 에 `SYSDATE` 를 기준일자로 다시 쓰지
않는다** (`LastModified` 표기·ID 채번용은 예외). `TN_PM_SMLT_DALY_CRTR_YMD`(2026-10-26 `DROP_TMP`
대체) 의 사용(`USE_YN='Y'`) 행 중 최대 `CRTR_YMD` 를 쓰고, 행이 없으면 당일로 떨어진다.
고정을 풀려면 행을 `USE_YN='N'` 으로 바꾼다 (`FIXED_BASE_YMD` 상수는 2026-10-26 제거).
일일 결과의 `STNG.EXCN_YMD` 도 결과 수신 시 같은 함수로 정한다 — CAST 실행 중에 기준일자를 바꾸면
결과가 바뀐 일자로 저장된다. 사용자 자료(`002~999`)는 발행 시점에 `#{excnYmd}` 로 행에 굳으므로
이 값과 무관하다 ([사용자 실행 ID](user-simulation.md#id와-테이블)).

시설 운영시간 2종(`retrieveFcltyOpngTblDptg` · `..TrnstScrtyCntrl`)은 날짜를
`TN_PM_SMLT_SCHDL_ATRB` 의 그룹 행에서 꺼내는데, **일일(`001`) 그룹을 채우는 주체가 없어**
`NVL(…, #{baseYmd})` 로 받는다. NVL 을 걷어내면 서브쿼리가 NULL → `BETWEEN` 이 false 라
운영시간표가 **에러 없이 빈 채로** 발행된다.

## 실행경과 조회 원천

FS001 · CA001 · SBD001 은 `REQ_GetResource` 때 원천에서 바로 렌더되고 어디에도 저장되지 않는다. CAST 가 실행 때 받은 행은 남지 않는다.
`TN_PM_SMLT_SCHDL_ATRB` · `CKNCT_ATRB` · `SBD_ATRB` 에 쓰는 곳은 사용자 발행(`CastUserSmltMapper`, 002~999)뿐이다.
2026-11-29 에 응답 행을 `TN_PM_SMLT_DALY_*` 에 남기는 기록을 두었다가 2026-11-30 에 걷어냈다([제거 DDL](../../java/ddl/2026-11-30-remove-daly-rsrc-snap.sql)).
리소스별 마지막 1건만 둘 수 있어 이미 결과와 어긋날 수 있었고, CAST 응답마다 수천 행 INSERT 가 붙었다.

- 일일 실행경과는 금일 일자 실행만 열고, 운영 원천을 실행 일자(`EXCN_YMD`)로 다시 읽는다. 운항편은 FS001 렌더 조각(`dailyFlightScheduleRows`), 체크인 배정은 CA001 원천(`dailyCknctAlotRows`)이다
  (`CastSmltExcnRptMapper.retrieveFltList` · `retrieveChknHourList`, `daily = true`). 실행 이후 예측 시각 · 여객수 · 배정이 바뀐 편은 CAST 가 받은 자료와 다르다.
  FS001 조각을 그대로 돌리므로 조회가 FS001 응답만큼 걸린다.
- 제외 편은 일일 · 사용자 모두 저장하지 않고, 조회할 때 같은 판정 조각(`CastSmltExcnRptMapper.fltExclBase`)을 실행 일자로 돌린다(`exclFltRows`).
  - 일일: 기본 대상 출발편 중 FS001 조건(좌석 · 여객 · 체크인 배정)에서 빠진 편이다. FS001 과 같은 조건(`FLT_SRC` 의 좌석 · 여객 조건 · `gdDataChknAlotCond`)을 통과한 ROWID 로 판정한다.
    운항 조건(`dailyFlightScheduleRows` 의 `TB_TN_GO_GD_DATA` CTE)과 좌석 · 여객 조건(`FLT_SRC`)은 조각 없이 쓰는 곳마다 적었으므로
    `TB_TN_GO_GD_DATA` · `FLT_SRC` 를 바꾸면 `fltExclBase` 도 바꾼다.
    좌석 · 여객 사유 칸은 좌석 · 여객 조건을 둘로 나눠 적은 것이다.
  - 사용자: 지금 운항 원천의 대상 출발편 중 그 실행의 사용자 FS(`SCHDL_ATRB`, 편명 · 운항 일자 · 계획 시분)에 없는 편이다. 실행 당시가 아니라 **현재 원천 기준**이라
    실행 뒤 배정 · 시각 · 여객이 바뀐 편은 어긋날 수 있고, 지금은 세 조건을 모두 채우는 편은 '실행 후 원천 변경'으로 표시한다.
    실행 대상 터미널은 따로 저장돼 있지 않아 그 실행이 발행한 출국장 리소스(`FCLTY_OPNG_DPTGT_ATRB`)의 터미널로 본다.
- 요약보기 '실행경과' 팝업과 버튼 배지가 이 조회를 읽는다([요약보기](dashboard.md#실행경과-팝업과-상단-운항계획)).

## 리소스 번호와 PropertySet

- FS001 / CA001 / SBD001은 일일 운영자료다. 사용자 자료는 002~999 번호를 FS·CA·SBD·DepartureGate·
  SecurityControl 5종이 공유한다. 출국장 렌더 SQL이 번호로 FS 그룹 일자를 찾으므로 타입별 번호를 분리하지 않는다.
  입국심사·환승보안은 2026-11-25 부터 번호로 복사하지 않고 `Immigration001` · `TransferSecurityControl001` 을 그대로 참조한다.
  레인 수는 001 과 같고, 환승보안의 운영시간 기간(`dplOperHrRows`)만 실행일자가 아니라 CAST 조회 시점의 일일 기준일자로 고른다 —
  두 일자 사이에 운영시간 개편이 끼면 어긋난다. 입국심사는 출발편만 발행해 입국 여객이 없으므로 운영시간을 조인하지 않고
  1900-01-01 ~ 2100-12-31, 00:00 ~ 23:59 로 고정한다(2026-12-27). 그래서 `ENTCNY_ATRB` 의 `001` 행이 모두 발행된다 —
  CAST 모델에 없는 위치를 `001` 에 넣지 않는다. SecurityControl 은 발행할 행이 001 행과 같으면(`countScrtyCntrlDiffFromDaily` = 0)
  발행하지 않고 `SecurityControl001` 을 참조한다. 이전 실행이 만든 번호 입국심사·환승보안 행은 지우지 않는다.
  입국심사 운영표의 `passport` 는 CAST 카테고리 이름 원문이어야 한다. DB(`DOMPL_FRGNR_ENTCNY_SRNG_SE_CD`)는 `K` · `F` · `KF` 코드라
  `retrieveFcltyOpngTblImmig` 가 `Korean` · `Foreigner` · `"Korean, Foreigner"` 로 되살린다(2026-12-21). 코드를 늘리면 이 `CASE` 도 함께 고친다.
  환승보안 운영표(`retrieveFcltyOpngTblTrnstScrtyCntrl`)는 시작 = 종료 행(미운영 West 0000~0000)을 뺀다(2026-11-23). 길이 0 구간이 섞이면 CAST 가 결과 없이 끝난다.
- FS001은 매일 변경 가능한 일일 세트다. 그 외 지정 리소스는 자동으로 덮어쓰거나 재사용하지 않는다.
  원천에 대한 의도된 변경은 그대로 참조한다. 기존 001계열의 일일 운영자료 조회 경로는 유지한다.
- 사용자 FS002~999·PS002~998은 USER_MSTR·STNG에 쓰인 최대 번호 다음의 미사용 번호를 할당하고, 그 위가 차면
  FS는 가장 작은, PS는 가장 큰 미사용 번호로 돌아간다. 요청·결과·원천에 남아 있는 번호는 상태와 관계없이 제외하고, 빈 번호가 없으면
  명확히 실패한다. 다시 쓰이는 번호는 운영자가 오래된 실행을 정리해 비운 번호뿐이다. 리소스 DELETE 후 INSERT·lease를 두지 않는다.
- PS002~998은 Cast 설정 카테고리와 공유한다(2026-12-27, 이전에는 카테고리 002~499 · 사용자 500~998). 종류는 번호가 아니라 테이블로 가른다.
  `TN_PM_SMLT_FIX_ATRB_GROUP`에 있으면 카테고리, 없고 USER_MSTR에 있으면 사용자 실행이다(`retrievePropertySetRequest`). 둘 다 없으면 `Result="false"`로 응답한다.
  두 테이블에 걸친 유일 제약은 없다. 카테고리는 작은 번호부터, 사용자 PS는 최대 번호 다음부터 써서 동시 생성 때 같은 번호를 고를 가능성을 낮춘다.
- 사용자 PropertySet은 `CastPropertySetRenderer.DAILY_PRPT_SET_RSRC_ID`로 고정한 PS001을 읽고 해당 요청의 시설 리소스 ID로 참조를 바꿔 렌더한다.
  원천 PS ID는 USER_MSTR에 저장하지 않는다(2026-10-17 SRC_PRPT_SET_RSRC_ID 제거).
  XML 사본을 저장하지 않는다. 모델·서비스시간·체크인유형·출국심사·리포팅은 지정된 원본 ID로 조회한다.
- COND_SNAPSHOT·INPUT_SNAPSHOT·RSRC_LEASE를 제거했다. 적용·복구 절차와 최종 목록은
  [리소스 참조 방식](../resource-reference-cleanup.md)을 따른다. 최초 설계·구 이관 스크립트는 역사 기록이며 현재 계약의 근거로 쓰지 않는다.

- 사용자가 편집하지 않는 모델(ICN001)·원천 PS·서비스시간·체크인유형·출국심사·입국/환승보안 원천·리포팅은
  일일과 같은 001 원천이다. 원천 PS는 `CastPropertySetRenderer`, 나머지는 `CastUserSnapshotPublisher` 상수다(2026-10-16 INPUT_BASE 제거). 실행 등록 시
  리소스를 미리 렌더해 검사하지 않으므로 원천 누락은 CAST 단계에서 드러난다.
  운영자료가 없는 것과 사용자가 저장한 미운영 조건을 구분한다.
- CASTModel·CASTExpressModel의 모델 파일은 `<웹앱 루트(getServletContext().getRealPath("/"))>/cast/` 아래에 둔다(2026-12-18).
  `STRG_FILE_NM`에는 `cast/` 기준 상대 경로만 저장하고, 조회·저장 모두 `CastModelFile.resolve`로 실제 경로를 구한다.
- SetResource로 받은 모델은 `cast/<YYYYMMDDHH24MISS>/<모델 ID>.<리소스 유형>`에 이력 파일로만 남긴다(2026-12-27).
  모델·첨부파일 행은 등록하거나 갱신하지 않으므로 GetResource는 기존 모델을 계속 내려준다. 받은 모델을 쓰려면 운영자가 직접 반영한다.
  오래된 폴더는 자동으로 지우지 않는다.

## 시설 리소스

- 사용자 DepartureGate는 운영 Y 출국장 × 운영구간 × `001` 조합(East/West·SD·FR)마다 1행이다 (2026-10-20,
  [계획](../plans/2026-10-20-user-smlt-dptgt-lane-chkn-type.md)). 레인은 스마트패스 = FR `Y`, 일반 = FR `N` 그룹 안에서
  `001` 레인 비율로 나눈다(내림 후 잔여는 소수부 큰 순). `001` 조합이 없는 운영 Y 출국장은 발행 전에 실패한다.
  운영자료 기본 레인 수도 출국장별 `001` FR 그룹 합계다. 시각은 ATRB의 OPER_BGNG_HM·OPER_END_HM
  (HHMM, 24시는 2359)에 싣는다. 이 칸이 빈 행(일일 001)만 운영계 출국장 운영시간을 조인한다.
  sideDoor·facialRecognition은 NVL(' ')로 감싸 배열 길이를 맞춘다.
- 사용자 CA의 `CHKN_TYPE_CD`는 일일 CA001과 같은 `'C'`(항공사 기준)다. `'M'`이면 CAST가 편명 기준 배정으로 읽어
  처리 인원이 0이 된다.
- SecurityControl은 일일·사용자 모두 시각 없이 수량만 보낸다. 사용자는 운영 Y·scshCntom > 0 출국장마다 1행.
  그 행 집합이 001(`TMNL_ID` · `FCLT_SE_CD` · `GATE_NO` · `FCLTY_CNT`, 행 수 포함)과 같으면 001 을 참조한다.
  001 의 `FCLTY_CNT = 0` 행은 비교에서 뺀다 — 사용자 행은 0대를 만들지 않아 이 행이 있으면 항상 '다름'이 된다(2026-11-25 실DB 확인).

체크인·운항 원천 쿼리는 [CAST 운항·체크인 원천](cast-source-data.md)에서 확인한다.

## 결과 매칭과 상태 통보

- 사용자 결과는 FS 번호 후보가 유일해야 하며, 결과 이름의 요청 ID(숫자 8자리, 옛 `WI` 접두 포함)와 모델·입력 리소스를 대조한다.
  숫자 8자리 중 FS 후보의 요청 ID와 같은 것만 식별자로 보며, 숫자 8자리가 있는데 맞는 후보가 없으면 연결하지 않는다.
  모호하거나 다른 입력이면 최신 요청에 임의 연결하지 않는다. 사용자 결과에 새 ID를 발급하지 않는다.
  일자는 대조하지 않는다 — `StartTime` 은 CAST 실행 시각이고, FS 가 요청 일자로 발행돼 리소스 대조로 충분하다.
  STNG.EXCN_YMD 는 요청의 EXCN_YMD 를 쓴다. CAST 가 CA 를 `""` 로 보내므로 CA 는 값이 올 때만 대조하고
  STNG 에는 요청의 CA 를 기록한다. 리소스 ID 는 대소문자를 구분하지 않는다 (2026-10-19).
  CAST 는 PropertySet 참조값을 그대로 돌려보내는데, PS 가 `CheckInCounterServiceTime001` 로 발행해 목록 ID(`CheckinCounterServiceTime001`)와
  달랐다. 2026-11-22 에 PS 참조값을 `CheckinCounterServiceTime` 으로 맞췄다. pName `CheckInCounterServiceTimeResourceID` 는 CAST 이름이라 그대로다.
- STNG 의 `PLAN_BGNG_DT`·`PLAN_END_DT` 는 CAST `StartTime`·`StopTime`(실제 수행 시각), `SMLT_BGNG_DT`·`SMLT_END_DT` 는
  시뮬레이션 속 시각(대상일 전날 12시~)이다. 모니터링의 시작·종료·소요시간과 일일 기간 필터는 `PLAN_*` 를 읽는다 (2026-10-19).
- 일일(Auto)은 Run 하나에 모델 결과 1건이라 결과마다 새 공통 ID를 받는다(2026-10-16 RESULT_GROUP·
  CAST_CONTRACT 제거). 다중 모델을 도입하면 STNG의 SMLT_TYPE_CD·EXCN_ID(RunID)·계획/실제 시각·FS로 묶는다.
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

[사용자 시뮬레이션](user-simulation.md)에서 저장·실행 조건과 운영 적용 절차를 확인한다.

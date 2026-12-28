# 시설별 10분 대기 결과 저장·조회

CAST 결과 수신 트랜잭션 안에서 실행 · 모델마다 `TN_PM_SMLT_FCLTY_WTNG_RSLT`에 10분 기본 통계를 한 번 저장하고,
카드 · 맵 · 체크인 상세 · 혼잡해소 팝업 · 출국장 화면의 등급 · 추천 · 해소는 이 통계를 읽는 공통 평가
`domains/wtng/FcltWtngDay` 하나로 계산한다 ([설계 · 구현](../plans/2026-10-24-fclt-wtng-rslt-db-design.md) §12 · §14).

`TN_PM_SMLT_FCLTY_WTNG_RSLT`(구 `TN_PM_SMLT_FCLT_WTNG_RSLT`) 는 2026-10-26 컬럼을 줄였다. 시작 대기 · 도착은 앞 행 종료 대기로 도출하고 관측은 `OBSRVN_YN` 만 둔다 ([계획](../plans/2026-10-26-fclt-wtng-rslt-slim.md)).

2026-11-13 구간 키를 `SEC_BGNG_DT`에서 `SEC_END_DT`로 변경했다. 한 행은 `[SEC_END_DT−10분, SEC_END_DT)`이며,
원천 `SMLT_ACTL_DT`와 같은 구간 종료시각을 저장한다. 평가시각 t의 현재 결과는 `SEC_END_DT = t`,
앞으로의 `[t, u)` 집계는 종료시각 `(t, u]`를 읽는다. 수신 · 조회를 중지한 상태에서
`java/ddl/2026-11-13-fclt-wtng-rslt-sec-end.sql`로 기존 시각을 10분 이동하고 새 코드를 배포한다.

2026-12-28 `SEC_END_DT` 타입을 `TIMESTAMP(0)`에서 `TIMESTAMP(6)`으로 변경했다(`java/ddl/2026-12-28-fclt-wtng-rslt-sec-end-timestamp6.sql`).
저장값은 그대로 10분 경계이며 코드 변경은 없다. 소수 초가 있는 값은 이제 초 단위로 반올림되지 않고 `CK_WTNG_RSLT_SEC` 제약으로 거부된다.

이 테이블의 데이터 수치 컬럼은 표본 수 `WTNG_NOCS` 만 `NUMBER(2,0)`, 나머지 11개는 `NUMBER(10,0)` 을 쓴다(표준화 전 `NUMBER(12,0)`). `WTNG_PSEC_SUM_CNT` · `PRCS_PSEC_SUM_CNT` 는 정수 초 합계이며 조회 라벨은 기존 이름(`WTNG_PSEC_SUM` · `PRCS_PSEC_SUM`)을 유지한다. 저장 · 조회 경계에서 소수 합계와 범위 초과를 거부하며, 평균 · 1분 분배의 소수 계산은 유지한다. 범위 검사(`FcltWtngRsltRowConverter.MAX_METRIC_VALUE`)는 아직 12자리 기준이라 10자리를 넘는 값은 DB 저장에서 실패한다([매핑표](../plans/pm-db-std/mapping.md) §B ②).

- `TMNL_ID` 는 `P01`(T1) · `P03`(T2)로 저장하고 조회한다 (2026-12-27, 이전에는 화면용 `T1` · `T2`). 저장과 조회 모두 `TerminalKind.getFcltTmnlId()` 를 쓴다.
  결과 수신 · 조회를 중지한 상태에서 `java/ddl/2026-12-27-tmnl-id-domain.sql` 로 기존 행을 비우고(개발 단계라 변환하지 않는다) `CK_WTNG_RSLT_TMNL` 제약을 바꾼 뒤 새 코드를 배포한다.
  제약과 코드가 어긋나면 결과 수신이 제약 위반으로 롤백된다. 비운 실행은 빈 통계로 조회된다.
- `FCLT_TYPE_CD` 는 `CHKN`(CC 공용 Queue) · `DEP`(LGT) · `SC`(SC+SR) 세 가지다 (2026-11-01). 2026-11-01 전 `DEP` 행은 SC+SR 이라
  `java/ddl/2026-11-01-fclt-wtng-rslt-dep-lgt.sql` 로 `SC` 로 옮긴다. 이 스크립트는 새 코드 배포 **전에** 실행한다 — 제약이 `SC` 를 막으면 결과 수신이 롤백된다.
- 조회는 저장 행만 읽는다 (2026-12-07, Java 보완 계산 제거). 행이 없으면 시설이 없는 빈 `FcltWtngDay` 를 돌려주고 `warn` 로그를 남긴다.
  형식이 잘못된 행이 있으면 `IllegalStateException` 으로 거부한다.
  저장은 결과 수신과 같은 트랜잭션이라 새로 수신한 결과에는 빈 저장 단위가 생기지 않는다.
  테이블 도입 전 결과, 2026-11-01 전 결과의 `DEP`(LGT), `2026-11-11-fclt-wtng-rslt-chkn-recalc.sql` 로 지운 `CHKN` 은 빈 통계로 조회된다.
- 등급 문자열 · 추천 · 해소는 저장하지 않는다. 혼잡등급 기준표는 조회 시점 값이다.
- 같은 ID를 다시 산출하거나 저장 행을 지우는 경로, 계산 상태 테이블은 두지 않는다. 중복 삽입은 PK로 거부한다.
- 체크인 배정 부스는 운영표 직접 조회가 아니라 STNG CA 리소스(`retrieveChknBoothOperList`)를 분 단위로 읽는다.
- 요약보기 시간대별 차트 · PRIME TIME과 체크인 상세의 일일 KPI · 슬롯 지표는 기존 1분 경로를 유지한다.
- 공통 평가는 10분 경계 시각만 받는다. 조회 API는 경계가 아닌 `hhmm`을 조건 오류로 거절한다.
- 패키지 방향: `chkn` · `dsbd` → `wtng` → (루트) → `queue`. `wtng` 는 원천 계산 패키지를 참조하지 않는다
  ([계획](../plans/2026-10-25-domains-package-dependency.md)).

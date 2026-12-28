# 사용자 시뮬레이션

요청별 DTO와 적용·복구 절차는 [사용자 시뮬레이션 공통 실행 구조](../user-smlt-master-redesign.md)를 참고한다. CAST 수신, 결과 매칭, 상태 전환은 [CAST 연계](cast-integration.md#결과-매칭과-상태-통보)에서 확인한다.

## 현재상태와 실행

- 편집용 7개 테이블의 키는 (SMLT_USER_ID, TRGT_YMD, TMNL_ID, 기존 시설·시간·부스 키)다.
  체크인은 아일랜드(`TN_PM_SMLT_USER_CHKN_ISL`)와 부스 배정 구간(`TN_PM_SMLT_USER_CKNCT`, 구 `TN_PM_SMLT_USER_CHKN_BOOTH_ALTMNT`) 두 개다. 부스 순번은 `CKNCT_ID`에 문자로 저장하고 `TO_NUMBER`로 읽는다. 아일랜드 운영시간 · 부스 항공사 테이블은
  2026-11-22 에 없앴다(`java/ddl/2026-11-22-user-chkn-booth-altmnt.sql`, [계획](../plans/2026-11-22-user-smlt-chkn-booth-altmnt.md)).
  운항 시간대별 비율 `TN_PM_SMLT_USER_FLT_PSG_TMZN_AJMT` 는 2026-11-02 추가(`java/ddl/2026-11-02-user-flt-psg-hourly-ratio.sql`).
  SMLT_USER_ID는 세션 사용자로 강제하며 요청의 사용자 필드를 신뢰하지 않는다.
- 현재상태 조회·저장은 ymd + tmnlId를 사용한다. 과거 결과 ID가 없어도 조회·저장한다.
  비교 KPI만 별도 일일 결과 ID를 쓴다. 없는 영역은 해당 일자 운영자료, 운항 조정률은 0%다.
- TN_PM_SMLT_CURRENT_SAVE는 제거했다. 체크인·출국장은 현재상태 부모 행이 없으면 운영자료를 사용하며,
  빈 배열 저장과 미저장을 구분하지 않는다. 부모 행이 남아 있는 전체 미운영 조건은 그대로 사용한다.
  saveDt는 남아 있는 운항·체크인·출국장 부모 행의 등록·수정시각 중 최댓값이며 행이 없으면 빈 문자열이다.
- 체크인·출국장은 세션 사용자·일자·터미널 범위의 자식부터 삭제하고 부모부터 다시 넣는다.
  수동 저장은 탭별 독립 트랜잭션이다.
- 실행 API는 변경한 영역만 자동 저장하고, 나머지는 저장 조건→운영자료 순으로 채운다.
  실행 대상 터미널의 조건 확정, 공통 ID 채번, 리소스 발행, 이력·요청 등록을 한 트랜잭션으로 처리한다.
  실패하면 자동 저장까지 롤백한다. 프런트는 방문 탭과 양 터미널의 미확정 편집을 유지한다.
- 확정 조건 DTO를 발행 SQL에 직접 넘긴다. SQL은 `<foreach>` 인라인 행으로 받아 원천 리소스 테이블에 넣는다.
  중간 정규화 테이블·GTT·조건 JSON·입력 XML 사본을 두지 않는다. 실행 중 USER_*를 다시 읽지 않는다.
- 공개 조건 조회는 STNG의 리소스 ID를 우선 사용하고 결과가 없으면 USER_MSTR를 참조한다.
  지정된 리소스 원천의 의도된 변경은 조회에 반영한다. 현재 편집 상태를 과거 실행 조건으로 대신 읽지 않는다.
- 화면의 터미널 선택이 실행 대상이다(2026-11-29, 이전에는 항상 T1·T2 전체). 실행 요청 `tmnlIdList` 의 터미널만
  확정 · 자동 저장 · 발행하고, 꺼진 터미널은 FS(운항 원천 터미널 그룹 기준) · CA(환승 체크인 포함) · SBD · 출국장 · 보안검색 어디에도 싣지 않는다.
  입국심사 · 환승보안은 `001` 참조라 두 터미널 행이 그대로 간다. 수동 저장은 실행 대상과 무관하게 양 터미널을 저장한다.
  운항편 0편 실패는 대상 터미널 전부가 0편일 때만이다. 0편인 터미널은 체크인 · 출국장 운영자료 검사를 건너뛰고 조건 그대로 발행한다.
  결과 요약보기의 '실행경과' 팝업은 빠진 출발편을 저장하지 않고 지금 운항 원천과 이 실행의 FS 를 비교해 보여 준다(현재 원천 기준, [CAST 연계](cast-integration.md#실행경과-조회-원천)).
  저장·실행·결과 수신·상태 통보를
  직렬화하는 잠금은 없고(2026-10-16 ID_LOCK 제거), 다른 실행의 RUNNING 상태로 추가 실행을 막지 않는다.
  동시 실행이 같은 리소스 번호를 고르면 원천 ATRB PK 위반으로 늦은 쪽이 실패한다.

## 편집 API

운항 시간대별 조정은 `FltPsgHourDto.ajmtRt`와 `UserSmltFltPsgSaveReq.hourList`(`bgnTime`, `ajmtRt`)를 쓴다. 시간대 조정률이 전체 조정률을 덮어쓴다.

체크인은 `UserSmltChknSaveReq.islandList`와 실행 요청 `chknList`가 같은 구조를 쓴다. 부스는 `ChknBoothDto`(`boothNo`, `altmntList`), 배정은 `ChknBoothAltmntDto`(`alnCd`, `operBgngHour`, `operEndHour`)다. 같은 부스의 구간은 겹칠 수 없고, 서버는 인접한 같은 항공사 구간을 합친다. `OprTimeDto`는 출국장이 사용한다.

보안검색대는 출국장별 `scshCntom`이 최종 수량이다. CAST SecurityControl 리소스에는 시간대가 없어 별도 시간별 계획을 전달하지 않는다.

공개 조건은 `mode=view&smltId=...`에서 실행에 연결된 발행 리소스를 조회한다. 편집 현재상태는 사용자별 비공개이며 권한 있는 사용자는 실행 이력, 결과, 확정 조건을 조회할 수 있다.

## ID와 테이블

| 이름 / 테이블 | 의미 |
|---|---|
| SQ1_TN_PM_SMLT_RSLT | 사용자 등록·일일 결과 최초 수신 양쪽에서 공통 SMLT_ID 채번 |
| TN_PM_SMLT_USER_MSTR | 사용자 실행의 원천이자 CAST WhatIf 요청. 신규 요청 ID는 공통 ID를 8자리로 0 채움(00008061). 표준화 후 `SMLT_DMND_ID`가 VARCHAR2(8)이라 2026-12-20에 `WI` 접두어를 뺐다([매핑표](../plans/pm-db-std/mapping.md) §C-1). 정상 비어 있지 않은 CAST 상태 목록에 없는 요청은 DB 상태와 관계없이 삭제한다 |
| TN_PM_SMLT_STNG | 같은 실행 ID 아래의 모델별 설정. PK는 (SMLT_ID, SMLT_MDL_SN). SMLT_TYPE_CD는 Auto·WhatIf만 사용한다. USER_MSTR에 없는 Auto만 모니터링에 표시하고, 삭제된 WhatIf 결과는 보존하되 표시하지 않는다 |
| TN_PM_SMLT_RSLT_DTL(_REG_EXCL) | 같은 실행 ID의 상세·미매핑 결과 |

공통 ID는 SQ1_TN_PM_SMLT_RSLT.NEXTVAL을 0 채움 없이 그대로 쓰며(8061) 99999999를 넘기면 실패한다
(2026-10-19 변경, 이전 신규 ID는 00008061처럼 8자리). 자리수가 섞이므로 SMLT_ID의 최대·정렬은
TO_NUMBER로 비교한다. 결과 수신은 결과 이름의 숫자 8자리 중 FS 후보의 요청 ID와 같은 것으로 요청을 찾으므로 요청 ID만 8자리를 유지한다.
접두어를 빼기 전에 CAST가 받아 간 `WI` 요청 ID는 결과·상태 수신에서 접두어를 떼고 비교한다.
이관된 기존 1~8자리 숫자 ID는 보존한다. 시퀀스는 NOCYCLE이며 USER_MSTR·STNG의 기존 최대 ID보다
높게 맞춘다. 롤백에 따른 결번은 허용하며 회차는 사용하지 않는다. 별도 TN_PM_SMLT_MSTR는 사용하지 않는다.
USER_MSTR의 RSLT_SMLT_ID·SMLT_RSLT_SFX는 2026-10-26 제거했다. 결과는 같은 SMLT_ID로 STNG와 잇고,
CAST의 simulationResultSuffix는 SMLT_DMND_ID(DTO 라벨은 기존 이름 `SMLT_REQ_ID` 유지)를 그대로 내보낸다(`java/ddl/2026-10-26-user-mstr-drop-rslt-cols.sql`).
구 회차·요청·결과 ID는 이관 대응표와 원본 LGC에서만 보존한다.

## 적용 전 확인할 사항

참조 DDL은 사진 판독본이다. 실스키마·인덱스·코드·ID는 [사전 점검 SQL](../../java/ddl/2026-10-11-user-smlt-preflight.sql)로 대조한다. 신규 DB는 최신 참조 DDL을 기준으로 하고, 기존 DB는 적용 상태별 절차를 확인한다. [이관·적용·복구 절차](../user-smlt-master-redesign.md#이관-적용-순서)

실연계 검증 대상: 키오스크 기기 ID 뒤 4자리 저장 · 발행 때 복원([규칙](cast-source-data.md#체크인셀프백드롭-배정), GO FS 부속 NULL 컬럼·아일랜드 추출은 2026-10-19 결과 대조로 확인·수정),
EMI/IMMI 컬럼 의미, 사용자 PS 리소스 왕복(그 안의 001 입국심사/환승보안 · 보안검색 참조 포함)과 리소스 목록 대조 여부,
결과 묶음 키·전체 완료 단위, 실제 시각/대상일자 의미다.
Java 실제 빌드·Oracle 이관·CAST 통합 검증은 실제 백엔드/검증 DB에서 수행한다.

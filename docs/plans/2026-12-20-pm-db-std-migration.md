# PM DB 표준화 마이그레이션 계획 (Mapper 별칭 방식)

DA가 PM 테이블·컬럼 표준화를 끝내고 `PM_DB현행화.xlsx`(시트 `PM`, 121개 테이블, 1,731개 컬럼, 신규 구조만 있음)를 전달했다. React와 Java DTO까지 고치면 공수가 크므로 **`java/mapper/*.xml`만 고친다.** 물리 테이블·컬럼은 표준 이름으로 바꾸고, SELECT 결과 라벨은 `AS 기존컬럼명`으로 기존 이름을 유지한다. 그러면 resultType DTO, Java, React는 그대로 동작한다.

세션 하나에서 한 단계씩 진행한다. 테이블·컬럼 매핑, 타입 영향, DA 확인 목록은 [매핑표](pm-db-std/mapping.md)에 있다.

## 진행 상태

| 단계 | 대상 | 상태 |
|---|---|---|
| 1단계 | 검사 도구 + `CastConfigMapper`, `CastApiLogMapper`, `CastFcltWtngRsltMapper` | 완료 |
| 2단계 | `CastSmltMapper`, `CastExecutionMapper` | 완료 |
| 3단계 | `CastApiMapper` | 완료 |
| 4단계 | `CastUserSmltMapper`, `CastFltPsgMapper`, `CastDepMapper`, `CastChknMapper` | 완료 |
| 5단계 | `CastDsbdMapper`, `CastResourceConditionMapper`, `CastSmltExcnRptMapper` + 마감 | 완료 |

상태 값: 대기 → 진행 중 → 완료

---

## 1. 세션 시작 방법

사용자가 "plan md 파일 참고해서 N단계 진행해줘"라고 요청하면 아래 순서로 진행한다.

1. 이 문서의 §1~§4, §5.N(해당 단계), §7(진행 기록)과 [매핑표](pm-db-std/mapping.md)에서 해당 테이블 행만 읽는다. 다른 단계 절은 읽지 않는다.
2. [Java·MyBatis 보안](../implementation/java-security.md)의 SQL 삽입 절을 읽는다(`${}` 금지, `<choose>` 리터럴 규칙).
3. 대상 Mapper를 statement 단위로 고친다(§3 규칙).
4. §6 검증을 실행하고 위 "진행 상태" 표와 §7에 결과를 적는다. 커밋은 사용자가 요청할 때만 한다.

세션이 끊겼으면 "진행 상태"와 §7을 보고 이어서 진행한다.

## 2. 확정된 결정 사항

| 항목 | 결정 |
|---|---|
| 수정 범위 | `java/mapper/*.xml` 18개만. `temp-batch/`, `data-processing/`, `java/ddl/`(과거 이관 기록)은 대상이 아니다 |
| Java·React·DTO | 고치지 않는다. Java 주석 안의 구 테이블명도 AGENTS.md 규칙에 따라 그대로 둔다 |
| `TN_PM_PSG_WTNG_INFO` | 엑셀에 없다. 그대로 둔다 |
| `TN_PM_SMLT_STNG`의 `SLF_ID`, `PRNT_ID`, `FCLTY_OPNG_TR_SCRTY_CNTRL_RSRC_ID` | 삭제한다. INSERT와 SELECT에서 뺀다. UNION처럼 열 수를 맞춰야 하면 `CAST(NULL AS VARCHAR2(100)) AS 기존명`을 쓴다 |
| `TN_PM_SMLT_CKNCT_ATRB`의 컬럼명이 한글(`체크인카운터클로즈예정일시`)로 된 칸 | `CKNCT_CLOSE_PRNMNT_DT`로 본다 |
| `BOOTH_NO NUMBER(3)` → `CKNCT_ID VARCHAR2(4)` | 부스 순번을 문자로 저장한다. 저장은 `TO_CHAR(#{boothNo})`, 조회는 `TO_NUMBER(A.CKNCT_ID) AS BOOTH_NO`. 정렬과 비교도 `TO_NUMBER`로 한다 |
| 데이터로 저장된 구 이름 | 이력의 `TBL_NM`(`CastConfigSheet.tableNm`), `COL_NM`(물리 컬럼 키), `<choose test>` 키 문자열은 논리 키로 보고 바꾸지 않는다 |
| 시퀀스 | `SQ1_TN_PM_SMLT_RSLT`는 엑셀에 시퀀스 정보가 없어 그대로 둔다(매핑표 §C) |

## 3. 별칭 작성 규칙

1. **테이블명**: `PMOWN.구테이블 A` → `PMOWN.신테이블 A`. 테이블 별칭(A, B…)은 그대로 둔다.
2. **SELECT 목록**: 물리 컬럼만 바꾸고 결과 라벨은 기존 이름으로 둔다.
   - `A.KOS_RT` → `A.KOSK_RT AS KOS_RT`
   - 이미 별칭이 있으면(`A.APLY_SN AS APLY_SN`) 앞쪽만 바꾼다(`A.APLCN_SN AS APLY_SN`).
   - 식 안의 컬럼은 컬럼만 바꾼다(`NVL(A.CNCL_YN,'N') AS CNCL_YN` → `NVL(A.CNL_YN,'N') AS CNCL_YN`).
3. **인라인 뷰와 CTE**: 물리 테이블을 직접 읽는 **가장 안쪽 SELECT**에서 기존 이름으로 별칭을 준다. 바깥 쿼리의 참조는 그대로 둔다. 바깥 쿼리를 덜 건드리기 위해서다.
4. **WHERE·JOIN ON·GROUP BY·ORDER BY·PARTITION BY·HAVING**: 같은 SELECT 안에서는 별칭을 쓸 수 없으므로 새 물리 컬럼으로 바꾼다. 바깥 쿼리가 안쪽 별칭을 참조하는 경우만 그대로 둔다.
5. **INSERT·UPDATE·MERGE**: 대상 컬럼 목록, `SET` 좌변, `MERGE ON`은 새 이름으로 바꾼다. `#{param}` 이름은 절대 바꾸지 않는다.
6. **`SELECT *`, `A.*`**: 바뀌는 테이블을 직접 읽으면 컬럼을 나열하고 별칭을 붙인다(예: `CastExecutionMapper.retrievePropertySetRequest`의 `SELECT U.*`). 같은 Mapper 안 CTE의 `*`는 안쪽에서 별칭을 줬으면 그대로 둔다.
7. **`<choose>` 동적 컬럼·테이블**: `test` 조건 문자열은 그대로 두고 리터럴만 새 이름으로 바꾼다.
   - 예: `<when test='columnNm == "KOS_RT"'>A.KOSK_RT</when>`
   - 이 리터럴이 SELECT 목록에 들어가면 바깥에서 라벨을 확인한다.
8. **삭제된 컬럼**: §2 결정과 매핑표의 "삭제"를 따른다. 새 컬럼만 생기고 대응하는 구 컬럼이 없으면 NULL 허용이므로 손대지 않는다. 단, 대응 없는 새 `NOT NULL` 컬럼은 INSERT에 넣어야 한다(§4 도구가 잡는다).
9. **타입이 바뀐 컬럼**: 매핑표 §B ①을 따라 변환식을 넣고 라벨은 기존 이름으로 둔다(예: `TO_NUMBER(A.OPER_BGNG_HOUR) AS OPER_BGNG_HOUR`).
10. 새 주석은 별칭 방식 자체를 설명하는 데 쓰지 않는다. 타입 변환처럼 코드만 보고 이유를 알 수 없는 곳에만 짧게 단다.

## 4. 파일 구성과 도구

| 구분 | 경로 |
|---|---|
| 신규 정의(원천) | `PM_DB현행화.xlsx` |
| 매핑표 | `docs/plans/pm-db-std/mapping.md` (§A의 표가 도구 입력이다. 표 형식을 바꾸지 않는다) |
| 검사 도구 | `docs/plans/pm-db-std/tools/check_std.py` (1단계에서 작성하고 이후 단계에서 재사용) |
| 기존 물리 정의(참고) | `java/ddl/cast-ddl.sql`, `java/ddl/2026-09-02-atrb-pre-process.sql`, `java/ddl/2026-09-04-cast-config-set-management.sql` |
| 작업 폴더 | 세션 scratchpad |

Python은 `python -I -X utf8`로 실행한다. openpyxl이 없으므로 엑셀은 `zipfile`과 `xml.etree`로 읽는다(`xl/sharedStrings.xml`, `xl/worksheets/sheet1.xml`). 열은 `Entity Name, Table Name, Attribute Name, Column Name, Column Datatype, Default, Null Option, Sort, Is PK` 순서다.

`check_std.py` 요구사항 (실행: `python -I -X utf8 docs/plans/pm-db-std/tools/check_std.py [Mapper 파일…]`):
- 엑셀과 `mapping.md` §A의 표를 읽는다. `〃`는 윗행의 테이블을, `A / B` 형식의 칸은 같은 순서의 여러 쌍을 뜻한다. 첫 열에 여러 테이블이 쉼표로 나열된 행은 각 테이블에 같은 매핑을 적용한다.
- **잔존 검사**: 주석, `#{}`, `test` 속성을 뺀 SQL 본문에서 구 테이블명이 남았는지 본다. 구 컬럼명은 그 테이블(또는 그 테이블 별칭) 접두어로 남았는지 본다. `AS 구컬럼` 라벨과 예외 목록(`TN_PM_PSG_WTNG_INFO` 등)은 제외한다.
- **스키마 검사**: `PMOWN.표준테이블 별칭`을 해석해 `별칭.컬럼`이 엑셀의 해당 테이블에 있는지 본다(가능한 범위의 정적 검사). 접두어 없는 컬럼은 FROM 테이블이 하나일 때만 검사한다.
- **INSERT 검사**: 대상 컬럼 목록에 엑셀의 `NOT NULL`이면서 기본값이 없는 컬럼이 빠졌는지 본다.
- 결과는 파일, statement id, 행 번호로 출력한다. 0건이면 종료 코드 0이다.

1단계에서 만든 도구의 사용법과 한계는 다음과 같다.
- 파일을 주지 않으면 `java/mapper/*.xml` 전체를 검사한다. 결과 종류는 `TABLE`, `COLUMN`, `SCHEMA`, `NOTNULL`이다.
- `--labels HEAD <Mapper…>`: `<select>`마다 최상위 SELECT의 결과 라벨 목록을 기준 리비전과 비교한다(§6-4 보조 검사). 종류는 `LABEL`이다.
- 별칭은 정의된 괄호(서브쿼리) 범위에서 바깥쪽으로 찾는다. 그래서 같은 문장에서 별칭 A를 PM 테이블과 다른 소유자 테이블에 함께 써도 구분한다. PM 테이블이 아닌 대상(`GOOWN.…`, CTE, 인라인 뷰)의 별칭은 스키마 검사를 하지 않는다.
- `<sql>` 조각은 그 조각을 include하는 문장들의 테이블을 합쳐서 검사한다. `<choose>` 분기별 테이블은 구분하지 못하므로, 조각 안의 구 컬럼은 "어느 테이블에서는 구 컬럼이고 어느 테이블에도 유효하지 않을 때"만 잡는다.
- 접두어 없는 컬럼은 문장에 PM 테이블이 하나일 때만 잡는다. 같은 `<select>` 안에서 결과 라벨과 이름이 같은 토큰은 건너뛴다(ORDER BY 라벨 참조).
- 동적 컬럼 목록(`<include>`)을 쓰는 INSERT와 `<choose>` 분기마다 대상 테이블을 바꾸는 INSERT(`CastUserSmltMapper.insertRsrcMstr`)는 NOT NULL·스키마 검사를 하지 않는다. 분기 안의 컬럼은 직접 확인한다.

---

## 5. 단계별 작업

단계는 Mapper 파일 단위로 나눠 서로 겹치지 않게 했다. 단계마다 그 Mapper가 쓰는 모든 바뀌는 테이블을 끝까지 처리한다.

### 5.1 1단계: 검사 도구 + 설정·로그·대기결과

- **대상**: `CastConfigMapper.xml`, `CastApiLogMapper.xml`, `CastFcltWtngRsltMapper.xml`
- **테이블**: 속성적용 이력 3개(`TN_PM_SMLT_ATRB_APLCN`, `_DTL`, `_STNG`), `TN_PM_SMLT_SHOW_HR_ATRB`, `TN_PM_SMLT_CKNCT_TYPE_ATRB`, `TN_PM_SMLT_SRVC_ATRB`, `TN_PM_SMLT_PSG_FIX_PARA_CD`, `TN_PM_SMLT_CAST_LOG_STNG`, `TH_PM_SMLT_CAST_LOG`, `TN_PM_SMLT_FCLTY_WTNG_RSLT`
- **먼저 할 일**: §4의 `check_std.py`를 작성한다. 현재 저장소 전체에 돌려 잔존 건수 기준선을 §7에 적는다.
- **주의**:
  - `TN_PM_SMLT_ATRB_APLCN`(구 `TH_PM_SMLT_ATRB_APLY_HSTRY`)에는 `SRC_/TGT_FIX_ATRB_GROUP_ID`가 없다. `insertAplyHstry`에서 두 컬럼을 뺀다. `retrieveAplyHstryListBySet`은 `TN_PM_SMLT_ATRB_APLCN_STNG S`를 `APLCN_STNG_SN`으로 조인해 `S.ORGNL_FIX_ATRB_GROUP_ID AS SRC_FIX_ATRB_GROUP_ID`, `S.TRGT_FIX_ATRB_GROUP_ID AS TGT_FIX_ATRB_GROUP_ID`로 채운다.
  - `cfgTable`, `cfgValueCol*`의 `<choose>`는 리터럴만 바꾼다(`SHOW_UP_ATRB`, `KOS_RT`, `SRVC_HR`, `VL_TYPE`, `PRE_PRCS_YN`).
  - `CHG_BFR_VL`, `CHG_AFTR_VL`의 길이가 500에서 200으로 줄었다(매핑표 §B ②).
- **참조**: [Cast 설정](../implementation/cast-config.md), [CAST 연계](../implementation/cast-integration.md)의 로그 절, [10분 대기 결과](../implementation/wait-results.md)
- **완료 기준**: 세 파일에 대해 `check_std.py`가 0건이고, §6 공통 검사를 통과한다.

### 5.2 2단계: 시뮬레이션 설정·실행

- **대상**: `CastSmltMapper.xml`, `CastExecutionMapper.xml`
- **테이블**: `TN_PM_SMLT_STNG`, `TN_PM_SMLT_USER_MSTR`, 리소스 마스터와 속성 테이블명(`SCSH_EQPMNT`, `TRNS_SCSH_EQPMNT`, `ENTGT_DPTGT`, `SHOW_HR_ATRB`), 각 `*_MSTR.SMLT_PRCS_STTS_CD`, `SCHDL_ATRB_ID`, `ENTCNY_SRNG_ATRB_ID`
- **주의**:
  - STNG의 `SLF_ID`, `PRNT_ID`, `FCLTY_OPNG_TR_SCRTY_CNTRL_RSRC_ID`는 삭제한다(§2). `retrieveExecutionResources`의 UNION ALL에서 STNG 쪽은 `CAST(NULL AS VARCHAR2(100)) AS FCLTY_OPNG_TR_SCRTY_CNTRL_RSRC_ID`로 둔다. 일일 시뮬레이션은 환승보안검색 리소스 ID가 비게 되므로, 그 값을 쓰는 Java 경로를 찾아 §7에 영향을 적는다.
  - STNG의 `FCLTY_OPNG_EMI_RSRC_ID`(CAST `Emigration`)는 `FCLT_OPER_DPTCNY_RSRC_ID`로, `FCLTY_OPNG_IMMI_RSRC_ID`(CAST `Immigration`)는 `FCLTY_OPER_ENTCNY_SRNG_RSRC_ID`로 간다. 기존 DDL 주석이 틀렸으므로 CAST 리소스명을 기준으로 한다(`CastApiMapper.insertSimSet` 확인).
  - `retrieveSmltStng` 등에서 `SMLT_TYPE`, `SMLT_STTS`를 비교하는 WHERE는 새 컬럼으로 바꾼다. 비교하는 값(`'Auto'`, `'WhatIf'`, `'New'`)은 그대로 둔다.
  - `retrievePropertySetRequest`의 `SELECT U.*`는 컬럼을 나열한다(§3-6).
  - `SMLT_DMND_ID VARCHAR2(8)`에 `WI`+8자리(10자)가 들어가지 않는다. Mapper로는 해결할 수 없으므로 매핑표 §C의 차단 항목으로 둔다.
- **참조**: [CAST 연계](../implementation/cast-integration.md), [사용자 시뮬레이션](../implementation/user-simulation.md)의 실행·상태 절
- **완료 기준**: 1단계와 같다.

### 5.3 3단계: CAST 연계 Mapper

- **대상**: `CastApiMapper.xml` (1,817줄, 바뀌는 식별자가 가장 많다)
- **테이블**: 매핑표의 리소스 발행 대상 거의 전부(SCHDL, CKNCT, SBD, 각 FCLTY_OPNG, RPT_TMZN, CKNCT_SRVC/TYPE, PSG_FIX/SRVC_PARA_CD, SHOW_HR, STNG insert, USER_MSTR whatIf 조회, RSLT_DTL insert)
- **진행 방법**: 파일이 크므로 statement 묶음(리소스 조회 → What-If 제어 → 결과 저장 → 기타) 순서로 고친다. 묶음이 끝날 때마다 `check_std.py`를 돌린다.
- **주의**:
  - 리소스 CSV 열 별칭(`AS sideDoor`, `AS passport` 등 camelCase)은 그대로 두고 물리 컬럼만 바꾼다.
  - `SCHDL_ATRB.FRST_BAG_INPUT_DT`, `LAST_BAG_INPUT_DT`는 TIMESTAMP에서 VARCHAR2(12)로 바뀐다. 775·779행처럼 `TO_CHAR(…, fmt)` 등 날짜 함수를 쓰는 곳은 `TO_TIMESTAMP(col,'YYYYMMDDHH24MI')`로 감싸 같은 출력을 내게 한다(매핑표 §B ①).
  - `PSPRT` → `DOMPL_FRGNR_ENTCNY_SRNG_SE_CD`는 길이가 30에서 3으로 준다. 값은 `K` · `F` · `KF` 코드로 바꾸고, `retrieveFcltyOpngTblImmig`가 `CASE`로 CAST 카테고리 이름(`Korean` · `Foreigner` · `"Korean, Foreigner"`)을 되살린다(2026-12-21 정정).
  - `RSLT_DTL_REG_EXCL.SMLT_SN`은 NUMBER에서 VARCHAR2(10)로 바뀐다. 1,707행의 채번 `NVL(MAX(SMLT_SN),0) + 1`은 문자 비교에서 `'9' > '10'`이 되므로 `TO_CHAR(NVL(MAX(TO_NUMBER(SMLT_SN)),0) + 1)`로 바꾼다.
  - `insertSimSet`은 §2의 삭제 3개를 빼고 VALUES의 짝(`#{selfID}`, `#{parentID}`, `#{facilityOpeningTableTransferSecurityControlResourceID}`)도 함께 뺀다.
- **참조**: [CAST 연계](../implementation/cast-integration.md), [CAST 운항·체크인 원천](../implementation/cast-source-data.md)
- **완료 기준**: 1단계와 같다.

### 5.4 4단계: 사용자 시뮬레이션 조건

- **대상**: `CastUserSmltMapper.xml`, `CastFltPsgMapper.xml`, `CastDepMapper.xml`, `CastChknMapper.xml`
- **테이블**: `TN_PM_SMLT_USER_*` 6개(`OWNER_USER_ID`→`SMLT_USER_ID`, `EXCN_YMD`→`TRGT_YMD`), `TN_PM_SMLT_USER_CKNCT`(구 `…_CHKN_BOOTH_ALTMNT`), USER_MSTR insert, ENTGT_DPTGT, SCSH_EQPMNT_ATRB
- **주의**:
  - `EXCN_YMD`는 USER_* 조건 테이블에서만 `TRGT_YMD`로 바뀐다. `USER_MSTR`, `STNG`의 `EXCN_YMD`는 그대로 둔다. 일괄 치환을 하지 않는다.
  - 부스: §2 결정대로 `CKNCT_ID`에 순번을 문자로 저장하고 `TO_NUMBER`로 읽는다. `CastChknMapper`의 정렬(`ORDER BY …BOOTH_NO`)과 `CastUserSmltMapper` 248행의 `C.BOOTH_NO = B.BOOTH_NO` 조인 쪽 식을 함께 고친다.
  - `OPER_BGNG_HOUR`, `OPER_END_HOUR`는 USER_CKNCT와 USER_DPTGT_OPER_HR에서 NUMBER(2)에서 VARCHAR2(2)로 바뀐다. 산술·범위 비교는 `TO_NUMBER`로 하고 저장은 `LPAD(TO_CHAR(#{x}),2,'0')`처럼 형식을 정한다. 형식(`'07'`인지 `'7'`인지)은 매핑표 §C에서 DA에 확인한다. 회신 전에는 2자리 0 채움으로 둔다.
  - `AJMT_TYPE_CD DEFAULT 'RATIO'`가 `AJMT_MTHD_CD`(기본값 없음)로 바뀐다. INSERT가 값을 넣는지 확인하고, 없으면 `'RATIO'`를 명시한다.
  - `SMLT_STTS`의 기본값 `'New'`도 없어진다. `insertUserReq`는 이미 `'New'`를 넣는다.
  - `CastUserSmltMapper`가 `SCHDL_ATRB`의 `FRST_BAG_INPUT_DT`, `LAST_BAG_INPUT_DT`(VARCHAR2(12)로 바뀜)를 복사하거나 저장하는 곳(109~191행 부근)은 원천이 날짜면 `TO_CHAR(x,'YYYYMMDDHH24MI')`로 맞춘다. 3단계 조회 쪽 변환과 형식을 같게 한다.
  - `CastChknMapper`의 `TN_PM_PSG_WTNG_INFO`는 그대로 둔다.
- **참조**: [사용자 시뮬레이션](../implementation/user-simulation.md), [공용 Queue·혼잡등급·슬롯](../implementation/congestion.md)
- **완료 기준**: 1단계와 같다.

### 5.5 5단계: 조회 Mapper + 전체 마감

- **대상**: `CastDsbdMapper.xml`, `CastResourceConditionMapper.xml`, `CastSmltExcnRptMapper.xml`
- **변경 없음 확인**: `CastDepHallMapper`, `CastFcltMapper`, `CastMapMapper`, `CastSlfchknMapper`, `UserMapper` (계획 수립 시 분석으로는 바뀌는 식별자가 없다. 도구로 다시 확인한다)
- **마감 작업**:
  1. `check_std.py`를 `java/mapper/*.xml` 전체에 돌려 0건인지 확인한다(예외: `TN_PM_PSG_WTNG_INFO`).
  2. 구현 문서의 테이블·컬럼명을 표준명으로 갱신한다(`docs/implementation/*.md`의 SQL 예시와 계약 설명, `java-security.md`의 `<choose>` 예시). 구 이름이 화면이나 DTO 계약을 설명하면 "DTO 라벨은 기존 이름 유지"를 한 줄 덧붙인다.
  3. 매핑표 §C의 DA 확인 목록을 회신 상태로 갱신한다. 회신이 반영 가능한 상태로 왔으면 이 단계에서 반영한다.
  4. 실제 백엔드에서 사용자가 돌려 볼 smoke test 목록을 §7에 정리한다(단계별 핵심 statement id).
- **완료 기준**: 전체 Mapper가 도구 0건, §6 공통 검사 통과, 문서 갱신 완료.

---

## 6. 검증

이 저장소에는 Oracle, MyBatis 실행 환경이 없다. 정적 검사로 확인하고 실제 DB 검증은 백엔드 환경에서 사용자가 한다.

단계마다 커밋 직전에 실행한다.

1. `python -I -X utf8 docs/plans/pm-db-std/tools/check_std.py <대상 Mapper>`가 0건이다.
2. XML 형식 검사: `python -I -c "import sys,xml.etree.ElementTree as E;[E.parse(f) for f in sys.argv[1:]]" java/mapper/<대상>.xml`
3. `rg -n '\$\{' --glob '*.xml' java/mapper`에서 주석 줄을 빼고 0건이다.
4. `git diff`를 검토한다. statement id, `parameterType`, `resultType`, `#{…}` 이름, `<choose test>` 문자열은 바뀌지 않아야 한다. SELECT 라벨이 기존과 같아야 한다.
   - 보조 검사: `python -I -X utf8 docs/plans/pm-db-std/tools/check_std.py --labels HEAD <대상 Mapper>`가 0건이다.
5. 타입 검사, lint, React 회귀검사는 실행하지 않는다(Mapper XML과 문서만 바뀐다). 커밋 보고에 생략 이유를 적는다.
6. 실제 DB 확인이 필요한 statement는 §7에 적어 사용자에게 넘긴다.

## 7. 진행 기록

단계가 끝날 때마다 아래에 날짜, 결과, 다음 단계로 넘길 내용(도구 변경점, 새로 정한 처리 방식, DA 회신 반영 여부, 실제 DB 확인이 필요한 statement)을 적는다.

- 2026-12-20: 계획을 세웠다. 범위는 `java/mapper`만이다. `TN_PM_PSG_WTNG_INFO`는 유지한다. STNG의 `SLF_ID`, `PRNT_ID`, 환승보안검색 리소스는 삭제한다. 한글 컬럼명은 `CKNCT_CLOSE_PRNMNT_DT`로 본다. `BOOTH_NO`는 순번을 문자로 저장한다. 매핑 근거는 기존 DDL(`java/ddl/cast-ddl.sql` 등)과 Mapper SQL, 신규는 엑셀이다. DDL에 없는 테이블(`TN_PM_BDPSG_ANCE_RSLT`, `TN_PM_PSG_PRCS_GRD`, `TN_PM_PSG_DPTCNY_TRNS_PRFMNC`)은 Mapper 사용 컬럼과 엑셀을 직접 대조했고 바뀌는 컬럼이 없다.
- 2026-12-20 1단계 완료.
  - **도구**: `docs/plans/pm-db-std/tools/check_std.py`를 만들었다. 사용법과 한계는 §4에 있다. 일부러 틀린 SQL을 넣은 시험 Mapper로 확인했다. 서브쿼리의 다른 소유자 별칭, 구 컬럼, 없는 컬럼, INSERT NOT NULL 누락, UPDATE SET 오류를 모두 잡았다.
  - **기준선**(수정 전 `java/mapper` 전체): 509건(COLUMN 417, NOTNULL 40, TABLE 52, SCHEMA 0). NOTNULL은 모두 구 컬럼명 때문에 생긴 것으로, 컬럼을 바꾸면 사라진다.

    | Mapper | 건수 | Mapper | 건수 |
    |---|---|---|---|
    | CastApiMapper | 126 | CastDepMapper | 27 |
    | CastConfigMapper | 104 | CastResourceConditionMapper | 19 |
    | CastUserSmltMapper | 69 | CastFltPsgMapper | 18 |
    | CastExecutionMapper | 38 | CastFcltWtngRsltMapper | 15 |
    | CastSmltMapper | 36 | CastSmltExcnRptMapper | 10 |
    | CastChknMapper | 32 | CastDsbdMapper | 8 |
    | | | CastApiLogMapper | 7 |

  - **수정**: 대상 3개 파일이 0건이고 `--labels HEAD`도 0건이다. 전체는 383건이 남았다(COLUMN 319, NOTNULL 29, TABLE 35). XML 형식 검사와 `${}` 검사를 통과했다. statement id, `parameterType`, `resultType`, `#{}` 이름, `<choose test>` 문자열은 바뀌지 않았다.
  - **처리 방식**:
    - `retrieveAplyHstryListBySet`은 `TN_PM_SMLT_ATRB_APLCN_STNG S`를 `APLCN_STNG_SN`으로 INNER JOIN해 `SRC_/TGT_FIX_ATRB_GROUP_ID`를 채운다. 세트 이력과 상세 이력에는 같은 `sourceId`와 `BASE_FIX_ATRB_GROUP_ID`가 들어가므로(`CastConfigServiceImpl` 383·421행) 값이 같다.
    - `insertAplyHstry`에서 두 컬럼과 VALUES의 `#{srcFixAtrbGroupId}`, `#{tgtFixAtrbGroupId}`를 뺐다. DTO 필드는 그대로 둔다.
    - `insertAplyHstryDtl`이 `COL_NM`에 넣는 `#{columnNm}` 값은 §2 결정대로 구 이름(`KOS_RT` 등) 논리 키를 그대로 저장한다.
    - `CastFcltWtngRsltMapper.retrieveFcltWtngRsltList`는 원래 별칭 없이 컬럼명이 라벨이었다. 바뀐 6개 컬럼에만 `AS 구컬럼`을 붙였다.
  - **2단계 이후 참고**: `TN_PM_SMLT_FCLTY_ENTGT_DPTGT`(구 `FCLTY_OPNG_DPTGT_ATRB`)와 `SCSH_EQPMNT_ATRB`는 `CastResourceConditionMapper`, `CastSmltExcnRptMapper`, `CastDsbdMapper`에도 나온다(5단계 대상).
  - **실제 DB 확인 필요**(백엔드 환경):
    - Cast 설정: 카테고리 복제(`insertFromGroup`), 값 수정(`updateAtrbValue`), 운영 반영(`insertAplySetHstry`, `insertAplyHstry`, `insertAplyHstryDtl`).
    - 이력: 이력 조회(`retrieveAplySetHstryList`, `retrieveAplyHstryListBySet`, `retrieveAplyHstryDtlList`), 되돌리기(`updateAplySetHstryCancel`, `updateAplyHstryCancelBySet`).
    - 체크인 유형 시트의 `KOS_RT`, `SRVC_HR` 값 수정과 서비스 시트의 `VL_TYPE` 수정.
    - CAST 로그: 설정 조회(`retrieveSettings`)와 저장(`insertLog`).
    - 10분 대기 결과: 적재(`insertFcltWtngRsltList`)와 조회(`retrieveFcltWtngRsltList`).
- 2026-12-20 2단계 완료.
  - **수정**: 대상 2개 파일이 0건이다(수정 전 74건: COLUMN 68, TABLE 6). 전체는 309건이 남았다(COLUMN 251, NOTNULL 29, TABLE 29). XML 형식 검사, `${}` 검사, `git diff --check`를 통과했다. statement id, `parameterType`, `resultType`, `#{}` 이름, `<choose test>` 문자열은 바뀌지 않았다.
  - **`--labels HEAD` 2건(의도된 변경)**:
    - `retrieveSmltStng`: §2 결정대로 `SLF_ID`, `PRNT_ID`, `FCLTY_OPNG_TR_SCRTY_CNTRL_RSRC_ID`를 SELECT에서 뺐다. UNION이 아니므로 NULL 라벨을 두지 않았다.
    - `retrievePropertySetRequest`: `SELECT U.*`를 컬럼 나열로 바꿨다(§3-6). `UserSmltReqDto` 필드 전부와 감사 컬럼, 구 `QUEUE_DT`·`EXCT_DT`·`END_DT` 라벨을 넣었다. 구 `CKNCT_TYPE_CNTRL_RSRC_ID`는 삭제됐고 신규 `SMLT_RSLT_ID`는 DTO 필드가 없어 넣지 않았다.
  - **처리 방식**:
    - `retrieveExecutionResources`의 STNG 쪽은 `CAST(NULL AS VARCHAR2(100)) AS FCLTY_OPNG_TR_SCRTY_CNTRL_RSRC_ID`로 둔다. UNION ALL의 라벨은 첫 SELECT가 정하므로 USER_MSTR 쪽은 물리 컬럼만 바꾸고 별칭을 붙이지 않았다.
    - STNG의 `FCLTY_OPNG_EMI_RSRC_ID`는 `FCLT_OPER_DPTCNY_RSRC_ID`, `FCLTY_OPNG_IMMI_RSRC_ID`는 `FCLTY_OPER_ENTCNY_SRNG_RSRC_ID`로 매핑했다(§5.2).
    - `reserveRsrcNo`의 `<when test="kind == 'FS'">` 분기에서 리소스 원천 테이블명과 ID 컬럼을 바꿨다(`SCHDL/CKNCT/SBD_ATRB`의 `SCHDL_ATRB_GROUP_ID` → 각 `*_ATRB_ID`, 보안검색·환승보안검색·입국심사 테이블과 ID, `SHOW_HR_ATRB`).
  - **환승보안검색 리소스 ID 영향**: `SmltStngDto.fcltyOpngTrScrtyCntrlRsrcId`, `slfId`, `prntId`를 읽는 Java 코드는 없다. 일일 실행의 리소스 참조를 쓰는 `CastSmltExcnRptAssembler.rsrcIdList`, `CastSmryServiceImpl.retrieveUserExclFltCnt`, `CastUser*Cond`도 이 필드를 쓰지 않는다. 환승보안검색 ID를 쓰는 `CastPropertySetRenderer.renderUserPropertySet`과 `CastSetResourceHandler.validateUserResult`는 `UserSmltReqDto`(USER_MSTR의 `FCLTY_OPER_TRNS_SCSH_EQPMNT_ID`)에서 읽으므로 영향이 없다.
  - **도구 한계(3단계 이후 참고)**: 같은 `<select>` 안에서 결과 라벨과 이름이 같은 토큰을 건너뛰므로, 인라인 뷰의 `MIN(SMLT_TYPE) AS SMLT_TYPE`처럼 라벨과 같은 이름의 구 컬럼을 식 안에서 읽으면 잡지 못한다. 이번에는 6곳을 직접 고쳤다. 단계마다 바뀌는 구 컬럼명을 `rg --pcre2 '(?<!AS )(?<![A-Z_.])구컬럼(?![A-Z_])'`로 한 번 더 확인한다.
  - **차단 항목**: `SMLT_DMND_ID VARCHAR2(8)`(매핑표 §C-1)은 이 단계에서 읽기(`retrievePropertySetRequest`)만 한다. INSERT는 3·4단계 Mapper에 있다.
  - **실제 DB 확인 필요**(백엔드 환경):
    - 실행 설정 조회: `retrieveSmltStng`(일일·What-If 구분 `smltType` 조건 포함), `retrieveBaseSmltId`, `hasModel`.
    - 실행 목록·요약: `retrieveSmltFlfmt`, `retrieveSmltFlfmtList`, `retrieveSmltFlfmtSmry`(사용자 요청 상태 `New`/`Failed`/`Cancelled`와 일일 `Auto` 행이 함께 나오는지).
    - 대기 요청 삭제: `deleteWaitingUserSmlt`.
    - 리소스 번호 할당: `reserveRsrcNo`(`kind`=`FS`, `PS` 모두).
    - 실행 리소스 참조: `retrieveExecutionResources`(일일·사용자 실행 각각), `retrievePropertySetRequest`(PS500~998 사용자 PropertySet 렌더링).
- 2026-12-20 3단계 완료.
  - **수정**: `CastApiMapper.xml`이 0건이다(수정 전 126건: COLUMN 112, TABLE 14). 리소스 조회 → What-If 제어 → 결과 저장 순서로 묶음마다 도구를 돌렸다. 전체는 183건이 남았다(COLUMN 139, NOTNULL 29, TABLE 15, 4·5단계 Mapper만 남음). XML 형식 검사, `${}` 검사, `git diff --check`를 통과했다. statement id, `parameterType`, `resultType`, `<choose test>` 문자열은 바뀌지 않았다. `#{}`는 `insertSimSet`에서 계획대로 `#{selfID}`, `#{parentID}`, `#{facilityOpeningTableTransferSecurityControlResourceID}` 3개만 빠졌다.
  - **`--labels HEAD` 1건(의도된 변경)**: `retrieveUserReqByFsRsrcId`의 `SELECT *`를 컬럼 나열로 바꿨다(§3-6). 도구가 잡지 않은 곳이라 직접 찾았다. 목록과 라벨은 2단계 `CastExecutionMapper.retrievePropertySetRequest`와 같다.
  - **처리 방식**:
    - 사용자 FS(`retrieveFlightSchedule`의 `otherwise`)는 안쪽 `SELECT A.*`를 바깥이 쓰는 컬럼 나열로 바꿨다. `ALN_TYPE_CD AS ALN_CTGRY`, `SMLT_GATE_TYPE_CD AS GATE_TYPE`로 라벨을 맞췄다.
    - `FRST_BAG_INPUT_DT`, `LAST_BAG_INPUT_DT`는 같은 안쪽 SELECT에서 `TO_TIMESTAMP(col, 'YYYYMMDDHH24MI') AS 구컬럼`으로 바꿨다. 바깥 `TO_CHAR(…, 'YYYY-MM-DD"T"HH24:MI":00.000"')`와 `= ''` 비교는 그대로다. 4단계 저장 형식도 `YYYYMMDDHH24MI`로 맞춰야 한다(매핑표 §C-5).
    - `insertSimResultDtlRegExcl`의 `SMLT_SN` 채번은 `TO_CHAR(NVL(MAX(TO_NUMBER(SMLT_SN)),0) + 1)`로 바꿨다.
    - `insertSimSet`은 삭제 3개 컬럼과 VALUES 짝을 뺐다. `FCLTY_OPNG_EMI_RSRC_ID`는 `FCLT_OPER_DPTCNY_RSRC_ID`, `FCLTY_OPNG_IMMI_RSRC_ID`는 `FCLTY_OPER_ENTCNY_SRNG_RSRC_ID`로 넣는다(2단계 조회와 같은 매핑). STNG의 `CKNCT_ALCTN_RSRC_ID`는 이름이 같아 그대로 둔다.
    - `retrievePropertySetSvc`의 인라인 뷰 `VL_TYPE`(SRVC_ATRB)은 라벨과 이름이 같아 도구가 잡지 못했다. `VL_TYPE_CD AS VL_TYPE`로 직접 고쳤다.
    - 리소스 CSV 열 별칭(camelCase)과 바깥 쿼리의 인라인 뷰 라벨 참조(`Y.CHKN_TYPE_DTL_INFO`, `AA.VL_TYPE` 등)는 그대로 둔다.
  - **도구 한계(4·5단계 참고)**: 도구는 `SELECT *`·`A.*`를 잡지 않는다. 단계마다 `rg -n 'SELECT\s+(\w+\.)?\*' <대상 Mapper>`로 확인한다.
  - **차단 항목**: `SMLT_DMND_ID VARCHAR2(8)`(매핑표 §C-1). `CastApiMapper`는 USER_MSTR을 ID로 조회·수정·삭제만 하고 INSERT는 하지 않는다. INSERT는 4단계 `CastUserSmltMapper.insertUserReq`에 있다.
  - **실제 DB 확인 필요**(백엔드 환경):
    - 리소스 목록: `retrieveResourceInformation`(`GenericTable`의 보안검색·환승보안검색·리포팅 시간그룹, 사용자 FS·CA·SBD 존재 여부).
    - 사용자 리소스 발행: `retrieveFlightSchedule`(FS002~, `baggageT1`·`baggageT2` 형식), `retrieveCounterAllocation`(CA002~와 환승 체크인 행), `retrieveSelfCheckInCountAndBagDrop`(SBD002~).
    - PropertySet: `retrievePropertySetSvc`, `retrievePropertySetPax`, `retrievePropertySetPaxDtl`, `retrievePropertySetId`.
    - GenericTable: `retrieveCheckInCounterServiceTime`, `retrieveCheckinType`, `retrieveFcltyOpngTblDptg`, `retrieveFcltyOpngTblEmig`, `retrieveFcltyOpngTblImmig`(`passport` 따옴표), `retrieveFcltyOpngTblScrtyCntrl`, `retrieveFcltyOpngTblTrnstScrtyCntrl`, `retrieveRptStngHrGroupCntrl`.
    - What-If: `retrieveWhatIfCntrl`, `updateWhatIfDefinitionTableStts`, `checkWhatIfIdList`, `deleteWhatIfDefinitionTable`, `retrieveUserReqByFsRsrcId`, `updateUserReqFinished`.
    - 결과 저장: `insertSimSet`(일일·사용자 실행), `insertSimResultDtl`, `insertSimResultDtlRegExcl`(같은 `SMLT_ID`로 10건 넘게 쌓일 때 채번).
- 2026-12-20 4단계 완료.
  - **수정**: 대상 4개 파일이 0건이다(수정 전 146건: COLUMN 107, NOTNULL 29, TABLE 10). `--labels HEAD`도 0건이다. 전체는 37건이 남았다(COLUMN 32, TABLE 5, 5단계 Mapper만 남음. NOTNULL은 0건). XML 형식 검사, `${}` 검사, `git diff --check`를 통과했다. statement id, `parameterType`, `resultType`, `#{}` 이름, `<choose test>` 문자열은 바뀌지 않았다.
  - **도구 변경**: `insertRsrcMstr`는 `<choose>` 분기마다 대상 테이블과 컬럼 목록 앞부분이 달라서 첫 분기만 컬럼 목록으로 읽혀 NOTNULL 오탐 2건이 났다. 컬럼 목록 안에 다른 `PMOWN.` 테이블이 나오면 `<include>`처럼 판정하지 않게 했다(§4). 이 문장의 `PRCS_STTS_CD` → `SMLT_PRCS_STTS_CD`, 보안검색 마스터 테이블·ID·명 컬럼은 직접 고쳤다.
  - **처리 방식**:
    - USER_* 조건 테이블의 `OWNER_USER_ID`, `EXCN_YMD`만 `SMLT_USER_ID`, `TRGT_YMD`로 바꿨다. `insertUserReq`(USER_MSTR)의 `EXCN_YMD`와 `CastChknMapper`의 XML 주석(`STNG.EXCN_YMD`)은 그대로다. 이 4개 Mapper 밖에서 USER_* 조건 테이블을 읽는 곳은 없다.
    - `retrieveSaveDt`, `hasCurrentConditions`는 UNION ALL의 첫 SELECT에서 `SMLT_USER_ID AS OWNER_USER_ID`, `TRGT_YMD AS EXCN_YMD`로 라벨을 주고, 나머지 SELECT는 물리 컬럼만 바꿨다. 바깥 WHERE는 그대로다. 접두어 없는 다중 테이블이라 도구가 잡지 못하는 곳이다.
    - 부스: 저장은 `TO_CHAR(#{booth.boothNo})`, 조회는 `TO_NUMBER(A.CKNCT_ID) AS BOOTH_NO`, 정렬은 `TO_NUMBER(A.CKNCT_ID)`다. `insertCknctAtrb`의 `C.BOOTH_NO = B.BOOTH_NO`는 B가 바인드 값(`UserSmltRsrcSnapshotDto.ChknBoothAltmntRow`의 `int`)으로 만든 CTE이고 C는 `CAOWN.TN_CA_CKNCT`의 `ROW_NUMBER`라 숫자끼리 비교한다. USER_CKNCT를 읽지 않으므로 고치지 않았다.
    - `OPER_BGNG_HOUR`, `OPER_END_HOUR`: 저장은 `LPAD(TO_CHAR(#{x}), 2, '0')`(`'00'`~`'24'`), 조회는 `TO_NUMBER`(DEP는 기존대로 `NVL(…, 0)`)다. 형식은 DA 회신 전 2자리 0 채움이다(매핑표 §C-5). `insertCknctAtrb`, `insertDptgtAtrb`의 `LPAD(B/H.OPER_…_HOUR, …)`는 바인드 CTE라 그대로다.
    - `insertSchdlAtrbFromDaily`의 `FRST/LAST_BAG_INPUT_DT`는 원천(`CastApiMapper.dailyFlightScheduleRows`의 `ARVL_DT + n/1440`)이 DATE라 `TO_CHAR(…, 'YYYYMMDDHH24MI')`로 저장한다. 3단계 조회의 `TO_TIMESTAMP(…, 'YYYYMMDDHH24MI')`와 형식이 같다. `insertSchdlAtrbFromSrc`는 SCHDL_ATRB끼리 복사라 그대로다.
    - `insertDptgtAtrb`의 `LANE_RAW`는 표준 테이블을 직접 읽는 곳에서 `T.SPECL_DPTGT_YN AS SD_DR`, `T.FCLT_CERT_CD AS FCLT_RCG`로 라벨을 주고, 같은 SELECT의 `CASE`·`PARTITION BY`는 새 컬럼으로 바꿨다. 바깥 `R.`·`L.` 참조는 그대로다.
    - `updateSchdlAtrbCknctRange`의 `SELECT A.*`(SCHDL_ATRB)는 MERGE `USING` 안쪽 값이고 바깥은 이름이 바뀌지 않은 컬럼(`ARR_DEP_SE_CD`, `FLTNM`, `DEP_ARR_YMD`, `DEP_ARR_HM`, `ALN_CD`, `TMNL_ID`, `PREDC_HM`)만 읽어서 나열하지 않았다.
    - `AJMT_MTHD_CD`: 엑셀에도 기본값 `'RATIO'`가 있다(§5.4의 "없어진다"는 틀렸다. 매핑표 비고를 고쳤다). `insertUserFltPsg`, `updateUserFltPsg`는 원래 `'RATIO'`를 넣는다. `insertUserReq`는 `SMLT_STTS_CD`에 `'New'`를 넣는다.
  - **차단 항목**: `insertUserReq`가 `SMLT_DMND_ID VARCHAR2(8)`에 `WI`+8자리(10자)를 넣으므로 DA가 길이를 늘리기 전에는 사용자 시뮬레이션 요청 등록이 실패한다(매핑표 §C-1).
  - **실제 DB 확인 필요**(백엔드 환경):
    - 조건 저장·조회: 체크인(`insertUserChknIslandList`, `insertUserChknBoothAltmntList`, `retrieveUserChknIslandList`, `retrieveUserChknBoothAltmntList`의 부스 순서), 출국장(`insertUserDepList`, `insertUserDepOperHrList`, `retrieveUserDepList`, `retrieveUserDepOperHrList`), 항공편 여객(`insertUserFltPsg`, `updateUserFltPsg`, `retrieveUserFltPsg`, `insertUserFltPsgHourList`, `retrieveUserFltPsgHourList`)과 각 delete. 이관된 기존 시각 값이 `'7'`이어도 `TO_NUMBER`로 읽힌다.
    - 저장 시각·조건 존재: `retrieveSaveDt`, `hasCurrentConditions`.
    - 기준값 조회: `CastDepMapper.retrieveScCntList`, `retrieveBaseLaneCntList`, `CastChknMapper.retrieveChknBoothOperList`(사용자 CA 분기).
    - 실행 등록과 리소스 스냅샷: `insertUserReq`(요청 ID 8자리), `insertRsrcMstr`(5개 `rsrcTable` 분기), `insertSchdlAtrbFromDaily`(`FRST/LAST_BAG_INPUT_DT` 저장 값이 12자리인지), `insertSchdlAtrbFromSrc`, `insertCknctAtrb`, `updateSchdlAtrbCknctRange`, `insertSbdAtrb`, `insertSbdAtrbKiosk`, `insertDptgtAtrb`, `countScrtyCntrlDiffFromDaily`, `insertScrtyCntrlAtrb`.
- 2026-12-20 5단계 완료(마감).
  - **수정**: 대상 3개 파일이 0건이다(수정 전 37건: COLUMN 32, TABLE 5). `java/mapper/*.xml` 18개 전체도 0건이다(기준선 509건). `--labels HEAD`도 0건이다. XML 형식 검사(18개), `${}` 검사, `git diff --check`를 통과했다. statement id, `parameterType`, `resultType`, `#{}` 이름, `<choose test>` 문자열은 바뀌지 않았다.
  - **변경 없음 확인**: `CastDepHallMapper`, `CastFcltMapper`, `CastMapMapper`, `CastSlfchknMapper`, `UserMapper`는 도구 0건이고, 구 컬럼명 `rg` 보조 검사(§5.2 기록의 패턴)에도 걸리는 곳이 없다.
  - **처리 방식**:
    - 세 파일 모두 WHERE·JOIN·식 안의 물리 컬럼과 테이블명만 바꿨다. 결과 라벨은 원래 계산식 별칭(`BGN_DT`, `OPER_BGNG_HOUR`, `GNRL_SRCH_CNTOM` 등)이라 새로 붙인 `AS`는 없다.
    - `CastResourceConditionMapper.retrieveIslands`의 UNION ALL 두 번째 SELECT(SBD_ATRB)는 `SBD_OPER_BGNG_DT`, `SBD_OPER_END_DT`를 읽고 라벨은 첫 SELECT가 정한다.
    - 보조 검사에 걸린 `retrieveBooths`의 `ORDER BY BOOTH_NO`는 결과 라벨 참조라 그대로 둔다. `CastSmltExcnRptMapper`의 `SELECT B.*`, `SELECT R.*`는 CTE·인라인 뷰를 읽으므로 그대로 둔다.
  - **문서 갱신**: `docs/implementation/`의 `cast-config.md`, `cast-integration.md`, `cast-source-data.md`, `congestion.md`, `java-security.md`(`<choose>` 예시 리터럴과 `test` 키 유지 설명), `user-simulation.md`, `wait-results.md`의 테이블·컬럼명을 표준명으로 바꿨다. DTO 계약과 이어지는 곳(`WTNG_PSEC_SUM`, `SMLT_REQ_ID`)에는 라벨 유지를 적었다. `STNG`·`USER_MSTR`의 `EXCN_YMD`는 바뀌지 않으므로 그대로 둔다.
  - **새로 확인한 영향**: `FcltWtngRsltRowConverter.MAX_METRIC_VALUE`는 12자리(`999_999_999_999L`) 기준이다. 표준 DB는 `NUMBER(10)`이라 10자리를 넘는 값은 Java 검사를 지나 DB 저장에서 실패한다. 10분 구간의 여객 수와 초 합계가 10자리에 이를 가능성은 낮다고 보고 Java는 고치지 않고 매핑표 §B ②(§C-7)로 둔다.
  - **DA 확인 목록**: §C-1을 뺀 6건은 회신이 없다. §C-1(`SMLT_DMND_ID` 길이)은 2026-12-20 요청 ID에서 `WI` 접두어를 빼 8자리로 맞춰 해소했다(`CastExcnContext.requestId`, ALTER 스크립트 §5-2).
  - **실제 DB smoke test**(백엔드 환경, 표준 DDL 적용 후). 단계별 상세 목록은 위 1~4단계 기록에 있고, 아래는 화면 흐름 순서의 핵심 statement다.
    1. Cast 설정(1단계): `CastConfigMapper.updateAtrbValue` → 운영 반영 `insertAplySetHstry`·`insertAplyHstry`·`insertAplyHstryDtl` → 이력 `retrieveAplyHstryListBySet`(원본·대상 그룹 ID가 채워지는지) → 되돌리기 `updateAplyHstryCancelBySet`.
    2. 일일 실행과 결과 수신(2·3단계): `CastExecutionMapper.retrieveExecutionResources` → CAST 리소스 발행 `CastApiMapper.retrieveResourceInformation`·`retrieveFcltyOpngTbl*` → 결과 저장 `insertSimSet`·`insertSimResultDtl`·`insertSimResultDtlRegExcl` → `CastFcltWtngRsltMapper.insertFcltWtngRsltList` → 로그 `CastApiLogMapper.insertLog`.
    3. 요약보기(5단계): `CastDsbdMapper.retrieveSmltIdByYmd`(`Auto`·`WhatIf`) → `retrieveChknAlnAssignmentList`(사용자 CA 분기) → `retrieveScrtyOpenCountList` → `CastFcltWtngRsltMapper.retrieveFcltWtngRsltList`.
    4. 사용자 시뮬레이션 조건(4·5단계): `CastResourceConditionMapper.retrieveFlightHours`·`retrieveIslands`·`retrieveBooths`·`retrieveGates`·`retrieveDepartureHours` → 조건 저장 `CastUserSmltMapper.insertUserChknBoothAltmntList`·`insertUserDepOperHrList`·`insertUserFltPsg` → 재조회 `retrieveUserChknBoothAltmntList`(부스 순서)·`retrieveSaveDt`.
    5. 사용자 실행(4·3·2단계): `CastUserSmltMapper.insertUserReq` → `insertRsrcMstr`·`insertSchdlAtrbFromDaily`(`FRST/LAST_BAG_INPUT_DT` 12자리) → `CastApiMapper.retrieveFlightSchedule`(사용자 FS의 `baggageT1`·`baggageT2`)·`retrieveCounterAllocation`·`retrieveSelfCheckInCountAndBagDrop` → `CastExecutionMapper.retrievePropertySetRequest` → What-If `updateWhatIfDefinitionTableStts`·`updateUserReqFinished`.
    6. 실행경과 팝업(5단계): `CastSmltExcnRptMapper.retrieveExclFltCnt`·`retrieveExclFltList`(사용자 실행, 출국장 터미널 조건)·`retrieveFltList`·`retrieveChknHourList`(사용자 CA의 2359 → 24시).

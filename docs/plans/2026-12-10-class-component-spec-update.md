# 클래스컴포넌트설계서(PM) 현행화 계획

`클래스컴포넌트설계서_PM.docx`의 CAST 시뮬레이션 실행·결과 섹션을 현행 소스(`java/cast`, `java/castapi`)에 맞게 갱신한다. 세션 하나에서 한 단계씩 진행한다.

## 작업 원칙 (필수 — 모든 단계에 적용)

1. **새 서식을 만들지 않는다. 기존 산출물에 있는 템플릿만 재사용한다.**
   - 표·행·문단·셀 구조는 원본 docx에 이미 있는 것을 복제해서 텍스트만 바꾼다.
   - 원본에 없는 표 형태, 열, 문단 스타일, 글꼴·색·굵기, 소제목 단계, 표기 형식을 새로 추가하지 않는다.
   - 표현할 방법이 기존 템플릿에 없으면 새 서식을 만들지 말고 기존 형식 안에서 줄글로 처리하거나 생략한다.
2. **업무적으로 너무 세세한 내용은 과감히 생략한다. 소스 내용을 전부 옮기려 하지 않는다.**
   - 오퍼레이션과 업무로직은 설계서 독자가 흐름을 이해할 수준(핵심 단계 3~5줄 정도)으로 요약한다.
   - 계산식, 분기 세부 조건, 예외 처리 세부, 내부 상수, 로그 세부 같은 구현 디테일은 적지 않는다.
   - 데이터 표는 오퍼레이션을 이해하는 데 필요한 주요 SQL·테이블·조건 컬럼만 적는다. 보조성 SQL(채번, 존재 확인, 단건 재조회 등)과 부수 컬럼은 묶거나 생략해도 된다.
   - §6의 Mapper·SQL 목록은 추적 출발점이다. 목록에 있다고 모두 기재할 필요는 없다.

## 진행 상태

| 단계 | 대상 섹션 | 상태 | 초안 |
|---|---|---|---|
| 1단계 | 9. PM-010109-01C, 10. PM-010109-02C | 반영 완료 | `docs/plans/class-spec/stage1-draft.md` |
| 1단계 추가 | 7. PM-010107-01C 갱신, PM-010109-01C(구 9번) 삭제 | 반영 완료 | `docs/plans/class-spec/stage1b-draft.md` |
| 1단계 ID 정리 | PM-010109-02C → 01C, 03C → 02C | 반영 완료 | `docs/plans/class-spec/stage1c-draft.md` |
| 2단계 | 14. PM-010301-01C, 15. PM-010302-01C, 16. PM-010303-01C, 17. PM-010305-01C | 반영 완료 | `docs/plans/class-spec/stage2-draft.md` |
| 3단계 | 22. PM-010501-01C, 23. PM-010502-01C, 24. PM-010503-01C, 25. PM-010505-01C | 반영 완료 | `docs/plans/class-spec/stage3-draft.md` |

상태 값: 대기 → 초안 작성 → 초안 확인 → 반영 완료

섹션 번호는 결과 docx 기준이다. 2026-12-10에 PM-010109-01C(구 9번)를 지워 그 뒤 섹션이 원본보다 하나씩 작다(원본 10번 → 9번). 같은 날 남은 두 컴포넌트의 ID도 `PM-010109-02C` → `01C`(CAST Restful API), `03C` → `02C`(시뮬레이션 결과)로 바꿨다. §6.1과 §7의 1단계 기록은 삭제·ID 변경 전 번호와 ID로 적혀 있다.

---

## 0. 세션 시작 방법

사용자가 "N단계 진행해줘"라고 요청하면 아래 순서로 진행한다.

1. 이 문서의 "작업 원칙", §1~§5(공통)와 §6.N(해당 단계), §7(진행 기록)만 읽는다. 다른 단계 절은 읽지 않는다.
2. §6.N의 "읽을 소스"와 "참조 문서"를 읽고 오퍼레이션·SQL을 추적한다.
3. §5.2 형식으로 초안 md를 작성하고, 사용자에게 초안 확인을 요청한 뒤 **멈춘다.**
4. 사용자가 확인(수정 요청 포함)하면 초안을 고친 다음 §5.3 절차로 결과 docx에 반영한다.
5. §5.4 검증 후 위 "진행 상태" 표와 §7 진행 기록을 갱신한다.

초안 확인과 반영은 같은 세션에서 끝낸다. 세션이 끊겼으면 "진행 상태"와 §7을 보고 이어서 진행한다.

## 1. 목표와 범위

- 대상 섹션의 **클래스 리스트, 컨트롤러·서비스·데이터(Mapper) 명세**를 현행 코드 기준으로 다시 쓴다.
- 대상 외 섹션, 1장 컴포넌트 리스트, 목차는 건드리지 않는다.
- 참고 소스 경로는 `java/cast`, `java/castapi`, `java/mapper/*.xml`이다.

## 2. 확정된 결정 사항

| 항목 | 결정 |
|---|---|
| 산출 방식 | 단계마다 md 초안 → 사용자 확인 → docx XML 직접 반영(서식 유지) |
| 결과 파일 | 원본은 보존하고 `클래스컴포넌트설계서_PM_현행화.docx`에 단계별로 누적 반영 |
| 10번(02C) 범위 | (a) CAST 결과 수신·적재(`saveResult`) + (b) 실행 모니터링(`CastMntrController`). 실행 리포트(`retrieveSmltExcnRpt`)는 14·22번 요약보기 쪽에 둔다 |
| 공유 클래스 | `CastSmryController`처럼 여러 섹션이 쓰는 클래스는 섹션마다 **그 화면이 호출하는 오퍼레이션만** 적는다 |
| 기재 클래스 | 컨트롤러·서비스·Mapper만 기재한다. Assembler, `service/support`, `domains`, `castapi/domains`, `castapi/log` 등 보조 클래스는 클래스 리스트·업무로직·참고사항 어디에도 언급하지 않는다 |
| 보조 클래스 경유 SQL | 보조 클래스를 거쳐 호출되는 Mapper SQL도 해당 오퍼레이션이 쓰는 데이터이므로 데이터 표에는 포함한다(클래스 이름만 숨긴다) |
| 범위 밖 Mapper | `java/cast`·`java/castapi` 밖 패키지 Mapper(예: `adtOperHrMngMapper`)는 기재하지 않는다 |
| 개요 표 | 컴포넌트 ID·컴포넌트명·화면ID·유스케이스ID는 유지한다. 컴포넌트 설명만 현행 기능과 어긋나면 고친다 |
| 1장·목차 | 그대로 유지 |

## 3. 파일·경로

| 구분 | 경로 |
|---|---|
| 원본(수정 금지) | `클래스컴포넌트설계서_PM.docx` |
| 결과 | `클래스컴포넌트설계서_PM_현행화.docx` (1단계 시작 시 없으면 원본을 복사해 만든다) |
| 초안 | `docs/plans/class-spec/stageN-draft.md` |
| 덤프 도구 | `docs/plans/class-spec/tools/dump_docx.py` |
| 반영 헬퍼 | `docs/plans/class-spec/tools/docx_spec.py` (1단계에서 작성, 2·3단계에서 재사용) |
| 작업 폴더 | 세션 scratchpad (압축 해제·덤프 결과 등 임시 파일) |

Python은 `python -I`로 실행한다. `lxml`이 설치되어 있다. LibreOffice·pandoc은 없다.

## 4. 서식 규칙 (템플릿 섹션에서 정리)

템플릿으로 참고한 섹션: 11(PM-010110-01C), 18~21(PM-010401~010404-01C), 42~44(PM-020162~020164-01C). 서식이 헷갈리면 덤프에서 이 섹션을 다시 확인한다.

### 4.1 섹션 구조

```
N. PM-xxxxxx-xxC (화면명)        ← 문단 스타일 11Char21Char1Char1CharCharChar
  컴포넌트 개요                    ← 스타일 21
  [개요 표]
  클래스 리스트                    ← 스타일 21
  [클래스 리스트 표]
  클래스 명세                      ← 스타일 21
    컨트롤러                       ← 스타일 30
    [컨트롤러 표]
    서비스                         ← 스타일 30
    [서비스 표]
    데이터                         ← 스타일 30
    [데이터 표]
```

- 같은 종류의 클래스가 여러 개면 **소제목(스타일 30)은 하나만 두고 그 아래에 `표1 → 빈 문단 → 표2 …`로 잇는다**(선례: 4번 PM-010104-01C 여객정보 데이터 관리). 소제목을 표마다 반복하면 목차 번호가 `11.3.1 컨트롤러`, `11.3.2 컨트롤러`로 갈라진다(2026-12-10 사용자 지적).
- 순서: 컨트롤러 전부 → 서비스 전부 → 데이터 전부.

### 4.2 개요 표

`컴포넌트 ID | 값 | 공통여부 | N` / `컴포넌트명` / `컴포넌트 설명` / `화면ID` / `유스케이스ID` (5행, 값 셀은 3칸 병합)

### 4.3 클래스 리스트 표

헤더 `클래스 | 클래스 명` + 클래스당 1행. 순서는 컨트롤러 → 서비스 → Mapper.
클래스 명 패턴: `<업무명> 컨트롤러`, `<업무명> 서비스`, `<업무명> Mapper`.

### 4.4 컨트롤러 표

```
클래스 | <클래스> | 클래스명 | <클래스명>
클래스 설명 | <업무> 정보를 관리하는 로직 처리에 대하여 서비스 클래스 위임 및 처리결과를 View에 전달하는 클래스
```

### 4.5 서비스 표

```
클래스 | <인터페이스> | 클래스명 | <클래스명>
클래스 설명 | <설명>
구현체 | <Impl 클래스>
오퍼레이션                         ← 병합 행
[오퍼레이션 셀]                    ← 오퍼레이션마다 중첩 표 1개(5행)
```

오퍼레이션 중첩 표(5행):

```
오퍼레이션명 | <메서드명> | 설명 | <한 줄 설명>
파라미터유형:설명 | <Dto> : <설명>
리턴값유형:설명 | <타입> : <설명>
비즈니스 처리
1.입력값 Validation / <@NotNull: 항목, @Size(max = n): 항목 또는 N/A> / 2.업무로직 / 1) ... / 3.참고사항 / - N/A
```

- 마지막 행은 한 셀 안에 줄마다 문단 하나다.
- Validation은 DTO의 Bean Validation 애너테이션 기준으로 쓴다. 없으면 `N/A`.
- 파라미터는 컨트롤러가 받는 DTO 기준이다. 오버로드는 컨트롤러가 호출하는 공개 진입점 하나로 적는다.
- 업무로직은 "~한다." 문장으로, 코드 흐름이 아니라 업무 처리 순서를 적는다. 보조 클래스 이름은 쓰지 않는다.

### 4.6 데이터 표

```
네임스페이스 | <Mapper> | 네임스페이스명 | <Mapper 한글명>
처리내용                           ← 병합 행
[처리내용 셀]                      ← 줄마다 문단 하나
```

처리내용 줄 형식:

```
[sqlId]                  ← 같은 테이블을 쓰는 SQL은 [a, b]로 묶을 수 있다
- 테이블: TN_A, TN_B     ← 스키마 접두어 생략
- 조건:
[TN_A]                   ← 테이블이 2개 이상일 때만 테이블별 소제목
COL_NM := 한글컬럼명
```

- 컬럼은 주요 WHERE·JOIN 조건 컬럼과 INSERT·UPDATE 대상의 핵심 컬럼만 적는다. SELECT 목록 전체나 부수 컬럼은 적지 않는다("작업 원칙" 2).
- 한글 컬럼명 출처 우선순위: Mapper XML 주석 → DTO 필드 주석 → 기존 docx의 같은 컬럼 표기 → `docs/specs/` → 표준 약어 해석. 표준 약어로 추정한 경우 초안에 `[확인필요]`를 붙인다.

## 5. 작업 절차

### 5.1 덤프

```bash
python -I docs/plans/class-spec/tools/dump_docx.py 클래스컴포넌트설계서_PM.docx <scratchpad>/orig.txt
python -I docs/plans/class-spec/tools/dump_docx.py 클래스컴포넌트설계서_PM_현행화.docx <scratchpad>/cur.txt
```

대상 섹션은 `grep -n "^\[P:11Char.*PM-010109-01C ("`처럼 본문 제목 스타일로 찾고(스타일 없이 찾으면 목차 줄도 걸린다) 그 범위만 읽는다.

### 5.2 초안 md 형식

초안은 docx 반영 입력으로도 쓰므로 아래 형식을 그대로 지킨다. 코드 블록 한 줄이 docx 문단 하나가 된다.

````markdown
## 9. PM-010109-01C (시뮬레이션 실행 관리 - CAST Restful API)

### 컴포넌트 개요
- 컴포넌트 설명: <변경 시에만 적는다. 유지하면 "유지">

### 클래스 리스트
| 클래스 | 클래스 명 |
|---|---|
| CastApiController | CAST Express 연계 API 컨트롤러 |

### 컨트롤러: CastApiController
- 클래스명: ...
- 클래스 설명: ...

### 서비스: CastApiService
- 클래스명: ...
- 클래스 설명: ...
- 구현체: CastApiServiceImpl

#### 오퍼레이션: retrieveResourceInformation
- 설명: ...
- 파라미터유형:설명: ...
- 리턴값유형:설명: ...
```text
1.입력값 Validation
- N/A
2.업무로직
1) ...
3.참고사항
- N/A
```

### 데이터: CastApiMapper
- 네임스페이스명: ...
```text
[retrieveResourceInformation]
- 테이블: ...
- 조건:
COL := 한글명
```
````

초안 맨 위에는 "기존 대비 변경 요약"(클래스 교체·추가·삭제, 오퍼레이션 증감)과 `[확인필요]` 목록을 둔다.

### 5.3 docx 반영

1. 결과 docx를 scratchpad에 압축 해제한다(`zipfile.extractall`, `unzip` 사용 금지).
2. `docx_spec.py`로 `word/document.xml`을 lxml로 편집한다.
   - 섹션은 제목 문단 텍스트 `PM-xxxxxx-xxC (`로 찾고, 다음 같은 스타일 제목 전까지를 범위로 본다.
   - 표·행·문단은 **기존 요소를 deepcopy해서 텍스트만 바꾼다.** 새 서식을 만들지 않는다.
     - 클래스 리스트: 데이터 행(`w:tr`) 복제
     - 클래스 여러 개: 종류마다 스타일 30 소제목 하나 + 표 복제, 표 사이에는 4번 섹션의 표 사이 빈 문단 복제
     - 오퍼레이션: 오퍼레이션 중첩 표와 그 사이 빈 문단 패턴을 기존 셀(예: 11번 서비스 표)과 같게 복제
     - 비즈니스 처리·처리내용 셀: 기존 줄 문단을 역할별(`[sqlId]`, `- 테이블`, 컬럼 줄 등)로 샘플링해 복제
   - 텍스트 교체 시 첫 `w:r`의 `w:rPr`를 유지하고 나머지 run은 지운다. `w:t`에는 `xml:space="preserve"`를 단다.
   - 복제한 요소의 `w14:paraId`·`w14:textId` 속성은 지운다(중복 ID 방지).
   - 저장은 `xml_declaration=True, encoding='UTF-8', standalone=True`.
3. 다시 압축해 결과 docx를 덮어쓴다(`[Content_Types].xml`을 맨 앞에 둔다).
4. 2단계부터는 `docx_spec.py`를 그대로 쓰고, 부족한 기능만 추가한다.

### 5.4 검증

- 결과 docx를 다시 덤프해 대상 섹션이 초안과 일치하는지 비교한다.
- 대상 외 범위(대상 섹션 밖의 덤프 줄)가 반영 전 덤프와 같은지 `diff`로 확인한다.
- `lxml`로 `document.xml` 파싱, zip 무결성을 확인한다.
- 렌더링 도구가 없으므로 서식 확인은 사용자가 Word로 연다. 반영 보고에 이 점을 적는다.
- 커밋은 사용자가 요청할 때만 한다. 문서·도구 변경이므로 검사는 diff와 공백 오류 확인만 한다.

---

## 6. 단계별 작업

### 6.1 1단계 — 10. PM-010109-02C, 11. PM-010109-03C

**참조 문서**: [CAST 연계](../implementation/cast-integration.md), [CAST 운항·체크인 원천](../implementation/cast-source-data.md), [10분 대기 결과](../implementation/wait-results.md), `docs/castrest-api-log.md`, `docs/cast-api-service-analysis.md`

**사전 작업**: 결과 docx가 없으면 원본을 복사해 만든다. `docx_spec.py`를 작성한다.

#### 10. PM-010109-02C (CAST RESTful API) — 자료 제공

| 구분 | 현행 대상 |
|---|---|
| 기존 | `PMRestController` / `CastRestService` / `CastRestMapper` (전부 교체) |
| 컨트롤러 | `CastApiController` (`/castrest/rest/json`): `REQ_GetResourceInformation.do`, `REQ_GetResource.do`. `REQ_SetResource.do`는 11번, `*_Test.do`(GET 테스트용)는 제외 |
| 서비스 | `CastApiService`/`CastApiServiceImpl`: `retrieveResourceInformation`, `retrieveResource` · `CastApiLogService`/`CastApiLogServiceImpl`: `retrieveSettings`, `saveLog` |
| Mapper | `CastApiMapper`: 자료 정보·자료 조회 SQL(`retrieveResourceInformation`, `retrieveFlightSchedule`, `retrieveCounterAllocation`, `retrieveSelfCheckInCountAndBagDrop`, `retrievePropertySet*`, `retrieveCASTExModel`, `retrieveCASTModel`, `retrieveCheckInCounterServiceTime`, `retrieveCheckinType`, `retrieveFcltyOpngTbl*`, `retrieveRptStngHrGroupCntrl`, `retrieveWhatIfCntrl`, `selectBaseYmdForCalibration` 등) · `CastExecutionMapper`: `retrievePropertySetRequest` · `CastApiLogMapper`: `retrieveSettings`, `insertLog` |

**읽을 소스**: `java/castapi/controller/CastApiController.java`, `java/castapi/service/**`, `java/castapi/mapper/*.java`, `java/mapper/CastApiMapper.xml`, `java/mapper/CastApiLogMapper.xml`, `java/cast/mapper/CastExecutionMapper.java`, `java/mapper/CastExecutionMapper.xml`. `retrieveResource`가 자료 종류별로 어떤 SQL을 쓰는지는 `castapi/domains/CastResourceRenderer.java`, `CastPropertySetRenderer.java`, `castapi/service/statics/*`에서 추적한다(이름은 문서에 쓰지 않는다).

#### 11. PM-010109-03C (시뮬레이션 결과) — 결과 수신·적재 + 실행 모니터링

| 구분 | 현행 대상 |
|---|---|
| 기존 | `CastSmltRsltController` / `CastSmltRsltService` / `CastSmltRsltMapper` (전부 교체) |
| 컨트롤러 | `CastApiController`: `REQ_SetResource.do` · `CastMntrController` (`/cast/mntr`): `retrieveSmltExecSmry`, `retrieveSmltExecList`, `retrieveSmltExecDetail`, `cancelUserSmlt` |
| 서비스 | `CastApiService`/`CastApiServiceImpl`: `saveResult` · `CastMntrService`/`CastMntrServiceImpl`: 위 4개 |
| Mapper | `CastApiMapper`: `checkCASTModel`, `retrieveNewCastModelId`, `insertCASTModel`, `updateCASTModel`, `retrieveModelInfo`, `checkFcltCdList`, `insertSimSet`, `insertSimResultDtl`, `insertSimResultDtlRegExcl`, `insertAtchFile`, `retrieveIdMaxPk`, `updateWhatIfDefinitionTableStts`, `checkWhatIfIdList`, `deleteWhatIfDefinitionTable`, `retrieveUserReqByFsRsrcId`, `updateUserReqFinished` · `CastExecutionMapper`: `hasModel` · `CastSmltMapper`: `retrieveSmltFlfmtSmry`, `retrieveSmltFlfmtList`, `retrieveSmltFlfmt`, `deleteWaitingUserSmlt` · 결과 수신 뒤 시설 대기 결과 적재가 이어지면 `CastFcltWtngRsltMapper`도 포함 |

**읽을 소스**: `CastApiServiceImpl.saveResult`와 결과 처리 흐름(`castapi/domains/CastSetResourceHandler.java`), `java/cast/controller/CastMntrController.java`, `java/cast/service/CastMntrService.java`, `java/cast/service/impl/CastMntrServiceImpl.java`, `java/cast/mapper/CastSmltMapper.java`, `java/mapper/CastSmltMapper.xml`, `java/mapper/CastApiMapper.xml`

**초안에서 확인할 것**: 11번 개요 표의 컴포넌트 ID가 원본에 `PM-010109-06C`로 잘못 적혀 있다. `03C`로 고칠지 사용자에게 묻는다.

**완료 기준**: 10·11번 섹션이 초안과 일치하고, 대상 외 덤프가 반영 전과 같다. `docx_spec.py`가 커밋 가능한 상태로 남아 있다.

### 6.2 2단계 — 14·15·16·17 (일일 시뮬레이션 결과)

**참조 문서**: [요약보기](../implementation/dashboard.md), [공용 Queue·혼잡등급·슬롯](../implementation/congestion.md), [혼잡해소 시나리오](../implementation/queue-clearance.md), [10분 대기 결과](../implementation/wait-results.md)

**공통**: 네 섹션 모두 컨트롤러는 `CastSmryController`(`/cast`), 서비스는 `CastSmryService`/`CastSmryServiceImpl`이다. 일일과 사용자 결과는 같은 API를 쓰고 검색 DTO의 `smltId`로 구분한다. 기존 클래스(`EstmAnalRsltMngeController`, `SimRsltMainRptMapper`, `SimRsltWorkRptMapper`, `PaxCicRslt*`, `PaxDgRslt*` 등)는 전부 교체한다.

| 섹션 | 오퍼레이션 (엔드포인트) | 출발점 Mapper |
|---|---|---|
| 14. PM-010301-01C 결과 조회(요약보기) | `retrieveDailySmltBaseInfo`, `retrieveDailySmltHeader`, `retrieveDailySmltTmnlSmry`, `retrieveDailySmltTmnlRsltByTime`, `retrieveDailySmltFcltCard`, `retrieveFcltQueueScenario`, `retrieveSmltExcnRpt` (`/cast/smry/*`) | `CastDsbdMapper`, `CastSmltMapper`, `CastSmltExcnRptMapper`, `CastExecutionMapper`, `CastFltPsgMapper`, `CastChknMapper`, `CastDepMapper`, `CastSlfchknMapper`, `CastFcltWtngRsltMapper` |
| 15. PM-010302-01C 맵형태 조회 | `retrieveSmltMap` (`/cast/map/retrieveSmltMap`) | `CastMapMapper`, `CastDsbdMapper` 등 |
| 16. PM-010303-01C 체크인카운터 혼잡도 | `retrieveChknCounter` (`/cast/chkn-counter/retrieveChknCounter`) | `CastChknMapper`, `CastDsbdMapper` 등 |
| 17. PM-010305-01C 출국장 혼잡도 | `retrieveDepHall` (`/cast/dep-hall/retrieveDepHall`) | `CastDepMapper`, `CastDsbdMapper` 등. `java/mapper/CastDepHallMapper.xml`은 대응 Java 인터페이스가 없으므로 namespace를 확인해 실제 사용 여부를 판단한다 |

**읽을 소스**: `java/cast/controller/CastSmryController.java`, `java/cast/service/CastSmryService.java`, `java/cast/service/impl/CastSmryServiceImpl.java`, 오퍼레이션별로 거치는 `service/impl/smry/*`·`service/support/*`·`domains/*`(SQL 추적용), 해당 Mapper 인터페이스와 `java/mapper/*.xml`, 검색 DTO(`DsbdSearchDto`, `FcltQueueScenarioSearchDto`, `MapSearchDto`, `ChknCounterSearchDto`, `DepHallSearchDto`). 화면별 호출 API는 `react/src/api/pm/endpoints.ts`와 각 페이지에서 확인한다.

**작성 규칙**: 같은 Mapper·SQL이 여러 섹션에 나오면 섹션마다 다시 적는다(섹션 단독으로 읽히게 한다). 3단계에서 재사용하므로 오퍼레이션 설명은 일일·사용자 구분 없이 쓸 수 있는 문장과 일일 전용 문장을 구분해 둔다.

**완료 기준**: 14~17번 섹션이 초안과 일치하고, 1단계 반영분과 대상 외 덤프가 반영 전과 같다.

### 6.3 3단계 — 22·23·24·25 (사용자 시뮬레이션 결과)

**선행 조건**: 2단계 반영 완료. `stage2-draft.md`를 바탕으로 작성한다.

**참조 문서**: [사용자 시뮬레이션](../implementation/user-simulation.md), 2단계 참조 문서

| 섹션 | 2단계 대응 | 차이 |
|---|---|---|
| 22. PM-010501-01C 결과 조회 | 14번 | 기준정보는 `retrieveUserSmltBaseInfo`. 사용자 대시보드(`DashboardPage key="user"`)가 실제 호출하는 오퍼레이션만 남긴다 |
| 23. PM-010502-01C 맵형태 조회 | 15번 | 사용자 시뮬레이션 `smltId`로 조회 |
| 24. PM-010503-01C 체크인카운터 혼잡도 | 16번 | 위와 같음 |
| 25. PM-010505-01C 출국장 혼잡도 | 17번 | 위와 같음 |

**읽을 소스**: `CastSmryServiceImpl.retrieveUserSmltBaseInfo`와 사용자 분기(`retrieveUserExclFltCnt` 등), `react/src/App.tsx`의 `/rui/pm/user-smlt/*` 라우트와 해당 페이지의 API 호출, 사용자 결과에서 SQL이 달라지는 지점(`CastExecutionMapper.retrieveExecutionResources` 등)

**작성 규칙**: 2단계 초안 문장을 "사용자 시뮬레이션 결과" 기준으로 바꾸고, 사용자 결과에서만 쓰는 SQL·조건을 추가한다.

**완료 기준**: 22~25번 섹션이 초안과 일치하고, 이전 단계 반영분과 대상 외 덤프가 반영 전과 같다. 최종 결과 docx를 사용자가 Word로 확인한다.

---

## 7. 진행 기록

단계가 끝날 때마다 아래에 날짜, 결과, 다음 단계로 넘길 내용(정한 표기, `[확인필요]` 처리 결과, `docx_spec.py` 변경점)을 적는다.

- 2026-12-10: 계획 수립. 결정 사항 §2 확정. 덤프 도구 `tools/dump_docx.py` 작성.
- 2026-12-10: 1단계 반영 완료. 결과 docx를 원본에서 복사해 만들고 10·11번을 `stage1-draft.md` 그대로 반영했다. 검증 결과 초안 항목이 모두 순서대로 들어갔고, 대상 외 덤프와 `document.xml` 외 zip 항목은 반영 전과 같으며, `paraId` 중복이 없다.
  - 11번 개요 표 컴포넌트 ID를 `PM-010109-06C` → `PM-010109-03C`로 고쳤다(사용자 확인).
  - 정한 표기: 컬럼 한글명은 DDL 주석보다 기존 docx 표기를 우선한다(DDL 주석에 사진 판독 오류가 섞여 있다. 예: `PSG_FCLT_CD` "제출시설코드" → 여객시설코드). 표준 약어로 추정한 `OPER_YMD`(운영일자), `CKNCT_SRVC_ATRB_ID`(체크인카운터서비스속성아이디), `PLCY_BGNG_DT`·`PLCY_END_DT`(정책시작·종료일시), `CAST_LOG_TYPE_CD`(로그유형코드)는 초안 표기대로 반영했다. 2·3단계에 같은 컬럼이 나오면 이 표기를 쓴다.
  - 범위 정리: 주요 원천만 적고 참조성 조인(`TN_CA_*` 코드 테이블 등)은 뺐다. 채번·참조 보조 SQL(`nextSmltId`, `retrievePropertySetId`)과 시설 대기 결과 계산용 조회 SQL은 생략했다.
  - `docx_spec.py` 사용법: `python -I -X utf8 docs/plans/class-spec/tools/docx_spec.py <결과.docx> <stageN-draft.md>`. 초안의 `## N. PM-...` 섹션마다 대상 섹션을 다시 쓰고 docx를 그 자리에서 덮어쓴다(zip은 메모리에서 다시 묶는다).
    - 바깥 표(개요·클래스 리스트·컨트롤러·서비스·데이터)는 대상 섹션 자신의 표를 복제한다.
    - 오퍼레이션 중첩 표와 셀 안 줄 문단의 역할별 서식은 `TEMPLATE_SECTION`(PM-020163-01C, 44번)에서 가져온다.
    - 대상 섹션의 첫 스타일 30 소제목부터 마지막 데이터 표까지를 새 구성으로 바꾼다. 종류(컨트롤러·서비스·데이터)마다 소제목 하나를 두고 표 사이에 빈 문단을 넣는다. 소제목·표 원본은 섹션 안 종류별 첫 쌍이고, 표 사이 빈 문단은 `MULTI_TABLE_SECTION`(PM-010104-01C, 4번)에서 가져온다.
    - 같은 날 소제목을 표마다 반복하던 첫 반영을 사용자 지적으로 고쳤다. 원본을 다시 복사해 재반영했고, 소제목 외 내용은 첫 반영과 같다.
    - 빈 줄 규칙: 비즈니스 처리는 `2.`·`3.` 앞, 처리내용은 두 번째 이후 `[sqlId]` 앞과 `- 조건:` 바로 뒤가 아닌 `[테이블]` 소제목 앞에 둔다.
    - 컴포넌트 설명이 `유지`면 바꾸지 않고, 컴포넌트 ID 항목이 있으면 바꾼다.
  - 서식 확인: 렌더링 도구가 없어 Word에서 직접 열어 확인해야 한다.
- 2026-12-10: 2단계에 앞서 사용자 요청으로 1단계 추가 범위를 정했다. 7번(PM-010107-01C)은 시설물 매핑 화면이 호출하는 `CastFcltController`·`CastFcltService`·`CastFcltMapper` 기준으로 다시 쓰고, 9번(PM-010109-01C)은 현행 코드에 대응 클래스·화면이 없어 제거 대상으로 확인했다. 초안은 `stage1b-draft.md`.
- 2026-12-10: 1단계 추가 반영 완료. 사용자 확인으로 7번은 초안 그대로 반영하고, PM-010109-01C는 본문 섹션과 1장 컴포넌트 리스트 행을 함께 지웠다. 검증 결과 덤프 차이는 컴포넌트 리스트 행 1줄, 7번 섹션, 삭제한 섹션뿐이며, `document.xml` 외 zip 항목은 반영 전과 같고 `paraId` 중복이 없다.
  - 삭제로 그 뒤 섹션 번호가 하나씩 당겨져 이 문서의 진행 상태·§2·§4·§6.2·§6.3 번호를 결과 docx 기준으로 고쳤다.
  - 목차는 Word 필드라 도구로 고치지 않았다. Word에서 목차 필드 업데이트(전체 목차 업데이트)를 해야 삭제한 섹션 항목과 번호가 반영된다.
  - `docx_spec.py`: 초안의 `## 삭제: PM-xxxxxx-xxC` 줄로 본문 섹션과 컴포넌트 리스트 행을 지우는 기능을 넣었다. 삭제 범위 밖에 짝이 있는 책갈피, 구역 나누기, 컴포넌트 리스트 행의 세로 병합이 있으면 멈춘다.
  - 잔재 DTO `java/cmmn/dto/FixParaDto.java`, `FixParaSearchDto.java`는 문서 범위 밖이라 그대로 두었다.
- 2026-12-10: 사용자 결정으로 `PM-010109-02C` → `01C`, `03C` → `02C`로 ID를 바꿨다(`stage1c-draft.md`). 바꾼 곳은 본문 제목, 개요 표 컴포넌트 ID, 1장 컴포넌트 리스트 행이고 컴포넌트명·화면ID·유스케이스ID·섹션 번호는 그대로다. 다른 산출물(요구사항 추적표 등)의 ID는 사용자가 고친다. 검증 결과 덤프 차이는 이 6곳뿐이고, `document.xml` 외 zip 항목은 반영 전과 같으며 `paraId` 중복이 없다. 목차는 Word 필드 업데이트로 갱신한다.
  - `stage1-draft.md`의 반영 지시(`## N. PM-...`, 컴포넌트 ID)를 새 ID로 고쳤다. 고치지 않으면 재실행 시 CAST API 내용이 새 02C(시뮬레이션 결과) 섹션에 덮어써진다.
  - `docx_spec.py`: `## ID변경: 기존 -> 새` 지시를 넣었다. 제목의 목차 책갈피를 지키려고 run 구조는 두고 ID 텍스트만 바꾸며, 새 ID가 이미 있으면 멈춘다. 삭제 지시는 `## 삭제: ID (제목)`으로 바꿔 본문 제목이 다르면 멈추게 했다(지운 ID를 새 01C가 다시 쓰므로 `stage1b-draft.md` 재실행 시 CAST API 섹션을 지우지 않게 한다).
  - `docx_spec.py` 버그 수정: 이미 반영한 섹션(소제목 하나 아래 표 여러 개)을 다시 반영하면 마지막 소제목 다음 표만 지워 나머지 표가 중복으로 남았다. 섹션의 마지막 표까지 지우도록 고쳤다. 2단계부터 수정 요청을 받아 같은 초안을 다시 반영해도 된다.
  - 재실행 검증: 현재 결과 docx에 `stage1-draft.md`를 다시 반영해도 덤프가 같다. 결과 docx는 누적 산출물로 쓰고 원본부터 다시 만들지 않는다. 다시 만들어야 하면 원본 개요 표의 `06C` 오류 때문에 순서를 지킨다: `stage1-draft.md`(ID 변경 전 지시, git 이력) → `stage1b-draft.md` → `stage1c-draft.md`.
- 2026-12-10: 2단계 반영 완료. 14~17번을 `stage2-draft.md` 그대로 반영했다. 검증 결과 초안 항목 537개가 대상 범위에 순서대로 들어갔고, 대상 외 덤프(1단계 반영분 포함, 표 번호 제외)와 `document.xml` 외 zip 항목은 반영 전과 같으며 `paraId` 중복이 없다. `docx_spec.py`는 바꾸지 않았다.
  - 사용자 확인: 14번 컴포넌트 설명 변경, `TOT_YMD := 집계일자`, `BDPSG_ANCE_YMD := 탑승객예고일자`는 초안대로 반영했다. `CTY_NM`(`TN_GO_WTHCN_INFO`)은 한글명이 확실하지 않아 조건 컬럼에서 뺐다. 3단계에 같은 컬럼이 나오면 이 처리를 따른다.
  - 정한 범위: `<choose>`로 일일·사용자 원천이 갈리는 SQL은 일일 분기 테이블만 적었다. 정적 `UNION`으로 두 원천을 함께 읽는 SQL(`retrieveSmltFlfmt`, `retrieveExecutionResources`)은 둘 다 적었다. 3단계에서는 사용자 분기 테이블(`TN_PM_SMLT_CKNCT_ATRB`, `TN_PM_SMLT_SCHDL_ATRB`, 실행경과의 사용자 출국장 조건 등)을 추가한다. 일일 전용 문장은 `stage2-draft.md`의 "3단계 재사용 메모"에 정리했다.
  - 생략: `retrieveUserSmltBaseInfo`(22번), `CastDepHallMapper.xml`(Java 인터페이스·호출처 없음), 출국장 운영시간(범위 밖 `adtOperHrMngMapper`), 15번 매출 권한 확인의 사용자 권한 조회(참고사항에만 기재).
- 2026-12-10: 3단계 반영 완료. 22~25번을 `stage3-draft.md` 그대로 반영했다(사용자 확인). 검증 결과 초안 항목 603개가 대상 범위에 순서대로 들어갔고, 대상 외 덤프(1·2단계 반영분 포함, 표 번호 제외)와 `document.xml` 외 zip 항목은 반영 전과 같으며 `paraId` 중복이 없다. `docx_spec.py`는 바꾸지 않았다.
  - 사용자 확인: 22번에 상단 실행자 표시용 `CastMntrController`·`CastMntrService`(`retrieveSmltExecDetail`)를 넣었다. `CastResourceConditionMapper` 한글명은 `CAST 실행 조건 Mapper`로 정했다. 22번 컴포넌트 설명은 14번처럼 혼잡해소 시나리오와 실행경과를 넣어 고쳤다. `TN_PM_SMLT_SCHDL_ATRB`의 `DEP_ARR_YMD`·`DEP_ARR_HM`은 한글명이 없어 뺐다.
  - 정한 범위: 사용자 실행은 항상 자체 체크인 배정 자료를 발행하므로 `<choose>` SQL은 사용자 분기 테이블만 적었다. 22번은 일일 전용 `retrieveSmltIdByYmd`를 빼고, 실행경과의 출국장 운영 자료를 `CastDepMapper` 대신 `CastResourceConditionMapper`로 적었다. 23·25번은 15·17번과 SQL이 같다. 2단계처럼 기준정보 조회는 23~25번에 적지 않았다.
  - 코드 관찰(문서는 코드대로 적음): 사용자 결과의 체크인카운터 아일랜드 목록과 출국장 운영시간은 발행 자료가 아니라 실행 일자의 운영 원천을 읽는다.
  - 최종 서식 확인과 목차 필드 업데이트는 Word에서 한다.

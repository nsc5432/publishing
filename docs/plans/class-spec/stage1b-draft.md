# 1단계 추가 초안 — 7. PM-010107-01C, 9. PM-010109-01C(제거 검토)

2단계에 앞서 1단계 범위 밖의 두 섹션을 정리한다. 7번은 시설물 매핑 화면(`react/src/modules/pm/pages/facilityMap/FacilityMap.tsx`)이 호출하는 백엔드 클래스 기준으로 다시 쓰고, 9번은 현행 코드에 대응 기능이 없어 제거 여부를 확인한다.

## 기존 대비 변경 요약

### 7. PM-010107-01C (시설물 매핑 관리)

- 클래스 교체: `FcltMpngController` → `CastFcltController`(`/cast/fclt`), `FcltMpngService` → `CastFcltService`, `FcltMpngMapper` → `CastFcltMapper`
- 오퍼레이션: `retrieveFcltMpng`, `saveFcltMpng` → `retrieveFcltMapList`, `saveFcltMapList` (화면 API `FCLT_MAP_LIST`, `FCLT_MAP_SAVE`)
- 입력값 Validation: 기존 `@Size` 항목을 모두 뺐다. 현행 DTO(`FcltMapSearchDto`, `FcltMapSaveDto`, `FcltMapSaveItemDto`)에 Bean Validation 애너테이션이 없어 `N/A`로 적었다. 서비스가 직접 하는 필수값·중복 검사는 업무로직에 적었다.
- 데이터: 테이블 `TN_PM_PSG_FCLT` → `TN_PM_SMLT_PSG_FCLT`. SQL 2개 → 3개(`retrieveFcltMapList`, `retrieveDuplicateSmltFcltNmList`, `updateSmltFcltNm`). 기존처럼 컬럼 전체를 나열하지 않고 조건·변경 대상 컬럼만 적었다.
- 컴포넌트 설명: 현행 화면에는 시설 추가·삭제가 없고 시뮬레이션시설명 매핑만 바꾸므로 수정했다.

### 9. PM-010109-01C (시뮬레이션 실행 관리 – 고정 파라미터 관리) — 제거 대상 확인

현행 코드 기준으로 **제거 대상이 맞다.**

| 확인 항목 | 결과 |
|---|---|
| 컨트롤러·서비스·Mapper | `FixParaMngeController`·`FixParaMngeService`·`FixParaMngeMapper`와 이에 대응하는 클래스가 `java/cast`, `java/castapi`, `java/mapper`에 없다 |
| 화면·API | `react/src/App.tsx` 라우트, `react/src/api/pm/endpoints.ts`에 고정 파라미터 화면·API가 없다 |
| DTO | `java/cmmn/dto/FixParaDto.java`, `FixParaSearchDto.java`만 남아 있고 참조하는 곳이 없다(잔재) |
| 고정 속성 그룹 관리 | 기존 `retrieveFixParaGrp`가 다루던 `TN_PM_SMLT_FIX_ATRB_GROUP`은 12번 PM-010110-01C(CAST 설정)의 카테고리 조회·복제·저장·적용·되돌리기로 옮겨 갔다 |
| 고정 파라미터 코드 | `TN_PM_SMLT_PSG_FIX_PARA_CD`는 코드 카탈로그로 남아 있지만 조회만 한다(CAST 설정의 속성 코드명 표시, CAST API 속성 세트 제공). 코드를 수정하는 기능은 없다. 사용자 정의 코드 테이블(`TN_PM_USER_DEF_PSG_FIX_PARA_CD`)은 쓰지 않는다 |
| 추적성 | 화면ID `PM10109S`와 유스케이스 `UC-PM-010109`는 10번(02C)·11번(03C)에도 있어 01C를 지워도 끊기지 않는다 |
| 원본 상태 | 데이터 표가 두 번 중복되어 있고(`FixParaMngeMapper` 표 2개), `updateFixParaCd` 업무로직이 "조회한다"로 적혀 있는 등 원본부터 정리되지 않은 섹션이다 |

제거 시 docx 영향(결정 필요):

1. 본문 9번 섹션(제목~마지막 데이터 표)을 지우면 뒤 섹션 번호가 자동으로 하나씩 당겨진다(10번 02C → 9번 …). 계획 문서의 섹션 번호 표기도 함께 고친다.
2. 1장 컴포넌트 리스트 표의 `PM-010109-01C` 행을 지울지 정해야 한다(계획상 1장은 유지가 원칙이었다).
3. 목차는 Word 필드이므로 도구로 고치지 않고, Word에서 목차 필드 업데이트로 갱신한다.
4. `docx_spec.py`에 섹션 삭제 기능이 없어 추가해야 한다.

## [확인필요]

1. 7번 컬럼 한글명은 기존 docx 표기를 따랐다: `PSG_FCLT_CD := 여객시설코드`, `UP_PSG_FCLT_CD := 상위여객시설코드` (DDL 주석은 "제출시설코드"로 판독 오류). `LAST_MDFR_ID`, `LAST_MDFCN_DT`는 DDL 주석 표기다.
2. 9번 제거 범위: 사용자 확인으로 본문 섹션과 1장 컴포넌트 리스트 행을 함께 지운다(2026-12-10).

---

## 삭제: PM-010109-01C (시뮬레이션 실행 관리 – 고정 파라미터 관리)

## 7. PM-010107-01C (시설물 매핑 관리)

### 컴포넌트 개요
- 컴포넌트 설명: 여객시설과 CAST 시뮬레이션시설명의 매핑 현황을 도면과 목록으로 확인하고 시뮬레이션시설명을 변경한다.

### 클래스 리스트
| 클래스 | 클래스 명 |
|---|---|
| CastFcltController | 시설물 매핑 컨트롤러 |
| CastFcltService | 시설물 매핑 서비스 |
| CastFcltMapper | 시설물 매핑 Mapper |

### 컨트롤러: CastFcltController
- 클래스명: 시설물 매핑 컨트롤러
- 클래스 설명: 시설물 매핑 정보를 관리하는 로직 처리에 대하여 서비스 클래스 위임 및 처리결과를 View에 전달하는 클래스

### 서비스: CastFcltService
- 클래스명: 시설물 매핑 서비스
- 클래스 설명: 여객시설과 CAST 시뮬레이션시설명의 매핑을 관리하는 클래스
- 구현체: CastFcltServiceImpl

#### 오퍼레이션: retrieveFcltMapList
- 설명: 시설물 매핑 목록 조회
- 파라미터유형:설명: FcltMapSearchDto : 시설물 매핑 조회 Dto
- 리턴값유형:설명: FcltMapListDto : 시설물 매핑 목록 Dto
```text
1.입력값 Validation
N/A
2.업무로직
1) 선택한 터미널의 여객시설 목록과 시뮬레이션시설명 매핑 정보를 조회한다.
2) 상위여객시설코드로 시설 구분(체크인카운터, 셀프체크인/백드롭, 출국장, 보안검색대, 기타시설)을 정하고 여객시설코드에서 아일랜드·출국장 위치를 구한다.
3) 시설이 속한 아일랜드·출국장을 도면 마커 목록으로 만들어 시설 목록과 함께 반환한다.
3.참고사항
- 상위 시설 그룹 행은 매핑 대상이 아니므로 목록에서 제외한다.
```

#### 오퍼레이션: saveFcltMapList
- 설명: 시설물 매핑 저장
- 파라미터유형:설명: FcltMapSaveDto : 시설물 매핑 저장 Dto
- 리턴값유형:설명: JsonResponse : Json 응답
```text
1.입력값 Validation
N/A
2.업무로직
1) 로그인 사용자, 터미널, 변경 항목의 여객시설코드가 있는지 확인한다.
2) 시뮬레이션시설명의 앞뒤 공백을 제거하고, 같은 이름을 두 시설에 지정했거나 다른 시설이 이미 쓰는 이름이면 저장하지 않는다.
3) 변경한 시설의 시뮬레이션시설명을 저장한다. 빈 값은 매핑 해제로 저장한다.
3.참고사항
- 화면에서 변경한 시설만 저장하며, 조회한 터미널의 시설만 변경한다.
```

### 데이터: CastFcltMapper
- 네임스페이스명: 시설물 매핑 Mapper
```text
[retrieveFcltMapList]
- 테이블: TN_PM_SMLT_PSG_FCLT
- 조건:
TMNL_ID := 터미널아이디
PSG_FCLT_CD := 여객시설코드
UP_PSG_FCLT_CD := 상위여객시설코드
[retrieveDuplicateSmltFcltNmList]
- 테이블: TN_PM_SMLT_PSG_FCLT
- 조건:
SMLT_FCLT_NM := 시뮬레이션시설명
PSG_FCLT_CD := 여객시설코드
[updateSmltFcltNm]
- 테이블: TN_PM_SMLT_PSG_FCLT
- 조건:
PSG_FCLT_CD := 여객시설코드
TMNL_ID := 터미널아이디
SMLT_FCLT_NM := 시뮬레이션시설명
LAST_MDFR_ID := 최종수정자아이디
LAST_MDFCN_DT := 최종수정일시
```

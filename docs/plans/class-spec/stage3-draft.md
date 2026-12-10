# 3단계 초안 — 22. PM-010501-01C, 23. PM-010502-01C, 24. PM-010503-01C, 25. PM-010505-01C

## 기존 대비 변경 요약

### 공통

- 네 섹션 모두 2단계(14~17번)와 같은 `CastSmryController`·`CastSmryService`로 바꿨다. 사용자 결과 화면(`/rui/pm/user-smlt/*`)은 일일과 같은 API를 사용자 시뮬레이션 `smltId`로 호출한다.
- 2단계 초안을 바탕으로 서비스 클래스 설명을 "사용자 시뮬레이션 결과" 기준으로 바꾸고, 사용자 결과에서 SQL이 달라지는 곳만 고쳤다.
- 사용자 실행은 항상 자체 체크인카운터 배정 자료를 발행하므로 `<choose>`로 갈리는 SQL(`retrieveChknAlnAssignmentList`, `retrieveChknBoothOperList`, `CastSmltExcnRptMapper`의 SQL)은 사용자 분기 테이블(`TN_PM_SMLT_CKNCT_ATRB`, `TN_PM_SMLT_SCHDL_ATRB` 등)로 적었다.
- 2단계와 같이 기준정보 조회(`useBaseInfo`)는 22번에만 적고 23~25번에는 적지 않았다.

### 22. PM-010501-01C (사용자 시뮬레이션 결과 조회)

- 클래스 교체: `EstmAnalRsltMngeController` → `CastSmryController`·`CastMntrController`, `EstmAnalRsltMngeService` → `CastSmryService`·`CastMntrService`, `SimRsltMainRptMapper` → `CastDsbdMapper` 외 7개
- 오퍼레이션: `retrieveFltSummary`, `retrieveUserEstmAnalRslt` 2개 삭제 → `retrieveUserSmltBaseInfo`, `retrieveDailySmltHeader`, `retrieveDailySmltTmnlSmry`, `retrieveDailySmltTmnlRsltByTime`, `retrieveDailySmltFcltCard`, `retrieveFcltQueueScenario`, `retrieveSmltExcnRpt`(CastSmryService) + `retrieveSmltExecDetail`(CastMntrService) 8개
- 14번 대비: `retrieveDailySmltBaseInfo` → `retrieveUserSmltBaseInfo`. 상단 실행자(부서·이름) 표시용 `retrieveSmltExecDetail` 추가
- 데이터 14번 대비: `retrieveSmltIdByYmd`(일일 전용) 삭제, `CastDepMapper`(일일 실행경과의 기본 출국장 운영자료) → `CastResourceConditionMapper`(발행한 출국장 운영 자료), 실행경과·체크인 배정 SQL을 사용자 분기 테이블로 변경
- 컴포넌트 설명: 14번과 같이 혼잡해소 시나리오·실행경과를 반영해 수정

### 23. PM-010502-01C (사용자 시뮬레이션 결과 맵형태 조회)

- 클래스 교체: `EstmAnalRsltMngeController` → `CastSmryController`, `EstmAnalRsltMngeService` → `CastSmryService`, `SimRsltWorkRptMapper` → `CastMapMapper` 외 4개
- 오퍼레이션: `retrieveMainZonePaxEstm` 삭제 → `retrieveSmltMap` 1개
- 15번과 SQL 차이 없음
- 컴포넌트 설명: 유지

### 24. PM-010503-01C (사용자 시뮬레이션 결과 체크인카운터 혼잡도 조회)

- 클래스 교체: `PaxCicRsltController` → `CastSmryController`, `PaxCicRsltService` → `CastSmryService`, `PaxCicRsltMapper` → `CastChknMapper` 외 4개
- 오퍼레이션: `retrieveEstmAnalCic` 삭제 → `retrieveChknCounter` 1개
- 16번 대비: `retrieveChknBoothOperList`를 사용자 분기 테이블(`TN_PM_SMLT_CKNCT_ATRB`)로 따로 적었다. `retrieveChknList`는 사용자 결과에서도 운영 배정(`TI_GO_CKNCT_DALY_ALOT`)을 읽는다.
- 컴포넌트 설명: 유지

### 25. PM-010505-01C (사용자 시뮬레이션 결과 출국장 혼잡도 조회)

- 클래스 교체: `PaxDgRsltController` → `CastSmryController`, `PaxDgRsltService` → `CastSmryService`, `PaxDgRsltMapper` → `CastDepMapper` 외 4개
- 오퍼레이션: `retrieveEstmAnalDg` 삭제 → `retrieveDepHall` 1개
- 17번과 SQL 차이 없음. 참고사항에 운영시간과 보안검색대 수의 출처를 적었다.
- 컴포넌트 설명: 유지

## [확인필요]

1~4번은 사용자 확인으로 초안대로 반영했다(2026-12-10).

1. **22번에 `CastMntrController`·`CastMntrService`(`retrieveSmltExecDetail`) 기재**: 사용자 요약보기는 상단에 실행 부서·실행자를 표시하려고 모니터링 API를 호출한다. §2 "그 화면이 호출하는 오퍼레이션만 적는다"에 따라 넣었다. 모니터링 컴포넌트(PM-010109-02C)에만 두려면 22번에서 두 클래스와 오퍼레이션을 빼겠다.
2. **`CastResourceConditionMapper` 한글명**: 소스·기존 docx에 한글명이 없다. 사용자 시뮬레이션 실행 조건 조회 SQL이라 `CAST 실행 조건 Mapper`로 적었다.
3. **22번 컴포넌트 설명 변경**: 14번처럼 "…시뮬레이션 결과의 요약정보와 시설별 혼잡해소 시나리오, 실행경과를 조회한다."로 바꿨다.
4. 컬럼 한글명은 기존 docx 표기를 따랐다: `SCHDL_ATRB_GROUP_ID := 스케줄속성그룹아이디`, `CHKN_OPEN_PRNMNT_DT := 체크인오픈예정일시`, `CHKN_CLOSE_PRNMNT_DT := 체크인클로즈예정일시`, `GATE_NO := 게이트번호`. 한글명이 없는 `TN_PM_SMLT_SCHDL_ATRB`의 `DEP_ARR_YMD`·`DEP_ARR_HM`은 조건 컬럼에서 뺐다.
5. 참고(코드 동작, 문서는 코드대로 적음): 사용자 결과의 체크인카운터 화면 아일랜드 목록(운영 카운터·운영시간·배정 항공사)과 출국장 화면 운영시간은 사용자 발행 자료가 아니라 실행 일자의 운영 원천을 읽는다. 대기 계산과 보안검색대 수는 발행 자료를 쓴다. 의도한 동작인지 확인이 필요하면 별도로 본다.

---

## 22. PM-010501-01C (사용자 시뮬레이션 결과 조회)

### 컴포넌트 개요
- 컴포넌트 설명: 사용자가 변경한 운항정보, 자원배정, 승객정보를 기반으로 수행한 CAST Express의 시뮬레이션 결과의 요약정보와 시설별 혼잡해소 시나리오, 실행경과를 조회한다.

### 클래스 리스트
| 클래스 | 클래스 명 |
|---|---|
| CastSmryController | CAST 시뮬레이션 결과 조회 컨트롤러 |
| CastMntrController | CAST 시뮬레이션 모니터링 컨트롤러 |
| CastSmryService | CAST 시뮬레이션 결과 조회 서비스 |
| CastMntrService | CAST 시뮬레이션 모니터링 서비스 |
| CastDsbdMapper | CAST 요약보기 Mapper |
| CastSmltMapper | CAST 시뮬레이션 Mapper |
| CastFltPsgMapper | CAST 운항 여객 Mapper |
| CastChknMapper | CAST 체크인카운터 Mapper |
| CastFcltWtngRsltMapper | CAST 시설 대기 결과 Mapper |
| CastSmltExcnRptMapper | CAST 시뮬레이션 실행경과 Mapper |
| CastExecutionMapper | CAST 시뮬레이션 실행 Mapper |
| CastResourceConditionMapper | CAST 실행 조건 Mapper |

### 컨트롤러: CastSmryController
- 클래스명: CAST 시뮬레이션 결과 조회 컨트롤러
- 클래스 설명: CAST 시뮬레이션 결과 정보를 관리하는 로직 처리에 대하여 서비스 클래스 위임 및 처리결과를 View에 전달하는 클래스

### 컨트롤러: CastMntrController
- 클래스명: CAST 시뮬레이션 모니터링 컨트롤러
- 클래스 설명: CAST 시뮬레이션 수행 현황 정보를 관리하는 로직 처리에 대하여 서비스 클래스 위임 및 처리결과를 View에 전달하는 클래스

### 서비스: CastSmryService
- 클래스명: CAST 시뮬레이션 결과 조회 서비스
- 클래스 설명: 사용자 시뮬레이션 결과의 요약정보, 시설 카드, 혼잡해소 시나리오, 실행경과를 조회하는 클래스
- 구현체: CastSmryServiceImpl

#### 오퍼레이션: retrieveUserSmltBaseInfo
- 설명: 사용자 시뮬레이션 기준정보 조회
- 파라미터유형:설명: DsbdSearchDto : 요약보기 조회 Dto
- 리턴값유형:설명: DsbdBaseInfoDto : 요약보기 기준정보 Dto
```text
1.입력값 Validation
N/A
2.업무로직
1) 시뮬레이션 아이디의 수행 이력을 조회하고, 아이디가 없거나 사용자 시뮬레이션이 아니면 오류 메시지를 반환한다.
2) 시뮬레이션 결과의 최종 계산일시와 조회 가능한 10분 단위 시각 목록을 조회하고, 결과가 없으면 오류 메시지를 반환한다.
3) 실행 시 발행한 운항 자료와 비교하여 시뮬레이션에서 제외된 출발 운항편 수를 조회한다.
3.참고사항
- 기준일자는 시뮬레이션 실행 일자로 정한다.
- 제외 운항편 수를 조회하지 못해도 기준정보 조회는 실패하지 않는다.
```

#### 오퍼레이션: retrieveDailySmltHeader
- 설명: 요약보기 상단 정보 조회
- 파라미터유형:설명: DsbdSearchDto : 요약보기 조회 Dto
- 리턴값유형:설명: DsbdHeaderDto : 요약보기 상단 정보 Dto
```text
1.입력값 Validation
N/A
2.업무로직
1) 기준일자의 출발·도착 운항편수와 여객수를 조회한다.
2) 터미널별 시간대 출국 처리 실적과 탑승객 예고 인원을 조회한다.
3) 기준일자의 요일 구분과 기상정보를 조회한다.
3.참고사항
- 기준일자는 시뮬레이션 실행 일자이며, 사용자가 변경한 운항정보가 아니라 운영 원천을 조회한다.
- 운항편수는 체크인카운터 배정이 없어 시뮬레이션에서 제외된 출발편까지 포함한다.
```

#### 오퍼레이션: retrieveDailySmltTmnlSmry
- 설명: 터미널 요약 조회
- 파라미터유형:설명: DsbdSearchDto : 요약보기 조회 Dto
- 리턴값유형:설명: TmnlSmryDto : 터미널 요약 Dto
```text
1.입력값 Validation
N/A
2.업무로직
1) 시뮬레이션 설정을 조회하고 기준일자·전일·전주의 터미널 출발 운항편수, 여객수, 탑승률을 조회한다.
2) 정각 시뮬레이션 결과에서 대기인원이 가장 많은 피크 시각(Prime Time)을 구한다.
3) 조회 시각이 있으면 체크인카운터·출국장 10분 대기 결과로 터미널 혼잡등급과 구간 요약(대기·유입·처리 인원, 평균 대기시간)을 구한다.
4) 조회 시각부터 1시간 간격 3개 구간의 운항편수·여객수와 전일 대비 증감을 조회한다.
3.참고사항
- 조회 시각은 10분 단위, 구간 길이는 10분 단위 1~1440분이며 벗어나면 오류 메시지를 반환한다.
```

#### 오퍼레이션: retrieveDailySmltTmnlRsltByTime
- 설명: 터미널 시간대별 결과 조회
- 파라미터유형:설명: DsbdSearchDto : 요약보기 조회 Dto
- 리턴값유형:설명: List<DsbdRsltDto> : 시간대별 결과 목록
```text
1.입력값 Validation
N/A
2.업무로직
1) 시뮬레이션 설정을 조회하고 선택한 항목(여객·운항편, 체크인카운터, 출국장)의 시뮬레이션 결과를 시간대별로 조회한다.
2) 체크인카운터는 아일랜드 공용 Queue를 계산하여 대기·처리 인원과 대기·처리 시간을 구한다.
3) 시간대별 운항편수·여객수와 당일·전주 실측 대기인원을 함께 조회한다.
4) 0~23시 시간대별 결과 목록으로 반환한다.
3.참고사항
- 아일랜드 공용 Queue의 운영 카운터는 실행 시 발행한 체크인카운터 배정 자료로 구한다.
- 실측 대기인원은 여객흐름(Xovis) 대기정보를 사용한다.
```

#### 오퍼레이션: retrieveDailySmltFcltCard
- 설명: 시설 카드 조회
- 파라미터유형:설명: DsbdSearchDto : 요약보기 조회 Dto
- 리턴값유형:설명: List<DsbdFcltCardDto> : 시설 카드 목록
```text
1.입력값 Validation
N/A
2.업무로직
1) 조회 시각의 체크인카운터(아일랜드) 또는 출국장 10분 대기 결과와 혼잡등급 기준을 조회한다.
2) 시설별 보유·운영 수량, 대기인원, 1시간 유입·처리 인원과 혼잡등급을 구한다.
3) 30분 안에 대기를 해소하는 추천 수량과 현재·추천 수량의 해소 시각을 구한다. 체크인카운터는 주 배정 항공사를 함께 조회한다.
4) 평균 대기시간이 긴 시설 순으로 정렬하여 반환한다.
3.참고사항
- 체크인카운터 주 배정 항공사는 실행 시 발행한 체크인카운터 배정 자료로 구한다.
- 출국장의 혼잡등급은 출국장 대기 결과로, 추천 수량은 보안검색대 대기 결과로 구한다.
- 조회 시각은 10분 단위이며 벗어나면 오류를 반환한다.
```

#### 오퍼레이션: retrieveFcltQueueScenario
- 설명: 혼잡해소 시나리오 조회
- 파라미터유형:설명: FcltQueueScenarioSearchDto : 혼잡해소 시나리오 조회 Dto
- 리턴값유형:설명: FcltQueueScenarioDto : 혼잡해소 시나리오 Dto
```text
1.입력값 Validation
N/A
2.업무로직
1) 시설유형, 조회 시각, 조정 수량, 목표 해소시간을 확인하고 잘못되면 오류 메시지를 반환한다.
2) 선택한 시설의 10분 대기 결과와 보유 수량을 조회하여 현재 운영 수량의 해소 예측을 구한다.
3) 수량 모드는 입력한 운영 수량의 해소 예측을 구한다.
4) 시간 모드는 목표 해소시간에 필요한 추천 수량과 수량별 해소 예측, 유입 추이를 구한다.
3.참고사항
- 조정 수량은 보유 수량을 넘을 수 없다.
```

#### 오퍼레이션: retrieveSmltExcnRpt
- 설명: 실행경과 조회
- 파라미터유형:설명: DsbdSearchDto : 요약보기 조회 Dto
- 리턴값유형:설명: SmltExcnRptDto : 실행경과 Dto
```text
1.입력값 Validation
N/A
2.업무로직
1) 시뮬레이션 수행 이력과 실행 시 발행한 자료 아이디를 조회한다.
2) 발행한 운항 자료의 출발 운항편 목록과, 실행 대상 터미널의 출발 운항편 중 발행 자료에 없는 제외 운항편과 제외 사유를 조회한다.
3) 발행한 체크인카운터 배정 자료로 시간대별 아일랜드 체크인카운터 배정 현황을 조회한다.
4) 발행한 출국장·보안검색대 운영 자료로 터미널별 출국장 운영시간과 보안검색대·레인 수를 조회한다.
3.참고사항
- 제외 운항편과 제외 사유는 조회 시점의 운항 원천으로 판정한다.
```

### 서비스: CastMntrService
- 클래스명: CAST 시뮬레이션 모니터링 서비스
- 클래스 설명: 사용자 시뮬레이션의 수행 정보를 조회하는 클래스
- 구현체: CastMntrServiceImpl

#### 오퍼레이션: retrieveSmltExecDetail
- 설명: 시뮬레이션 수행 상세 조회
- 파라미터유형:설명: MntrSearchDto : 모니터링 조회 Dto
- 리턴값유형:설명: SmltExecDetailDto : 시뮬레이션 수행 상세 Dto
```text
1.입력값 Validation
N/A
2.업무로직
1) 시뮬레이션 아이디에 해당하는 수행 이력을 조회한다.
2) 수행 이력이 없으면 오류 메시지를 반환한다.
3.참고사항
- 요약보기 상단에 시뮬레이션을 실행한 부서와 사용자를 표시하는 데 사용한다.
```

### 데이터: CastDsbdMapper
- 네임스페이스명: CAST 요약보기 Mapper
```text
[retrieveLastCalcDt, retrieveAvlTimeList]
- 테이블: TN_PM_SMLT_RSLT_DTL
- 조건:
SMLT_ID := 시뮬레이션아이디
[retrieveFltPlanSmry, retrieveFltSmry]
- 테이블: TN_GO_GD_DATA, TI_GO_CKNCT_DALY_ALOT
- 조건:
[TN_GO_GD_DATA]
GD_SE_YMD := 일자
ARR_DEP_SE_CD := 도착출발구분코드
TMNL_ID := 터미널아이디
SCHDL_HM := 일정시분
PREDC_HM := 예측시분
[TI_GO_CKNCT_DALY_ALOT]
OPER_YMD := 운영일자
TMNL_ID := 터미널아이디
ALN_CD := 항공사코드
[retrieveHourlyPsgDptcnyTrnsPrfmncList]
- 테이블: TN_PM_PSG_DPTCNY_TRNS_PRFMNC
- 조건:
TOT_YMD := 집계일자
TMNL_ID := 터미널아이디
PSG_FCLT_CD := 여객시설코드
[retrieveHourlyBdpsgAnceList]
- 테이블: TN_PM_BDPSG_ANCE_RSLT
- 조건:
BDPSG_ANCE_YMD := 탑승객예고일자
BDPSG_ANCE_SE_CD := 탑승객예고구분코드
TMNL_ID := 터미널아이디
[retrieveWeather]
- 테이블: TN_GO_WTHCN_INFO
- 조건:
CRT_YMD := 생성일자
[retrieveRsltHourSnapshotList, retrieveRsltByHourList, retrieveRsltByUnitList, retrieveDepFcstWtngByHourList]
- 테이블: TN_PM_SMLT_RSLT_DTL, TN_PM_SMLT_PSG_FCLT
- 조건:
[TN_PM_SMLT_RSLT_DTL]
SMLT_ID := 시뮬레이션아이디
SMLT_MDL_SN := 시뮬레이션모델일련번호
SMLT_ACTL_DT := 시뮬레이션실제일시
[TN_PM_SMLT_PSG_FCLT]
PSG_FCLT_CD := 여객시설코드
TMNL_ID := 터미널아이디
UP_PSG_FCLT_CD := 상위여객시설코드
USE_YN := 사용여부
[retrievePsgWtngByHourList, retrievePsgWtngIslSumByHourList, retrievePsgWtngDptgtSumByHourList]
- 테이블: TN_PM_PSG_WTNG_INFO
- 조건:
PSG_FLOW_DATA_CRT_DT := 여객흐름자료생성일시
TMNL_ID := 터미널아이디
FCLT_TYPE_CD := 시설유형코드
CHKN_ISL_CD := 체크인아일랜드코드
[retrievePsgPrcsGradeList]
- 테이블: TN_PM_PSG_PRCS_GRD
- 조건:
FCLT_GROUP_CD := 시설그룹코드
[retrieveFcltUnitList]
- 테이블: TN_PM_SMLT_PSG_FCLT
- 조건:
TMNL_ID := 터미널아이디
UP_PSG_FCLT_CD := 상위여객시설코드
USE_YN := 사용여부
[retrieveChknAlnAssignmentList]
- 테이블: TN_PM_SMLT_CKNCT_ATRB
- 조건:
SCHDL_ATRB_GROUP_ID := 스케줄속성그룹아이디
TMNL_ID := 터미널아이디
CHKN_OPEN_PRNMNT_DT := 체크인오픈예정일시
CHKN_CLOSE_PRNMNT_DT := 체크인클로즈예정일시
```

### 데이터: CastSmltMapper
- 네임스페이스명: CAST 시뮬레이션 Mapper
```text
[retrieveSmltStng, retrieveSmltFlfmt]
- 테이블: TN_PM_SMLT_STNG, TN_PM_SMLT_USER_MSTR
- 조건:
[TN_PM_SMLT_STNG]
SMLT_ID := 시뮬레이션아이디
SMLT_MDL_SN := 시뮬레이션모델일련번호
SMLT_TYPE := 시뮬레이션유형
[TN_PM_SMLT_USER_MSTR]
SMLT_ID := 시뮬레이션아이디
```

### 데이터: CastFltPsgMapper
- 네임스페이스명: CAST 운항 여객 Mapper
```text
[retrieveFltPsgHourList]
- 테이블: TN_GO_GD_DATA, TI_GO_CKNCT_DALY_ALOT
- 조건:
[TN_GO_GD_DATA]
GD_SE_YMD := 일자
ARR_DEP_SE_CD := 도착출발구분코드
TMNL_ID := 터미널아이디
[TI_GO_CKNCT_DALY_ALOT]
OPER_YMD := 운영일자
TMNL_ID := 터미널아이디
ALN_CD := 항공사코드
```

### 데이터: CastChknMapper
- 네임스페이스명: CAST 체크인카운터 Mapper
```text
[retrieveChknQueueRawList]
- 테이블: TN_PM_SMLT_RSLT_DTL, TN_PM_SMLT_PSG_FCLT
- 조건:
[TN_PM_SMLT_RSLT_DTL]
SMLT_ID := 시뮬레이션아이디
[TN_PM_SMLT_PSG_FCLT]
TMNL_ID := 터미널아이디
UP_PSG_FCLT_CD := 상위여객시설코드
USE_YN := 사용여부
[retrieveChknBoothOperList]
- 테이블: TN_PM_SMLT_CKNCT_ATRB
- 조건:
SCHDL_ATRB_GROUP_ID := 스케줄속성그룹아이디
TMNL_ID := 터미널아이디
CHKN_OPEN_PRNMNT_DT := 체크인오픈예정일시
CHKN_CLOSE_PRNMNT_DT := 체크인클로즈예정일시
```

### 데이터: CastFcltWtngRsltMapper
- 네임스페이스명: CAST 시설 대기 결과 Mapper
```text
[retrieveFcltWtngRsltList]
- 테이블: TN_PM_SMLT_FCLT_WTNG_RSLT
- 조건:
SMLT_ID := 시뮬레이션아이디
SMLT_MDL_SN := 시뮬레이션모델일련번호
TMNL_ID := 터미널아이디
FCLT_TYPE_CD := 시설유형코드
```

### 데이터: CastSmltExcnRptMapper
- 네임스페이스명: CAST 시뮬레이션 실행경과 Mapper
```text
[retrieveExclFltCnt, retrieveExclFltList]
- 테이블: TN_GO_GD_DATA, TI_GO_CKNCT_DALY_ALOT, TN_PM_SMLT_SCHDL_ATRB, TN_PM_SMLT_FCLTY_OPNG_DPTGT_ATRB
- 조건:
[TN_GO_GD_DATA]
GD_SE_YMD := 일자
ARR_DEP_SE_CD := 도착출발구분코드
TMNL_ID := 터미널아이디
FLTNM := 운항편명
[TI_GO_CKNCT_DALY_ALOT]
OPER_YMD := 운영일자
TMNL_ID := 터미널아이디
ALN_CD := 항공사코드
[TN_PM_SMLT_SCHDL_ATRB]
SCHDL_ATRB_GROUP_ID := 스케줄속성그룹아이디
ARR_DEP_SE_CD := 도착출발구분코드
FLTNM := 운항편명
[TN_PM_SMLT_FCLTY_OPNG_DPTGT_ATRB]
DPTGT_ATRB_ID := 출국장속성아이디
TMNL_ID := 터미널아이디
[retrieveFltList]
- 테이블: TN_PM_SMLT_SCHDL_ATRB
- 조건:
SCHDL_ATRB_GROUP_ID := 스케줄속성그룹아이디
ARR_DEP_SE_CD := 도착출발구분코드
[retrieveChknHourList]
- 테이블: TN_PM_SMLT_CKNCT_ATRB
- 조건:
SCHDL_ATRB_GROUP_ID := 스케줄속성그룹아이디
CHKN_OPEN_PRNMNT_DT := 체크인오픈예정일시
CHKN_CLOSE_PRNMNT_DT := 체크인클로즈예정일시
```

### 데이터: CastExecutionMapper
- 네임스페이스명: CAST 시뮬레이션 실행 Mapper
```text
[retrieveExecutionResources]
- 테이블: TN_PM_SMLT_STNG, TN_PM_SMLT_USER_MSTR
- 조건:
[TN_PM_SMLT_STNG]
SMLT_ID := 시뮬레이션아이디
[TN_PM_SMLT_USER_MSTR]
SMLT_ID := 시뮬레이션아이디
```

### 데이터: CastResourceConditionMapper
- 네임스페이스명: CAST 실행 조건 Mapper
```text
[retrieveGates, retrieveDepartureHours]
- 테이블: TN_PM_SMLT_FCLTY_OPNG_DPTGT_ATRB, TN_PM_SMLT_FCLTY_OPNG_SCRTY_CNTRL_ATRB
- 조건:
[TN_PM_SMLT_FCLTY_OPNG_DPTGT_ATRB]
DPTGT_ATRB_ID := 출국장속성아이디
TMNL_ID := 터미널아이디
GATE_NO := 게이트번호
[TN_PM_SMLT_FCLTY_OPNG_SCRTY_CNTRL_ATRB]
SCRTY_CNTRL_ATRB_ID := 보안검색대속성아이디
TMNL_ID := 터미널아이디
GATE_NO := 게이트번호
```

---

## 23. PM-010502-01C (사용자 시뮬레이션 결과 맵형태 조회)

### 컴포넌트 개요
- 컴포넌트 설명: 유지

### 클래스 리스트
| 클래스 | 클래스 명 |
|---|---|
| CastSmryController | CAST 시뮬레이션 결과 조회 컨트롤러 |
| CastSmryService | CAST 시뮬레이션 결과 조회 서비스 |
| CastMapMapper | CAST 맵형태 Mapper |
| CastSmltMapper | CAST 시뮬레이션 Mapper |
| CastFcltWtngRsltMapper | CAST 시설 대기 결과 Mapper |
| CastDsbdMapper | CAST 요약보기 Mapper |
| CastDepMapper | CAST 출국장 Mapper |

### 컨트롤러: CastSmryController
- 클래스명: CAST 시뮬레이션 결과 조회 컨트롤러
- 클래스 설명: CAST 시뮬레이션 결과 정보를 관리하는 로직 처리에 대하여 서비스 클래스 위임 및 처리결과를 View에 전달하는 클래스

### 서비스: CastSmryService
- 클래스명: CAST 시뮬레이션 결과 조회 서비스
- 클래스 설명: 사용자 시뮬레이션 결과를 맵형태로 조회하는 클래스
- 구현체: CastSmryServiceImpl

#### 오퍼레이션: retrieveSmltMap
- 설명: 맵형태 결과 조회
- 파라미터유형:설명: MapSearchDto : 맵형태 조회 Dto
- 리턴값유형:설명: SmltMapDto : 맵형태 결과 Dto
```text
1.입력값 Validation
N/A
2.업무로직
1) 시뮬레이션 설정과 체크인카운터·출국장 10분 대기 결과, 혼잡등급 기준을 조회한다.
2) 터미널 출발 운항편수·여객수와 출국장별 운영 여부, 운영시간을 조회한다.
3) 30분 단위 시각마다 아일랜드·출국장의 혼잡등급, 대기·처리 지표, 추천 수량을 구한다.
4) 혼잡 이상인 시설을 평균 대기시간이 긴 순으로 혼잡 알림에 담고 랜드사이드 요약과 함께 반환한다.
3.참고사항
- 아일랜드 상세의 상업시설 매출 정보는 매출 조회 권한이 있는 사용자에게만 반환한다.
```

### 데이터: CastMapMapper
- 네임스페이스명: CAST 맵형태 Mapper
```text
[retrieveMapRsltDayList]
- 테이블: TN_PM_SMLT_RSLT_DTL, TN_PM_SMLT_PSG_FCLT
- 조건:
[TN_PM_SMLT_RSLT_DTL]
SMLT_ID := 시뮬레이션아이디
[TN_PM_SMLT_PSG_FCLT]
PSG_FCLT_CD := 여객시설코드
TMNL_ID := 터미널아이디
UP_PSG_FCLT_CD := 상위여객시설코드
USE_YN := 사용여부
```

### 데이터: CastSmltMapper
- 네임스페이스명: CAST 시뮬레이션 Mapper
```text
[retrieveSmltStng]
- 테이블: TN_PM_SMLT_STNG
- 조건:
SMLT_ID := 시뮬레이션아이디
SMLT_MDL_SN := 시뮬레이션모델일련번호
```

### 데이터: CastFcltWtngRsltMapper
- 네임스페이스명: CAST 시설 대기 결과 Mapper
```text
[retrieveFcltWtngRsltList]
- 테이블: TN_PM_SMLT_FCLT_WTNG_RSLT
- 조건:
SMLT_ID := 시뮬레이션아이디
SMLT_MDL_SN := 시뮬레이션모델일련번호
TMNL_ID := 터미널아이디
FCLT_TYPE_CD := 시설유형코드
```

### 데이터: CastDsbdMapper
- 네임스페이스명: CAST 요약보기 Mapper
```text
[retrieveFltSmry]
- 테이블: TN_GO_GD_DATA, TI_GO_CKNCT_DALY_ALOT
- 조건:
[TN_GO_GD_DATA]
GD_SE_YMD := 일자
ARR_DEP_SE_CD := 도착출발구분코드
TMNL_ID := 터미널아이디
[TI_GO_CKNCT_DALY_ALOT]
OPER_YMD := 운영일자
TMNL_ID := 터미널아이디
ALN_CD := 항공사코드
[retrieveRsltByUnitList]
- 테이블: TN_PM_SMLT_RSLT_DTL, TN_PM_SMLT_PSG_FCLT
- 조건:
[TN_PM_SMLT_RSLT_DTL]
SMLT_ID := 시뮬레이션아이디
SMLT_MDL_SN := 시뮬레이션모델일련번호
SMLT_ACTL_DT := 시뮬레이션실제일시
[TN_PM_SMLT_PSG_FCLT]
PSG_FCLT_CD := 여객시설코드
TMNL_ID := 터미널아이디
UP_PSG_FCLT_CD := 상위여객시설코드
USE_YN := 사용여부
[retrievePsgPrcsGradeList]
- 테이블: TN_PM_PSG_PRCS_GRD
- 조건:
FCLT_GROUP_CD := 시설그룹코드
```

### 데이터: CastDepMapper
- 네임스페이스명: CAST 출국장 Mapper
```text
[retrieveDepFcltList]
- 테이블: TN_PM_SMLT_PSG_FCLT
- 조건:
TMNL_ID := 터미널아이디
UP_PSG_FCLT_CD := 상위여객시설코드
```

---

## 24. PM-010503-01C (사용자 시뮬레이션 결과 체크인카운터 혼잡도 조회)

### 컴포넌트 개요
- 컴포넌트 설명: 유지

### 클래스 리스트
| 클래스 | 클래스 명 |
|---|---|
| CastSmryController | CAST 시뮬레이션 결과 조회 컨트롤러 |
| CastSmryService | CAST 시뮬레이션 결과 조회 서비스 |
| CastChknMapper | CAST 체크인카운터 Mapper |
| CastSmltMapper | CAST 시뮬레이션 Mapper |
| CastSlfchknMapper | CAST 셀프체크인 Mapper |
| CastFcltWtngRsltMapper | CAST 시설 대기 결과 Mapper |
| CastDsbdMapper | CAST 요약보기 Mapper |

### 컨트롤러: CastSmryController
- 클래스명: CAST 시뮬레이션 결과 조회 컨트롤러
- 클래스 설명: CAST 시뮬레이션 결과 정보를 관리하는 로직 처리에 대하여 서비스 클래스 위임 및 처리결과를 View에 전달하는 클래스

### 서비스: CastSmryService
- 클래스명: CAST 시뮬레이션 결과 조회 서비스
- 클래스 설명: 사용자 시뮬레이션 결과의 체크인카운터 혼잡도를 조회하는 클래스
- 구현체: CastSmryServiceImpl

#### 오퍼레이션: retrieveChknCounter
- 설명: 체크인카운터 혼잡도 조회
- 파라미터유형:설명: ChknCounterSearchDto : 체크인카운터 혼잡도 조회 Dto
- 리턴값유형:설명: ChknCounterDto : 체크인카운터 혼잡도 Dto
```text
1.입력값 Validation
N/A
2.업무로직
1) 시뮬레이션 설정과 터미널의 아일랜드별 보유 체크인카운터 수를 조회한다.
2) 실행 일자의 체크인카운터 배정과 셀프체크인·셀프백드롭 기기 수로 아일랜드별 운영 카운터, 운영시간, 배정 항공사를 구한다.
3) 시뮬레이션 결과로 아일랜드 공용 Queue를 계산하여 시간대별 자원·대기·처리 현황과 결과 지표(평균·95% 대기시간, 최대 대기인원, 가동률)를 구한다.
4) 30분 단위 시각마다 아일랜드별 혼잡등급, 추천 수량, 혼잡 알림과 실측 대기인원을 구한다.
3.참고사항
- 아일랜드 공용 Queue의 운영 카운터는 실행 시 발행한 체크인카운터 배정 자료로 구한다.
- 배정이 없는 아일랜드도 미운영으로 함께 반환한다.
```

### 데이터: CastChknMapper
- 네임스페이스명: CAST 체크인카운터 Mapper
```text
[retrieveCknctCntList]
- 테이블: TN_CA_CKNCT
- 조건:
TMNL_ID := 터미널아이디
USE_YN := 사용여부
[retrieveChknList]
- 테이블: TI_GO_CKNCT_DALY_ALOT
- 조건:
OPER_YMD := 운영일자
TMNL_ID := 터미널아이디
CKNCT_ID := 체크인카운터아이디
[retrieveChknBoothOperList]
- 테이블: TN_PM_SMLT_CKNCT_ATRB
- 조건:
SCHDL_ATRB_GROUP_ID := 스케줄속성그룹아이디
TMNL_ID := 터미널아이디
CHKN_OPEN_PRNMNT_DT := 체크인오픈예정일시
CHKN_CLOSE_PRNMNT_DT := 체크인클로즈예정일시
[retrieveChknQueueRawList]
- 테이블: TN_PM_SMLT_RSLT_DTL, TN_PM_SMLT_PSG_FCLT
- 조건:
[TN_PM_SMLT_RSLT_DTL]
SMLT_ID := 시뮬레이션아이디
[TN_PM_SMLT_PSG_FCLT]
TMNL_ID := 터미널아이디
UP_PSG_FCLT_CD := 상위여객시설코드
USE_YN := 사용여부
[retrievePsgWtngSumBySlotList]
- 테이블: TN_PM_PSG_WTNG_INFO
- 조건:
PSG_FLOW_DATA_CRT_DT := 여객흐름자료생성일시
TMNL_ID := 터미널아이디
FCLT_TYPE_CD := 시설유형코드
```

### 데이터: CastSmltMapper
- 네임스페이스명: CAST 시뮬레이션 Mapper
```text
[retrieveSmltStng]
- 테이블: TN_PM_SMLT_STNG
- 조건:
SMLT_ID := 시뮬레이션아이디
SMLT_MDL_SN := 시뮬레이션모델일련번호
```

### 데이터: CastSlfchknMapper
- 네임스페이스명: CAST 셀프체크인 Mapper
```text
[retrieveSlfDeviceCntList]
- 테이블: TN_PM_SMLT_PSG_FCLT
- 조건:
TMNL_ID := 터미널아이디
UP_PSG_FCLT_CD := 상위여객시설코드
USE_YN := 사용여부
```

### 데이터: CastFcltWtngRsltMapper
- 네임스페이스명: CAST 시설 대기 결과 Mapper
```text
[retrieveFcltWtngRsltList]
- 테이블: TN_PM_SMLT_FCLT_WTNG_RSLT
- 조건:
SMLT_ID := 시뮬레이션아이디
SMLT_MDL_SN := 시뮬레이션모델일련번호
TMNL_ID := 터미널아이디
FCLT_TYPE_CD := 시설유형코드
```

### 데이터: CastDsbdMapper
- 네임스페이스명: CAST 요약보기 Mapper
```text
[retrievePsgPrcsGradeList]
- 테이블: TN_PM_PSG_PRCS_GRD
- 조건:
FCLT_GROUP_CD := 시설그룹코드
```

---

## 25. PM-010505-01C (사용자 시뮬레이션 결과 출국장 혼잡도 조회)

### 컴포넌트 개요
- 컴포넌트 설명: 유지

### 클래스 리스트
| 클래스 | 클래스 명 |
|---|---|
| CastSmryController | CAST 시뮬레이션 결과 조회 컨트롤러 |
| CastSmryService | CAST 시뮬레이션 결과 조회 서비스 |
| CastDepMapper | CAST 출국장 Mapper |
| CastSmltMapper | CAST 시뮬레이션 Mapper |
| CastMapMapper | CAST 맵형태 Mapper |
| CastFcltWtngRsltMapper | CAST 시설 대기 결과 Mapper |
| CastDsbdMapper | CAST 요약보기 Mapper |

### 컨트롤러: CastSmryController
- 클래스명: CAST 시뮬레이션 결과 조회 컨트롤러
- 클래스 설명: CAST 시뮬레이션 결과 정보를 관리하는 로직 처리에 대하여 서비스 클래스 위임 및 처리결과를 View에 전달하는 클래스

### 서비스: CastSmryService
- 클래스명: CAST 시뮬레이션 결과 조회 서비스
- 클래스 설명: 사용자 시뮬레이션 결과의 출국장 혼잡도를 조회하는 클래스
- 구현체: CastSmryServiceImpl

#### 오퍼레이션: retrieveDepHall
- 설명: 출국장 혼잡도 조회
- 파라미터유형:설명: DepHallSearchDto : 출국장 혼잡도 조회 Dto
- 리턴값유형:설명: DepHallDto : 출국장 혼잡도 Dto
```text
1.입력값 Validation
N/A
2.업무로직
1) 시뮬레이션 설정과 출국장별 운영 여부, 운영시간, 운영 보안검색대 수를 조회한다.
2) 출국장·체크인카운터 10분 대기 결과와 혼잡등급 기준을 조회한다.
3) 30분 단위 시각마다 출국장별 혼잡등급과 대기·처리 지표, 출국장 비교 지표를 구한다.
4) 혼잡 이상인 출국장을 평균 대기시간이 긴 순으로 혼잡 알림에 담고 도면의 아일랜드 혼잡도와 함께 반환한다.
3.참고사항
- 출국장 운영시간은 실행 일자의 운영 기준을 따른다.
- 운영 보안검색대 수는 시뮬레이션 실행 시 발행한 보안검색대 운영 자료를 따른다.
```

### 데이터: CastDepMapper
- 네임스페이스명: CAST 출국장 Mapper
```text
[retrieveDepFcltList]
- 테이블: TN_PM_SMLT_PSG_FCLT
- 조건:
TMNL_ID := 터미널아이디
UP_PSG_FCLT_CD := 상위여객시설코드
[retrieveScCntList]
- 테이블: TN_PM_SMLT_FCLTY_OPNG_SCRTY_CNTRL_ATRB
- 조건:
SCRTY_CNTRL_ATRB_ID := 보안검색대속성아이디
TMNL_ID := 터미널아이디
```

### 데이터: CastSmltMapper
- 네임스페이스명: CAST 시뮬레이션 Mapper
```text
[retrieveSmltStng]
- 테이블: TN_PM_SMLT_STNG
- 조건:
SMLT_ID := 시뮬레이션아이디
SMLT_MDL_SN := 시뮬레이션모델일련번호
```

### 데이터: CastMapMapper
- 네임스페이스명: CAST 맵형태 Mapper
```text
[retrieveMapRsltDayList]
- 테이블: TN_PM_SMLT_RSLT_DTL, TN_PM_SMLT_PSG_FCLT
- 조건:
[TN_PM_SMLT_RSLT_DTL]
SMLT_ID := 시뮬레이션아이디
[TN_PM_SMLT_PSG_FCLT]
PSG_FCLT_CD := 여객시설코드
TMNL_ID := 터미널아이디
UP_PSG_FCLT_CD := 상위여객시설코드
USE_YN := 사용여부
```

### 데이터: CastFcltWtngRsltMapper
- 네임스페이스명: CAST 시설 대기 결과 Mapper
```text
[retrieveFcltWtngRsltList]
- 테이블: TN_PM_SMLT_FCLT_WTNG_RSLT
- 조건:
SMLT_ID := 시뮬레이션아이디
SMLT_MDL_SN := 시뮬레이션모델일련번호
TMNL_ID := 터미널아이디
FCLT_TYPE_CD := 시설유형코드
```

### 데이터: CastDsbdMapper
- 네임스페이스명: CAST 요약보기 Mapper
```text
[retrievePsgPrcsGradeList]
- 테이블: TN_PM_PSG_PRCS_GRD
- 조건:
FCLT_GROUP_CD := 시설그룹코드
```

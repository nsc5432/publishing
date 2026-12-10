# 2단계 초안 — 14. PM-010301-01C, 15. PM-010302-01C, 16. PM-010303-01C, 17. PM-010305-01C

## 기존 대비 변경 요약

### 공통

- 네 섹션 모두 컨트롤러는 `CastSmryController`, 서비스는 `CastSmryService`/`CastSmryServiceImpl` 하나로 바뀌었다. 섹션마다 그 화면이 호출하는 오퍼레이션만 적었다.
- 데이터 표는 화면별로 실제 호출하는 SQL만 적었다. 같은 SQL이 여러 섹션에 나오면 섹션마다 다시 적었다.
- `<choose>`로 일일·사용자 원천이 갈리는 SQL(`retrieveChknAlnAssignmentList`, `retrieveChknBoothOperList`, `CastSmltExcnRptMapper`의 SQL)은 일일 분기의 테이블만 적었다. 사용자 분기는 3단계에서 추가한다.
- 출국장 운영시간은 범위 밖 Mapper(`adtOperHrMngMapper`)에서 읽으므로 데이터 표에 적지 않았다(§2).
- 코드·참조성 조인(`TN_CA_ALN`, 체크인카운터 사용 가능 여부 필터로 붙는 `TN_CA_CKNCT` 등)은 1단계처럼 뺐다. 단 16번의 보유 카운터 수 조회는 `TN_CA_CKNCT`가 주 원천이라 적었다.

### 14. PM-010301-01C (일일 시뮬레이션 결과 조회)

- 클래스 교체: `EstmAnalRsltMngeController` → `CastSmryController`, `EstmAnalRsltMngeService` → `CastSmryService`, `SimRsltMainRptMapper` → `CastDsbdMapper` 외 7개
- 데이터 추가: `CastSmltMapper`, `CastFltPsgMapper`, `CastChknMapper`, `CastFcltWtngRsltMapper`, `CastSmltExcnRptMapper`, `CastExecutionMapper`, `CastDepMapper`
- 오퍼레이션: `retrieveFltSummary`, `retrieveEstmAnalRslt` 2개 삭제 → `retrieveDailySmltBaseInfo`, `retrieveDailySmltHeader`, `retrieveDailySmltTmnlSmry`, `retrieveDailySmltTmnlRsltByTime`, `retrieveDailySmltFcltCard`, `retrieveFcltQueueScenario`, `retrieveSmltExcnRpt` 7개
- 제외: `retrieveUserSmltBaseInfo`(사용자 시뮬레이션 전용, 3단계 22번)
- 컴포넌트 설명: 혼잡해소 시나리오·실행경과를 반영해 수정

### 15. PM-010302-01C (일일 시뮬레이션 결과 맵형태 조회)

- 클래스 교체: `EstmAnalRsltMngeController` → `CastSmryController`, `EstmAnalRsltMngeService` → `CastSmryService`, `SimRsltWorkRptMapper` → `CastMapMapper` 외 4개
- 데이터 추가: `CastSmltMapper`, `CastFcltWtngRsltMapper`, `CastDsbdMapper`, `CastDepMapper`
- 오퍼레이션: `retrieveMainZonePaxEstm` 삭제 → `retrieveSmltMap` 1개
- 컴포넌트 설명: 유지

### 16. PM-010303-01C (일일 시뮬레이션 결과 체크인카운터 혼잡도 조회)

- 클래스 교체: `PaxCicRsltController` → `CastSmryController`, `PaxCicRsltService` → `CastSmryService`, `PaxCicRsltMapper` → `CastChknMapper` 외 4개
- 데이터 추가: `CastSmltMapper`, `CastSlfchknMapper`, `CastFcltWtngRsltMapper`, `CastDsbdMapper`
- 오퍼레이션: `retrieveEstmAnalCic` 삭제 → `retrieveChknCounter` 1개
- 컴포넌트 설명: 유지

### 17. PM-010305-01C (일일 시뮬레이션 결과 출국장 혼잡도 조회)

- 클래스 교체: `PaxDgRsltController` → `CastSmryController`, `PaxDgRsltService` → `CastSmryService`, `PaxDgRsltMapper` → `CastDepMapper` 외 4개
- 데이터 추가: `CastSmltMapper`, `CastMapMapper`, `CastFcltWtngRsltMapper`, `CastDsbdMapper`
- 오퍼레이션: `retrieveEstmAnalDg` 삭제 → `retrieveDepHall` 1개
- 컴포넌트 설명: 유지
- `java/mapper/CastDepHallMapper.xml`은 namespace(`CastDepHallMapper`)에 대응하는 Java 인터페이스가 없고 호출처도 없어 기재하지 않았다.

### 3단계 재사용 메모

22~25번은 같은 오퍼레이션을 사용자 시뮬레이션 `smltId`로 호출한다. 아래 문장만 일일 전용이고 나머지 업무로직 문장은 일일·사용자 공통이다.

- `retrieveDailySmltBaseInfo` 1)·3): 사용자 결과는 `retrieveUserSmltBaseInfo`로 바뀐다.
- `retrieveSmltExcnRpt` 1)의 "일일 시뮬레이션은 금일 일자만" 문장, 2)~4)의 원천(일일은 운영 원천, 사용자는 발행 자료)
- 서비스 클래스 설명의 "일일 시뮬레이션 결과"
- 데이터: `retrieveSmltIdByYmd`(일일 전용), `<choose>` 일일 분기 테이블(`TI_GO_CKNCT_DALY_ALOT` 쪽), 14번 `CastDepMapper`의 기본 출국장 운영자료 조회(`retrieveBaseLaneCntList` 등)

## [확인필요]

1. **14번 컴포넌트 설명 변경**: 기존 "…시뮬레이션 결과의 요약정보를 기준으로 조회한다."에 혼잡해소 시나리오와 실행경과를 넣었다. 사용자 확인으로 초안대로 반영했다(2026-12-10).
2. 한글 컬럼명 표준 약어 추정 (Mapper·DTO 주석, 기존 docx, `docs/specs/`에 없음). 사용자 확인으로 아래 두 개는 초안대로 반영했다(2026-12-10).
   - `TOT_YMD := 집계일자` (`TN_PM_PSG_DPTCNY_TRNS_PRFMNC`) — 기존 docx의 `TOT_BGNG_YMD := 집계시작일자`에 맞췄다
   - `BDPSG_ANCE_YMD := 탑승객예고일자` (`TN_PM_BDPSG_ANCE_RSLT`) — 기존 docx의 `BDPSG_ANCE_SE_CD := 탑승객예고구분코드`에 맞췄다
   - `CTY_NM`(`TN_GO_WTHCN_INFO`)은 한글명이 확실하지 않아 사용자 요청으로 조건 컬럼에서 뺐다.
3. 컬럼명 표기는 1단계에서 정한 표기를 따랐다: `EXCN_YMD := 실행연월일`(`TN_PM_SMLT_STNG`), `OPER_YMD := 운영일자`, `SCHDL_HM := 일정시분`(기존 docx의 공백 두 칸은 한 칸으로 적었다)
4. 15번 맵형태의 상업시설 매출 항목은 매출 조회 권한 사용자에게만 내려간다. 권한 확인은 사용자 권한 조회(공통 `UserService`)를 거치는 보조 처리라 데이터 표에 적지 않고 참고사항에만 적었다.

---

## 14. PM-010301-01C (일일 시뮬레이션 결과 조회)

### 컴포넌트 개요
- 컴포넌트 설명: 실제 계획된 운항정보, 자원배정, 승객정보를 기반으로 수행한 CAST Express의 시뮬레이션 결과의 요약정보와 시설별 혼잡해소 시나리오, 실행경과를 조회한다.

### 클래스 리스트
| 클래스 | 클래스 명 |
|---|---|
| CastSmryController | CAST 시뮬레이션 결과 조회 컨트롤러 |
| CastSmryService | CAST 시뮬레이션 결과 조회 서비스 |
| CastDsbdMapper | CAST 요약보기 Mapper |
| CastSmltMapper | CAST 시뮬레이션 Mapper |
| CastFltPsgMapper | CAST 운항 여객 Mapper |
| CastChknMapper | CAST 체크인카운터 Mapper |
| CastFcltWtngRsltMapper | CAST 시설 대기 결과 Mapper |
| CastSmltExcnRptMapper | CAST 시뮬레이션 실행경과 Mapper |
| CastExecutionMapper | CAST 시뮬레이션 실행 Mapper |
| CastDepMapper | CAST 출국장 Mapper |

### 컨트롤러: CastSmryController
- 클래스명: CAST 시뮬레이션 결과 조회 컨트롤러
- 클래스 설명: CAST 시뮬레이션 결과 정보를 관리하는 로직 처리에 대하여 서비스 클래스 위임 및 처리결과를 View에 전달하는 클래스

### 서비스: CastSmryService
- 클래스명: CAST 시뮬레이션 결과 조회 서비스
- 클래스 설명: 일일 시뮬레이션 결과의 요약정보, 시설 카드, 혼잡해소 시나리오, 실행경과를 조회하는 클래스
- 구현체: CastSmryServiceImpl

#### 오퍼레이션: retrieveDailySmltBaseInfo
- 설명: 일일 시뮬레이션 기준정보 조회
- 파라미터유형:설명: DsbdSearchDto : 요약보기 조회 Dto
- 리턴값유형:설명: DsbdBaseInfoDto : 요약보기 기준정보 Dto
```text
1.입력값 Validation
N/A
2.업무로직
1) 기준일자의 최신 일일 시뮬레이션 아이디를 조회하고, 없으면 오류 메시지를 반환한다.
2) 시뮬레이션 결과의 최종 계산일시와 조회 가능한 10분 단위 시각 목록을 조회한다.
3) 기준일자가 금일이면 시뮬레이션에서 제외된 출발 운항편 수를 조회한다.
3.참고사항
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
1) 시뮬레이션 수행 이력과 실행 자료 아이디를 조회한다. 일일 시뮬레이션은 금일 일자만 조회하고 그 외에는 오류 메시지를 반환한다.
2) 실행 일자의 출발 운항편 목록과 시뮬레이션에서 제외된 운항편, 제외 사유를 조회한다.
3) 시간대별 아일랜드 체크인카운터 배정 현황을 조회한다.
4) 터미널별 출국장 운영시간과 보안검색대·레인 수를 조회한다.
3.참고사항
- 일일 시뮬레이션은 운영 원천을, 사용자 시뮬레이션은 실행 시 발행한 자료를 조회한다.
- 제외 운항편은 조회 시점의 운항 원천으로 판정한다.
```

### 데이터: CastDsbdMapper
- 네임스페이스명: CAST 요약보기 Mapper
```text
[retrieveSmltIdByYmd]
- 테이블: TN_PM_SMLT_STNG
- 조건:
EXCN_YMD := 실행연월일
SMLT_TYPE := 시뮬레이션유형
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
- 테이블: TI_GO_CKNCT_DALY_ALOT
- 조건:
OPER_YMD := 운영일자
TMNL_ID := 터미널아이디
CKNCT_ID := 체크인카운터아이디
ALN_CD := 항공사코드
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
- 테이블: TI_GO_CKNCT_DALY_ALOT
- 조건:
OPER_YMD := 운영일자
TMNL_ID := 터미널아이디
CKNCT_ID := 체크인카운터아이디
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
[retrieveExclFltCnt, retrieveExclFltList, retrieveFltList, retrieveChknHourList]
- 테이블: TN_GO_GD_DATA, TI_GO_CKNCT_DALY_ALOT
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

### 데이터: CastDepMapper
- 네임스페이스명: CAST 출국장 Mapper
```text
[retrieveDepFcltList, retrieveScCntList, retrieveBaseLaneCntList]
- 테이블: TN_PM_SMLT_PSG_FCLT, TN_PM_SMLT_FCLTY_OPNG_SCRTY_CNTRL_ATRB, TN_PM_SMLT_FCLTY_OPNG_DPTGT_ATRB
- 조건:
[TN_PM_SMLT_PSG_FCLT]
TMNL_ID := 터미널아이디
UP_PSG_FCLT_CD := 상위여객시설코드
[TN_PM_SMLT_FCLTY_OPNG_SCRTY_CNTRL_ATRB]
SCRTY_CNTRL_ATRB_ID := 보안검색대속성아이디
TMNL_ID := 터미널아이디
[TN_PM_SMLT_FCLTY_OPNG_DPTGT_ATRB]
DPTGT_ATRB_ID := 출국장속성아이디
TMNL_ID := 터미널아이디
OPER_BGNG_HM := 운영시작시분
```

---

## 15. PM-010302-01C (일일 시뮬레이션 결과 맵형태 조회)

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
- 클래스 설명: 일일 시뮬레이션 결과를 맵형태로 조회하는 클래스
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

## 16. PM-010303-01C (일일 시뮬레이션 결과 체크인카운터 혼잡도 조회)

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
- 클래스 설명: 일일 시뮬레이션 결과의 체크인카운터 혼잡도를 조회하는 클래스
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
[retrieveChknList, retrieveChknBoothOperList]
- 테이블: TI_GO_CKNCT_DALY_ALOT
- 조건:
OPER_YMD := 운영일자
TMNL_ID := 터미널아이디
CKNCT_ID := 체크인카운터아이디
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

## 17. PM-010305-01C (일일 시뮬레이션 결과 출국장 혼잡도 조회)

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
- 클래스 설명: 일일 시뮬레이션 결과의 출국장 혼잡도를 조회하는 클래스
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

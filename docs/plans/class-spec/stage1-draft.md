# 1단계 초안 — 9. PM-010109-01C, 10. PM-010109-02C

> 2026-12-10: 구 9번 PM-010109-01C(고정 파라미터 관리)를 지우고 이 두 컴포넌트의 ID를 02C → 01C, 03C → 02C로 바꿨다(`stage1c-draft.md`). 반영 지시(`## N. PM-...`)는 바뀐 ID와 섹션 번호로 고쳤고, 아래 변경 요약과 [확인필요]의 번호·ID는 반영 당시 기준이다.

## 기존 대비 변경 요약

### 10. PM-010109-02C (CAST Restful API)

- 클래스 교체: `PMRestController` → `CastApiController`, `CastRestService` → `CastApiService`, `CastRestMapper` → `CastApiMapper`
- 클래스 추가: `CastApiLogService`(서비스), `CastExecutionMapper`·`CastApiLogMapper`(데이터)
- 오퍼레이션: `retrieveResourceInformation` 1개 → `retrieveResourceInformation`, `retrieveResource`(CastApiService) + `retrieveSettings`, `saveLog`(CastApiLogService) 4개
- 데이터: SQL 하나에 모든 테이블을 몰아 적던 형식을 자료 종류별 SQL 묶음으로 나눴다. 테이블은 주요 원천만 적고 코드·참조성 조인(`TN_CA_*` 등)과 마스터의 최종수정일시 조회는 생략했다.
- 생략한 SQL: `retrievePropertySetId`(속성 세트에 시설 자료 아이디를 싣는 참조 조회, 마스터 8개 단순 조회)
- 컴포넌트 설명: 현행 기능(자료 목록·자료 제공)에 맞게 수정

### 11. PM-010109-03C (시뮬레이션 결과)

- 클래스 교체: `CastSmltRsltController` → `CastApiController`·`CastMntrController`, `CastSmltRsltService` → `CastApiService`·`CastMntrService`, `CastSmltRsltMapper` → `CastApiMapper`·`CastExecutionMapper`·`CastFcltWtngRsltMapper`·`CastSmltMapper`
- 오퍼레이션: `retrieveCastSmltRsltList`, `deleteCastSmltRslt` 2개 삭제 → `saveResult`(CastApiService) + `retrieveSmltExecSmry`, `retrieveSmltExecList`, `retrieveSmltExecDetail`, `cancelUserSmlt`(CastMntrService) 5개
- 데이터: 결과 수신 뒤 이어지는 시설 대기 결과 적재는 저장 SQL(`insertFcltWtngRsltList`)만 적었다. 대기 결과 계산에 쓰는 조회 SQL(체크인·출국장 원천 조회)은 2단계 요약보기 쪽 Mapper이므로 생략했다.
- 생략한 SQL: `nextSmltId`(일일 결과 아이디 채번)
- 컴포넌트 설명: 결과 수신·적재와 수행 모니터링을 반영해 수정

## [확인필요]

1. **11번 개요 표 컴포넌트 ID**: 원본에 `PM-010109-06C`로 적혀 있다. 사용자 확인으로 제목과 같은 `PM-010109-03C`로 고쳤다(2026-12-10).
2. `OPER_YMD := 운영일자` (`TI_GO_CKNCT_DALY_ALOT`) — 표준 약어 추정
3. `CKNCT_SRVC_ATRB_ID := 체크인카운터서비스속성아이디` — DDL 주석이 "환승연결서비스속성ID"로 사진 판독 오류로 보여 표준 약어로 추정
4. `PLCY_BGNG_DT := 정책시작일시`, `PLCY_END_DT := 정책종료일시` (`TN_PM_SBD_OPER_PLCY`) — 표준 약어 추정
5. `CAST_LOG_TYPE_CD := 로그유형코드` — DDL 주석은 "메시지유형코드"다. 값이 payload/result/errorMsg라 "로그유형코드"로 적었다.
6. 컬럼명 표기는 기존 docx 표기를 따랐다: `PSG_FCLT_CD := 여객시설코드`, `SMLT_ACTL_DT := 시뮬레이션실제일시`, `GD_SE_YMD := 일자`, `ARR_DEP_SE_CD := 도착출발구분코드`, `CKNCT_TYPE_ATRB_ID := 체크인카운터타입속성아이디` (DDL 주석에는 "제출시설코드", "시뮬레이션실적일시" 등 판독 오류가 섞여 있다)

---

## 9. PM-010109-01C (시뮬레이션 실행 관리 - CAST Restful API)

### 컴포넌트 개요
- 컴포넌트 설명: CAST Express가 시뮬레이션 수행에 필요한 자료 목록과 자료를 조회하는 Restful API를 제공한다.

### 클래스 리스트
| 클래스 | 클래스 명 |
|---|---|
| CastApiController | CAST Express 연계 API 컨트롤러 |
| CastApiService | CAST Express 연계 API 서비스 |
| CastApiLogService | CAST Express 연계 API 로그 서비스 |
| CastApiMapper | CAST Express 연계 API Mapper |
| CastExecutionMapper | CAST 시뮬레이션 실행 Mapper |
| CastApiLogMapper | CAST Express 연계 API 로그 Mapper |

### 컨트롤러: CastApiController
- 클래스명: CAST Express 연계 API 컨트롤러
- 클래스 설명: CAST Express 연계 API 정보를 관리하는 로직 처리에 대하여 서비스 클래스 위임 및 처리결과를 View에 전달하는 클래스

### 서비스: CastApiService
- 클래스명: CAST Express 연계 API 서비스
- 클래스 설명: CAST Express가 시뮬레이션 수행에 필요한 자료를 조회하여 제공하는 클래스
- 구현체: CastApiServiceImpl

#### 오퍼레이션: retrieveResourceInformation
- 설명: 자료 목록 조회
- 파라미터유형:설명: String : 자료 목록 요청(REQ_GetResourceInformation) XML
- 리턴값유형:설명: String : 자료 목록 응답 XML
```text
1.입력값 Validation
N/A
2.업무로직
1) 요청 XML에서 조회할 자료 유형 목록을 읽는다.
2) 일일 시뮬레이션 기준일자를 조회한다.
3) 요청한 유형별로 CAST 모델, 운항 스케줄, 체크인카운터·셀프백드롭 배정, 속성 세트, 일반 테이블 자료 목록을 조회한다.
4) 조회한 자료 목록을 응답 XML로 변환하여 반환한다.
3.참고사항
- 일일 자료(001)는 기준일자의 운영 원천을, 사용자 자료(002~999)는 사용자 시뮬레이션 실행 시 발행한 자료를 조회한다.
```

#### 오퍼레이션: retrieveResource
- 설명: 선택 자료 조회
- 파라미터유형:설명: String : 자료 요청(REQ_GetResource) XML
- 리턴값유형:설명: String : 자료 응답 XML
```text
1.입력값 Validation
N/A
2.업무로직
1) 요청 XML에서 자료 유형과 자료 아이디를 읽고 일일 시뮬레이션 기준일자를 조회한다.
2) 사용자 시뮬레이션의 속성 세트 요청이면 일일 속성 세트를 조회한 뒤 시설 자료 참조를 해당 요청의 자료 아이디로 바꾼다.
3) 그 외에는 자료 유형(운항 스케줄, 체크인카운터·셀프백드롭 배정, 속성 세트, 일반 테이블, CAST 모델)에 맞는 자료를 조회한다.
4) 조회한 자료를 CAST 테이블 형식의 응답 XML로 변환하여 반환한다.
3.참고사항
- 일반 테이블은 자료 아이디에 포함된 이름(체크인유형, 체크인카운터 처리시간, 시설 운영시간표, 리포팅 시간그룹, WhatIf 요청)으로 대상 자료를 구분한다.
```

### 서비스: CastApiLogService
- 클래스명: CAST Express 연계 API 로그 서비스
- 클래스 설명: CAST Express 연계 API의 요청·응답·오류 로그를 관리하는 클래스
- 구현체: CastApiLogServiceImpl

#### 오퍼레이션: retrieveSettings
- 설명: API 로그 설정 조회
- 파라미터유형:설명: String : API 유형코드
- 리턴값유형:설명: CastApiLogSettings : API 로그 설정
```text
1.입력값 Validation
N/A
2.업무로직
1) API 유형별로 로그 유형(요청·응답·오류)의 사용 여부를 조회한다.
3.참고사항
- N/A
```

#### 오퍼레이션: saveLog
- 설명: API 로그 저장
- 파라미터유형:설명: CastApiLogEntry : API 로그 항목
- 리턴값유형:설명: void : N/A
```text
1.입력값 Validation
N/A
2.업무로직
1) 사용 설정된 로그 유형의 API 요청·응답·오류 내용을 저장한다.
3.참고사항
- API 처리와 별도 트랜잭션으로 저장하여 API 처리가 롤백되어도 로그는 남는다.
```

### 데이터: CastApiMapper
- 네임스페이스명: CAST Express 연계 API Mapper
```text
[selectBaseYmdForCalibration]
- 테이블: TN_PM_SMLT_DALY_CRTR_YMD
- 조건:
CRTR_YMD := 기준일자
USE_YN := 사용여부
[retrieveResourceInformation]
- 테이블: TN_PM_SMLT_MDL, TN_GO_GD_DATA, TI_GO_CKNCT_DALY_ALOT, TN_PM_SMLT_SCHDL_MSTR, TN_PM_SMLT_CKNCT_MSTR, TN_PM_SMLT_SBD_MSTR, TN_PM_SMLT_FIX_ATRB_GROUP, TN_PM_SMLT_USER_MSTR, TN_PM_SMLT_CKNCT_TYPE_MSTR, TN_PM_SMLT_CKNCT_SRVC_MSTR, TN_PM_SMLT_FCLTY_OPNG_DPTGT_MSTR, TN_PM_SMLT_FCLTY_OPNG_DPTCNY_MSTR, TN_PM_SMLT_FCLTY_OPNG_ENTCNY_MSTR, TN_PM_SMLT_FCLTY_OPNG_SCRTY_CNTRL_MSTR, TN_PM_SMLT_FCLTY_OPNG_TRNST_SCRTY_CNTRL_MSTR, TN_PM_SMLT_RPT_STNG_HR_GROUP_MSTR
- 조건:
[TN_PM_SMLT_MDL]
SMLT_MDL_TYPE_CD := 시뮬레이션모델유형코드
DEL_YN := 삭제여부
[TN_GO_GD_DATA]
GD_SE_YMD := 일자
[TI_GO_CKNCT_DALY_ALOT]
OPER_YMD := 운영일자
[TN_PM_SMLT_FIX_ATRB_GROUP]
DEL_YN := 삭제여부
[TN_PM_SMLT_USER_MSTR]
PRPT_STNG_RSRC_ID := 속성설정리소스아이디
[그 외 자료 마스터]
USE_YN := 사용여부
[retrieveFlightSchedule]
- 테이블: TN_GO_GD_DATA, TI_GO_CKNCT_DALY_ALOT, TN_PM_SMLT_SCHDL_ATRB
- 조건:
[TN_GO_GD_DATA]
GD_SE_YMD := 일자
ARR_DEP_SE_CD := 도착출발구분코드
TMNL_ID := 터미널아이디
[TI_GO_CKNCT_DALY_ALOT]
OPER_YMD := 운영일자
TMNL_ID := 터미널아이디
ALN_CD := 항공사코드
[TN_PM_SMLT_SCHDL_ATRB]
SCHDL_ATRB_GROUP_ID := 스케줄속성그룹아이디
[retrieveCounterAllocation]
- 테이블: TI_GO_CKNCT_DALY_ALOT, TN_PM_SMLT_CKNCT_ATRB
- 조건:
[TI_GO_CKNCT_DALY_ALOT]
OPER_YMD := 운영일자
CHKN_TYPE_CD := 체크인유형코드
USE_YN := 사용여부
[TN_PM_SMLT_CKNCT_ATRB]
SCHDL_ATRB_GROUP_ID := 스케줄속성그룹아이디
[retrieveSelfCheckInCountAndBagDrop]
- 테이블: TN_PM_SLF_CHKN_OPER_PLCY, TN_PM_SBD_OPER_PLCY, TN_GO_GD_DATA, TN_PM_SMLT_SBD_ATRB
- 조건:
[TN_PM_SLF_CHKN_OPER_PLCY]
PLCY_BGNG_YMD := 정책시작연월일
PLCY_END_YMD := 정책종료연월일
[TN_PM_SBD_OPER_PLCY]
PLCY_BGNG_DT := 정책시작일시
PLCY_END_DT := 정책종료일시
[TN_GO_GD_DATA]
GD_SE_YMD := 일자
ARR_DEP_SE_CD := 도착출발구분코드
[TN_PM_SMLT_SBD_ATRB]
SCHDL_ATRB_GROUP_ID := 스케줄속성그룹아이디
[retrievePropertySetMst, retrievePropertySetSvc, retrievePropertySetPax, retrievePropertySetPaxDtl]
- 테이블: TN_PM_SMLT_FIX_ATRB_GROUP, TN_PM_SMLT_SRVC_ATRB, TN_PM_SMLT_PSG_ATRB, TN_PM_SMLT_SHOW_UP_ATRB, TN_PM_SMLT_PSG_SRVC_PARA_CD, TN_PM_SMLT_PSG_FIX_PARA_CD
- 조건:
[TN_PM_SMLT_FIX_ATRB_GROUP, TN_PM_SMLT_SRVC_ATRB]
FIX_ATRB_GROUP_ID := 고정속성그룹아이디
[TN_PM_SMLT_PSG_ATRB, TN_PM_SMLT_SHOW_UP_ATRB]
FIX_ATRB_GROUP_ID := 고정속성그룹아이디
PSG_ATRB_CD := 여객속성코드
[TN_PM_SMLT_PSG_SRVC_PARA_CD]
PSG_SRVC_PARA_CD := 여객서비스파라미터코드
USE_YN := 사용여부
[TN_PM_SMLT_PSG_FIX_PARA_CD]
PSG_FIX_PARA_CD := 여객고정파라미터코드
USE_YN := 사용여부
[retrieveCASTModel, retrieveCASTExModel]
- 테이블: TN_PM_SMLT_MDL, TN_PM_PSG_MNG_ATFL
- 조건:
[TN_PM_SMLT_MDL]
SMLT_MDL_EXPLN := 시뮬레이션모델설명
SMLT_MDL_TYPE_CD := 시뮬레이션모델유형코드
DEL_YN := 삭제여부
[TN_PM_PSG_MNG_ATFL]
ATCH_FILE_ID := 첨부파일아이디
[retrieveCheckinType, retrieveCheckInCounterServiceTime]
- 테이블: TN_PM_SMLT_CKNCT_TYPE_ATRB, TN_PM_SMLT_CKNCT_SRVC_ATRB
- 조건:
[TN_PM_SMLT_CKNCT_TYPE_ATRB]
CKNCT_TYPE_ATRB_ID := 체크인카운터타입속성아이디
[TN_PM_SMLT_CKNCT_SRVC_ATRB]
CKNCT_SRVC_ATRB_ID := 체크인카운터서비스속성아이디
[retrieveFcltyOpngTblDptg, retrieveFcltyOpngTblEmig, retrieveFcltyOpngTblImmig, retrieveFcltyOpngTblScrtyCntrl, retrieveFcltyOpngTblTrnstScrtyCntrl]
- 테이블: TN_PM_SMLT_FCLTY_OPNG_DPTGT_ATRB, TN_PM_SMLT_FCLTY_OPNG_DPTCNY_ATRB, TN_PM_SMLT_FCLTY_OPNG_ENTCNY_ATRB, TN_PM_SMLT_FCLTY_OPNG_SCRTY_CNTRL_ATRB, TN_PM_SMLT_FCLTY_OPNG_TRNST_SCRTY_CNTRL_ATRB, TN_PM_ENTGT_DPTGT_OPER_HR_INFO, TN_PM_ENTGT_DPTGT_OPER_HR_MNG
- 조건:
[TN_PM_SMLT_FCLTY_OPNG_DPTGT_ATRB]
DPTGT_ATRB_ID := 출국장속성아이디
[TN_PM_SMLT_FCLTY_OPNG_DPTCNY_ATRB]
DPTCNY_ATRB_ID := 출국심사대속성아이디
[TN_PM_SMLT_FCLTY_OPNG_ENTCNY_ATRB]
ENTCNY_ATRB_ID := 입국심사대속성아이디
[TN_PM_SMLT_FCLTY_OPNG_SCRTY_CNTRL_ATRB]
SCRTY_CNTRL_ATRB_ID := 보안검색대속성아이디
[TN_PM_SMLT_FCLTY_OPNG_TRNST_SCRTY_CNTRL_ATRB]
TRNST_SCRTY_CNTRL_ATRB_ID := 환승보안검색대속성아이디
[TN_PM_ENTGT_DPTGT_OPER_HR_INFO]
OPER_HR_STTS_CD := 운영시간상태코드
[TN_PM_ENTGT_DPTGT_OPER_HR_MNG]
OPER_BGNG_YMD := 운영시작연월일
OPER_END_YMD := 운영종료연월일
[retrieveRptStngHrGroupCntrl]
- 테이블: TN_PM_SMLT_RPT_STNG_HR_GROUP_ATRB
- 조건:
RPT_STNG_ATRB_ID := 근접시간대그룹속성아이디
[retrieveWhatIfCntrl]
- 테이블: TN_PM_SMLT_USER_MSTR
- 조건:
SMLT_REQ_ID := 시뮬레이션실행요청아이디
SMLT_STTS := 시뮬레이션상태
```

### 데이터: CastExecutionMapper
- 네임스페이스명: CAST 시뮬레이션 실행 Mapper
```text
[retrievePropertySetRequest]
- 테이블: TN_PM_SMLT_USER_MSTR
- 조건:
PRPT_STNG_RSRC_ID := 속성설정리소스아이디
```

### 데이터: CastApiLogMapper
- 네임스페이스명: CAST Express 연계 API 로그 Mapper
```text
[retrieveSettings]
- 테이블: TN_PM_SMLT_CAST_LOG_STNG
- 조건:
CAST_API_TYPE_CD := API유형코드
CAST_LOG_TYPE_CD := 로그유형코드
USE_YN := 사용여부
[insertLog]
- 테이블: TH_PM_SMLT_CAST_LOG
- 조건:
CAST_API_TYPE_CD := API유형코드
CAST_LOG_TYPE_CD := 로그유형코드
LOG_CN := 로그내용
```

---

## 10. PM-010109-02C (시뮬레이션 실행 관리 – 시뮬레이션 결과)

### 컴포넌트 개요
- 컴포넌트 ID: PM-010109-02C
- 컴포넌트 설명: CAST Express 시뮬레이션 결과를 수신하여 적재하고 시뮬레이션 수행 현황을 조회한다.

### 클래스 리스트
| 클래스 | 클래스 명 |
|---|---|
| CastApiController | CAST Express 연계 API 컨트롤러 |
| CastMntrController | CAST 시뮬레이션 모니터링 컨트롤러 |
| CastApiService | CAST Express 연계 API 서비스 |
| CastMntrService | CAST 시뮬레이션 모니터링 서비스 |
| CastApiMapper | CAST Express 연계 API Mapper |
| CastExecutionMapper | CAST 시뮬레이션 실행 Mapper |
| CastFcltWtngRsltMapper | CAST 시설 대기 결과 Mapper |
| CastSmltMapper | CAST 시뮬레이션 Mapper |

### 컨트롤러: CastApiController
- 클래스명: CAST Express 연계 API 컨트롤러
- 클래스 설명: CAST Express 연계 API 정보를 관리하는 로직 처리에 대하여 서비스 클래스 위임 및 처리결과를 View에 전달하는 클래스

### 컨트롤러: CastMntrController
- 클래스명: CAST 시뮬레이션 모니터링 컨트롤러
- 클래스 설명: CAST 시뮬레이션 수행 현황 정보를 관리하는 로직 처리에 대하여 서비스 클래스 위임 및 처리결과를 View에 전달하는 클래스

### 서비스: CastApiService
- 클래스명: CAST Express 연계 API 서비스
- 클래스 설명: CAST Express가 전송한 시뮬레이션 결과를 수신하여 적재하는 클래스
- 구현체: CastApiServiceImpl

#### 오퍼레이션: saveResult
- 설명: 시뮬레이션 결과 수신
- 파라미터유형:설명: String : 결과 전송(REQ_SetResource) XML
- 리턴값유형:설명: String : 결과 수신 응답 XML
```text
1.입력값 Validation
N/A
2.업무로직
1) 수신한 자료가 CAST 모델이면 모델 파일을 저장하고 시뮬레이션 모델과 첨부파일 정보를 등록 또는 변경한다.
2) 수신한 자료가 WhatIf 요청 상태 목록이면 사용자 시뮬레이션 요청 상태를 변경하고 목록에 없는 요청은 삭제한다.
3) 수신한 자료가 시뮬레이션 결과이면 운항 스케줄 자료 아이디로 사용자 시뮬레이션 요청을 찾아 입력 자료를 대조한다. 일일 시뮬레이션 결과는 새 시뮬레이션 아이디를 채번한다.
4) 시뮬레이션 설정과 시설별 결과 상세를 등록하고, 사용자 시뮬레이션 요청은 완료 상태로 변경한다.
5) 체크인카운터·출국장·보안검색대의 10분 단위 시설 대기 결과를 계산하여 적재한다.
3.참고사항
- 결과 적재와 시설 대기 결과 적재는 하나의 트랜잭션으로 처리하며 실패하면 전체를 롤백하고 실패 응답을 반환한다.
- 시설코드가 매핑되지 않은 결과는 등록 제외 이력으로 남긴다.
```

### 서비스: CastMntrService
- 클래스명: CAST 시뮬레이션 모니터링 서비스
- 클래스 설명: 일일·사용자 시뮬레이션의 수행 현황을 조회하고 대기 중인 사용자 시뮬레이션 요청을 취소하는 클래스
- 구현체: CastMntrServiceImpl

#### 오퍼레이션: retrieveSmltExecSmry
- 설명: 시뮬레이션 수행 요약 조회
- 파라미터유형:설명: MntrSearchDto : 모니터링 조회 Dto
- 리턴값유형:설명: SmltExecSmryDto : 시뮬레이션 수행 요약 Dto
```text
1.입력값 Validation
N/A
2.업무로직
1) 조회 기간에 해당하는 시뮬레이션의 전체·완료·진행 건수와 평균 수행시간을 조회한다.
3.참고사항
- N/A
```

#### 오퍼레이션: retrieveSmltExecList
- 설명: 시뮬레이션 수행 목록 조회
- 파라미터유형:설명: MntrSearchDto : 모니터링 조회 Dto
- 리턴값유형:설명: SmltExecListDto : 시뮬레이션 수행 목록 Dto
```text
1.입력값 Validation
N/A
2.업무로직
1) 조회 기간에 해당하는 시뮬레이션 수행 이력을 조회한다.
2) 조회한 이력을 일일 시뮬레이션과 사용자 시뮬레이션 목록으로 나누어 반환한다.
3.참고사항
- N/A
```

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
- N/A
```

#### 오퍼레이션: cancelUserSmlt
- 설명: 사용자 시뮬레이션 요청 취소
- 파라미터유형:설명: MntrSearchDto : 모니터링 조회 Dto
- 리턴값유형:설명: JsonResponse : Json 응답
```text
1.입력값 Validation
N/A
2.업무로직
1) 로그인 사용자와 시뮬레이션 아이디를 확인한다.
2) 로그인 사용자가 등록한 대기 상태의 요청 중 결과가 없는 요청을 삭제한다.
3) 삭제한 요청이 없으면 오류 메시지를 반환한다.
3.참고사항
- N/A
```

### 데이터: CastApiMapper
- 네임스페이스명: CAST Express 연계 API Mapper
```text
[checkCASTModel, retrieveNewCastModelId, insertCASTModel, updateCASTModel, retrieveIdMaxPk, insertAtchFile]
- 테이블: TN_PM_SMLT_MDL, TN_PM_PSG_MNG_ATFL
- 조건:
[TN_PM_SMLT_MDL]
SMLT_MDL_SN := 시뮬레이션모델일련번호
SMLT_MDL_EXPLN := 시뮬레이션모델설명
SMLT_MDL_TYPE_CD := 시뮬레이션모델유형코드
SMLT_MDL_FILE_PATH_NM := 시뮬레이션모델파일경로명
[TN_PM_PSG_MNG_ATFL]
ATCH_FILE_ID := 첨부파일아이디
ATCH_FILE_SN := 첨부파일일련번호
STRG_FILE_NM := 저장파일명
[retrieveUserReqByFsRsrcId, updateUserReqFinished, checkWhatIfIdList, updateWhatIfDefinitionTableStts, deleteWhatIfDefinitionTable]
- 테이블: TN_PM_SMLT_USER_MSTR
- 조건:
SMLT_REQ_ID := 시뮬레이션실행요청아이디
FLT_SCHDL_RSRC_ID := 항공편스케줄리소스아이디
SMLT_STTS := 시뮬레이션상태
EXCT_DT := 실행일시
END_DT := 종료일시
[retrieveModelInfo]
- 테이블: TN_PM_SMLT_MDL
- 조건:
SMLT_MDL_EXPLN := 시뮬레이션모델설명
[checkFcltCdList]
- 테이블: TN_PM_SMLT_PSG_FCLT
- 조건:
PSG_FCLT_CD := 여객시설코드
SMLT_FCLT_NM := 시뮬레이션시설명
USE_YN := 사용여부
[insertSimSet]
- 테이블: TN_PM_SMLT_STNG
- 조건:
SMLT_ID := 시뮬레이션아이디
SMLT_MDL_SN := 시뮬레이션모델일련번호
SMLT_TYPE := 시뮬레이션유형
EXCN_YMD := 실행연월일
FLT_SCHDL_RSRC_ID := 운항스케줄리소스아이디
MDL_RSRC_ID := 모델리소스아이디
PLAN_BGNG_DT := 계획시작일시
PLAN_END_DT := 계획종료일시
[insertSimResultDtl]
- 테이블: TN_PM_SMLT_RSLT_DTL
- 조건:
SMLT_ID := 시뮬레이션아이디
SMLT_MDL_SN := 시뮬레이션모델일련번호
SMLT_RSLT_SN := 시뮬레이션결과일련번호
PSG_FCLT_CD := 여객시설코드
SMLT_ACTL_DT := 시뮬레이션실제일시
WTNG_PSG_CNT := 대기여객수
TRNST_PSG_CNT := 통과여객수
AVG_WTNG_HR := 평균대기시간
[insertSimResultDtlRegExcl]
- 테이블: TN_PM_SMLT_RSLT_DTL_REG_EXCL
- 조건:
SMLT_ID := 시뮬레이션아이디
SMLT_SN := 시뮬레이션일련번호
PSG_FCLT_EXPLN := 여객시설설명
```

### 데이터: CastExecutionMapper
- 네임스페이스명: CAST 시뮬레이션 실행 Mapper
```text
[hasModel]
- 테이블: TN_PM_SMLT_STNG
- 조건:
SMLT_ID := 시뮬레이션아이디
SMLT_MDL_SN := 시뮬레이션모델일련번호
```

### 데이터: CastFcltWtngRsltMapper
- 네임스페이스명: CAST 시설 대기 결과 Mapper
```text
[insertFcltWtngRsltList]
- 테이블: TN_PM_SMLT_FCLT_WTNG_RSLT
- 조건:
SMLT_ID := 시뮬레이션아이디
SMLT_MDL_SN := 시뮬레이션모델일련번호
TMNL_ID := 터미널아이디
FCLT_TYPE_CD := 시설유형코드
FCLT_UNIT_CD := 시설단위코드
SEC_BGNG_DT := 구간시작일시
```

### 데이터: CastSmltMapper
- 네임스페이스명: CAST 시뮬레이션 Mapper
```text
[retrieveSmltFlfmtSmry, retrieveSmltFlfmtList, retrieveSmltFlfmt]
- 테이블: TN_PM_SMLT_USER_MSTR, TN_PM_SMLT_STNG, TN_CA_USER, TN_CA_DEPT
- 조건:
[TN_PM_SMLT_USER_MSTR]
SMLT_ID := 시뮬레이션아이디
SMLT_STTS := 시뮬레이션상태
QUEUE_DT := 대기등록일시
EXCT_DT := 실행일시
[TN_PM_SMLT_STNG]
SMLT_ID := 시뮬레이션아이디
SMLT_TYPE := 시뮬레이션유형
PLAN_BGNG_DT := 계획시작일시
PLAN_END_DT := 계획종료일시
[TN_CA_USER]
USER_ID := 사용자아이디
[TN_CA_DEPT]
DEPT_CD := 부서코드
[deleteWaitingUserSmlt]
- 테이블: TN_PM_SMLT_USER_MSTR, TN_PM_SMLT_STNG
- 조건:
[TN_PM_SMLT_USER_MSTR]
SMLT_ID := 시뮬레이션아이디
FRST_RGTR_ID := 최초등록자아이디
SMLT_STTS := 시뮬레이션상태
[TN_PM_SMLT_STNG]
SMLT_ID := 시뮬레이션아이디
```

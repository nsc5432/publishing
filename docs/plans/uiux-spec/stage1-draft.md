# UI/UX 설계서 현행화 1단계 초안 — PM10107S, PM10109S, PM10110S

반영 입력 형식은 [계획](../2026-12-11-uiux-spec-update.md) §5.2를 따른다. 이 머리말(첫 `## PM1xxxxS` 전까지)은 반영하지 않는다.

### 기존 대비 변경 요약

| 화면 | 영역 | 이벤트 |
|---|---|---|
| PM10107S 시설물 매핑 관리 | 조회조건에서 기준일자 삭제(현행 화면은 터미널만 고른다). 리스트영역 → `시설 목록`으로 바꾸고 위치좌표, 사용여부, 삭제 열을 지웠다. `매핑 상태 요약`, `시설 배치`, `매핑 상세` 영역 추가 | 8개 → 12개. 기준일자클릭, 추가, 삭제 삭제. 상태요약선택, 시설배치선택, 시설그룹선택, 시설검색, 목록선택, CAST시뮬레이션명입력, 되돌리기 추가 |
| PM10109S 시뮬레이션 실행 관리 | 조회조건을 기준일자, 터미널 → 시작일시, 종료일시, 자동 조회로 바꿨다. 시뮬레이션 실행관리 리스트영역 → `수행 현황 요약`, `일일 시뮬레이션 이력`, `사용자 시뮬레이션 이력`으로 나눴다. 기초파라미터 세트 목록, 수정 영역 삭제 | 이벤트 표 3개 → 1개(기초파라미터 세트 목록, 수정 표 삭제). 기준일자클릭, 터미널선택, 삭제 삭제. 일자클릭, 시분선택, 자동조회, 상태요약선택, 펼치기/접기, 조건보기, 요청취소 추가 |
| PM10110S CAST 설정 | 빈 항목 표를 새로 작성: 조회조건(설정 카테고리), 여객 동선, 데이터 설정 팝업, 카테고리 복제 팝업, 운영 반영 이력 팝업 | 빈 이벤트 표를 새로 작성. 영역별 표 4개(CAST 설정, 데이터 설정 팝업, 카테고리 복제 팝업, 운영 반영 이력 팝업) |

- 작성 기준: 단순 실행 버튼(엑셀저장, 저장 등)은 템플릿 PM10101S처럼 항목 표에 넣지 않고 이벤트 표에만 적었다. 목록의 행 버튼(결과, 조건, 취소)과 필터로 쓰는 칩은 항목에 넣었다.
- 페이지 이동, 툴팁, 닫기 버튼, 오류 알림 세부는 적지 않았다.

### 확인 결과

2026-12-11 사용자 확인: 아래 1~3은 제안대로 확정했고 4~6은 알림으로 처리했다.

1. **`txt` 접두어 신규**: 계획 §4.5 접두어 표에 텍스트 입력용 접두어가 없다. 시설검색, 시트검색, CAST 시뮬레이션명 입력에 `txt`를 새로 썼다(`txtKeyword`, `txtSmltFcltNm`). 다른 이름을 원하면 알려 달라.
2. **자동 조회 이벤트 방식 `onTimer`**: PM10109S 자동 조회는 기존 어휘가 없어 `onTimer`로 적었다(계획 §4.4).
3. **그리드 셀 편집 ID `grdCell`**: PM10110S 데이터 설정 팝업의 셀 값 입력을 `grd` 접두어로 적었다. `grd`는 원래 "표 행 선택"용이다.
4. **화면 제목 차이(알림만)**: PM10109S 이미지(image10, 11)와 현행 화면의 제목은 `시뮬레이션 모니터링`인데 섹션 제목은 `시뮬레이션 실행 관리`다. 스타일 1 제목은 바꾸지 않는 범위라 그대로 둔다.
5. **카드 라벨 표기(알림만)**: 화면 카드 라벨은 대기와 진행중 사이에 가운뎃점을 쓰지만 가운뎃점 금지 원칙에 따라 `대기/진행중`으로 적었다.
6. **PM10110S 이미지(알림만)**: image12는 메인 화면, image13~15는 모두 데이터 설정 팝업(게이트, 출국장, 출입국심사 영역)이다. 카테고리 복제, 운영 반영 이력 팝업 이미지는 없다. 영역 순서는 메인 → 데이터 설정 팝업 → 카테고리 복제 팝업 → 운영 반영 이력 팝업으로 했다.

### 이번 단계에서 정한 이벤트 ID

| ID | 조작 | 비고 |
|---|---|---|
| `btnLoad` | 화면로딩 | 기존 |
| `btnSearch` | 검색(조회 버튼) | 기존 |
| `btnPrint` | 엑셀저장 | 기존 |
| `btnSave` | 저장 | 기존 |
| `btnDetail` | 결과보기 | 기존 |
| `rdoTerSe` | 터미널선택(라디오) | 기존 `cboTerSe`의 라디오형. 다른 단계 터미널 라디오도 이 ID를 쓴다 |
| `btnSttsSmry` | 상태 요약 카드 선택(목록 필터) | PM10107S, PM10109S 공통 |
| `imgFcltMarker` | 도면 마커(아일랜드, 출국장) 선택 | |
| `btnFcltGrp` | 시설그룹 필터 칩 선택 | |
| `txtKeyword` | 목록 검색어 입력 | 신규 접두어 `txt` |
| `grdFcltMap` | 시설 목록 행 선택 | |
| `txtSmltFcltNm` | CAST 시뮬레이션명 입력 | 신규 접두어 `txt` |
| `btnRevert` | 저장하지 않은 변경 되돌리기 | |
| `btnBgnDt`, `btnEndDt` | 시작일자, 종료일자 클릭(달력) | 기존 `btnFltDt` 관례 |
| `cboHm` | 시, 분 선택 | |
| `cboRfrsh` | 자동 조회 주기 선택 | |
| `tmrRfrsh` | 자동 조회(타이머) | `onTimer` |
| `btnFold` | 펼치기/접기 | |
| `btnCndtn` | 조건보기 | |
| `btnReqCncl` | 사용자 시뮬레이션 요청 취소 | |
| `cboCtgr` | 카테고리 선택 | |
| `btnCopy` | 복제 | |
| `btnAply` | 운영 반영 | |
| `btnAplyHist` | 반영 이력 | |
| `imgFcltGrp` | 여객 동선 도식의 시설그룹 선택 | |
| `tabSheet` | 원본 시트 탭 선택 | |
| `grdCell` | 그리드 셀 값 입력 | |
| `btnPreview` | 누적곡선 미리보기 열기/접기 | |
| `btnReset` | 시트 초기화 | |
| `btnAplyRevert` | 반영 세트 되돌리기 | |

---

## PM10107S 시설물 매핑 관리

### 개요
- 화면설명: 여객시설과 CAST 시뮬레이션시설명의 매핑 현황을 도면과 목록으로 확인하고 시뮬레이션시설명을 변경하는 화면이다.

### 화면 설명
- 주기/빈도: 유지
- 설명: 터미널을 선택하여 시설물 매핑 현황을 조회하고 CAST 시뮬레이션명을 수정, 저장하며 조회결과를 엑셀로 저장한다.
- 특이사항: 시뮬레이션 입력 대상 시설물의 CAST 시뮬레이션시설 매핑을 관리하며, CAST 시뮬레이션명은 시설마다 서로 다르게 지정한다.

### 항목 설명

#### 조회조건
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 터미널선택 | tmnlId | E | Y | Radio | T1 | T1:T1터미널, T2:T2터미널 |

#### 매핑 상태 요약
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 전체 | all | R |  | Int |  | 조회한 터미널의 전체 시설 건수 |
| 정상 | mapped | R |  | Int |  | CAST 시뮬레이션명이 있고 사용 중인 시설 건수 |
| 미매핑 | unmapped | R |  | Int |  | CAST 시뮬레이션명이 없는 시설 건수 |
| 미사용 | unused | R |  | Int |  | 사용하지 않는 시설 건수 |

#### 시설 배치
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 시설 배치 | - | R |  | 맵 이미지 |  | 터미널 도면에 아일랜드, 출국장 위치와 미매핑 포함 여부 표시 |

#### 매핑 상세
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 여객시설 | psgFcltNm | R |  | String |  | 여객시설명과 여객시설코드 표시 |
| CAST 시뮬레이션 | smltFcltNm | R |  | String |  | 매핑이 없으면 매핑 없음 표시 |
| 상태 | useYn | R |  | String |  | 정상, 미매핑, 미사용 |
| 시설유형 | fcltType | R |  | String |  |  |
| 설명 | psgFcltExpln | R |  | String |  |  |
| 최종수정 | lastMdfcnDt | R |  | String |  | 최종수정일자와 수정자 표시 |

#### 시설 목록
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 시설그룹 선택 | upPsgFcltCd | E |  | Button | 전체 | 시설그룹별 건수 표시 |
| 시설명/코드 검색 | keyword | E |  | String |  |  |
| 시설그룹 | upPsgFcltNm | R |  | String |  |  |
| 여객시설코드 | psgFcltCd | R |  | String |  |  |
| 여객시설명 | psgFcltNm | R |  | String |  |  |
| CAST 시뮬레이션명 | smltFcltNm | E |  | String |  | 다른 시설과 같은 이름은 저장 불가 |
| 상태 | useYn | R |  | String |  | 정상, 미매핑, 미사용 |

### 이벤트/처리 로직

| 이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스 |
|---|---|---|---|
| 화면로딩<br>btnLoad | onLoad | 화면이 로딩될 때 T1터미널의 시설물 매핑 목록과 도면 위치 정보가 조회된다. | CastFcltServiceImpl.retrieveFcltMapList |
| 터미널선택<br>rdoTerSe | onChange | 조회하고자 하는 터미널을 선택할 수 있다. | 클라이언트에서 구현 |
| 검색<br>btnSearch | onClick | 선택한 터미널의 시설물 매핑 목록과 도면 위치 정보가 조회된다.<br>저장하지 않은 변경이 있으면 변경 내용을 버릴지 확인한다. | CastFcltServiceImpl.retrieveFcltMapList |
| 상태요약선택<br>btnSttsSmry | onClick | 선택한 매핑 상태의 시설만 목록에 표시한다. | 클라이언트에서 구현 |
| 시설배치선택<br>imgFcltMarker | onClick | 도면에서 선택한 아일랜드, 출국장의 시설만 목록에 표시한다. 다시 선택하면 해제된다. | 클라이언트에서 구현 |
| 시설그룹선택<br>btnFcltGrp | onClick | 선택한 시설그룹의 시설만 목록에 표시한다. | 클라이언트에서 구현 |
| 시설검색<br>txtKeyword | onChange | 입력한 시설명, 코드가 포함된 시설만 목록에 표시한다. | 클라이언트에서 구현 |
| 목록선택<br>grdFcltMap | onClick | 선택한 시설의 매핑 상세가 표시된다. | 클라이언트에서 구현 |
| CAST시뮬레이션명입력<br>txtSmltFcltNm | onChange | 목록에서 CAST 시뮬레이션명을 바로 수정한다.<br>다른 시설과 이름이 겹치면 저장할 수 없다. | 클라이언트에서 구현 |
| 엑셀저장<br>btnPrint | onClick | 현재 목록에 표시된 시설을 CSV 파일로 저장한다. | 클라이언트에서 구현 |
| 되돌리기<br>btnRevert | onClick | 저장하지 않은 변경을 모두 버린다. | 클라이언트에서 구현 |
| 저장<br>btnSave | onClick | 수정한 CAST 시뮬레이션명을 저장하고 목록을 다시 조회한다. | CastFcltServiceImpl.saveFcltMapList<br>CastFcltServiceImpl.retrieveFcltMapList |

## PM10109S 시뮬레이션 실행 관리

### 개요
- 화면설명: 일일, 사용자 시뮬레이션의 수행 현황과 이력을 조회하고 수행 결과와 사용자 시뮬레이션 조건을 확인하는 화면이다.

### 화면 설명
- 주기/빈도: 유지
- 설명: 조회 기간을 설정하여 시뮬레이션 수행 현황과 이력을 조회하고, 결과와 조건 화면으로 이동하거나 대기 중인 본인 요청을 취소한다.
- 특이사항: 선택한 주기마다 자동으로 다시 조회하며, 사용자 시뮬레이션 요청은 대기 상태인 본인 요청만 취소할 수 있다.

### 항목 설명

#### 조회조건
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 시작일시 | bgnDt | E | Y | Calendar | 현재날짜 00:00 | 날짜, 시, 분(10분 단위) 선택 |
| 종료일시 | endDt | E | Y | Calendar | 현재날짜 23:50 | 날짜, 시, 분(10분 단위) 선택 |
| 자동 조회 | refreshSeconds | E |  | Combo | 30초 | 10, 30, 60, 90, 120, 180, 300초 |

#### 수행 현황 요약
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 전체 수행 | totCnt | R |  | Int |  |  |
| 완료 | doneCnt | R |  | Int |  |  |
| 대기/진행중 | runningCnt | R |  | Int |  |  |
| 평균 수행시간 | avgExecMin | R |  | String |  | 분, 초 표시 |

#### 일일 시뮬레이션 이력
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 펼치기/접기 | standardCollapsed | E |  | Button | 접기 |  |
| 번호 | rowNum | R |  | Number |  |  |
| 시작일시 | smltFlfmtBgngDt | R |  | String |  |  |
| 종료일시 | smltFlfmtEndDt | R |  | String |  |  |
| 소요시간(분) | execMin | R |  | Int |  |  |
| 상태 | smltFlfmtSttsCd | R |  | String |  | WAITING:대기, RUNNING:진행중, DONE:완료, FAILED:실패, CANCELLED:취소 |
| 결과 | btnDetail | E |  | Button |  | 완료 건만 선택 가능 |

#### 사용자 시뮬레이션 이력
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 사용자 평균 수행시간 | userAverage | R |  | String |  | 조회 기간의 완료 건 기준 |
| 번호 | rowNum | R |  | Number |  |  |
| 부서 | deptNm | R |  | String |  |  |
| 성명 | userNm | R |  | String |  |  |
| 시작일시 | smltFlfmtBgngDt | R |  | String |  |  |
| 종료일시 | smltFlfmtEndDt | R |  | String |  |  |
| 소요시간(분) | execMin | R |  | Int |  |  |
| 상태 | smltFlfmtSttsCd | R |  | String |  | 진행중이면 예상 진행률 표시 |
| 조건 | btnCndtn | E |  | Button |  |  |
| 결과 | btnDetail | E |  | Button |  | 완료 건만 선택 가능 |
| 취소 | btnReqCncl | E |  | Button |  | 대기 상태인 본인 요청만 표시 |

### 이벤트/처리 로직

| 이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스 |
|---|---|---|---|
| 화면로딩<br>btnLoad | onLoad | 화면이 로딩될 때 현재날짜 00:00~23:50 기간의 수행 현황 요약과 일일, 사용자 시뮬레이션 이력이 조회된다. | CastMntrServiceImpl.retrieveSmltExecSmry<br>CastMntrServiceImpl.retrieveSmltExecList |
| 시작일자클릭<br>btnBgnDt | onClick | 날짜를 선택할 수 있는 달력 레이어가 표시된다. | 클라이언트에서 구현 |
| 종료일자클릭<br>btnEndDt | onClick | 날짜를 선택할 수 있는 달력 레이어가 표시된다. | 클라이언트에서 구현 |
| 시분선택<br>cboHm | onChange | 시작일시, 종료일시의 시, 분을 선택할 수 있다. | 클라이언트에서 구현 |
| 검색<br>btnSearch | onClick | 설정한 조회 기간의 수행 현황 요약과 시뮬레이션 이력이 조회된다. | CastMntrServiceImpl.retrieveSmltExecSmry<br>CastMntrServiceImpl.retrieveSmltExecList |
| 자동조회주기선택<br>cboRfrsh | onChange | 자동으로 다시 조회할 주기를 선택할 수 있다. | 클라이언트에서 구현 |
| 자동조회<br>tmrRfrsh | onTimer | 선택한 주기마다 현재 조회 기간의 수행 현황 요약과 시뮬레이션 이력이 다시 조회된다. | CastMntrServiceImpl.retrieveSmltExecSmry<br>CastMntrServiceImpl.retrieveSmltExecList |
| 상태요약선택<br>btnSttsSmry | onClick | 전체 수행, 완료, 대기/진행중 카드를 선택하면 해당 상태의 이력만 목록에 표시한다. | 클라이언트에서 구현 |
| 펼치기/접기<br>btnFold | onClick | 일일 시뮬레이션 이력 목록을 펼치거나 접는다. | 클라이언트에서 구현 |
| 결과보기<br>btnDetail | onClick | 해당 행의 시뮬레이션 정보를 조회하여 일일 시뮬레이션 결과 조회 또는 사용자 시뮬레이션 결과 조회 화면으로 이동한다. | CastMntrServiceImpl.retrieveSmltExecDetail |
| 조건보기<br>btnCndtn | onClick | 해당 행의 시뮬레이션 정보를 조회하여 사용자 시뮬레이션 조건 설정 화면으로 이동한다. 조건은 조회만 할 수 있다. | CastMntrServiceImpl.retrieveSmltExecDetail |
| 요청취소<br>btnReqCncl | onClick | 확인 후 대기 중인 본인 시뮬레이션 요청을 취소하고 목록을 다시 조회한다. 저장한 조건은 유지된다. | CastMntrServiceImpl.cancelUserSmlt |

## PM10110S CAST 설정

### 개요
- 화면설명: CAST 운영을 위한 여객 동선별 데이터 연결 항목을 카테고리 단위로 관리하는 화면이다.

### 화면 설명
- 주기/빈도: 유지
- 설명: 카테고리를 선택하여 터미널별 여객 동선 시설그룹의 설정값을 조회, 수정하고 카테고리 복제, 운영 반영, 반영 이력 되돌리기와 엑셀저장을 한다.
- 특이사항: 운영 기준 카테고리는 운영 반영으로만 바뀌고, 전처리 결과 카테고리는 조회만 할 수 있다.

### 항목 설명

#### 조회조건
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 설정 카테고리 | fixAtrbGroupId | E | Y | Combo |  | 카테고리명(카테고리ID) 표시 |
| 카테고리 상태 | baseYn | R |  | String |  | 운영 기준, 전처리 결과, 확정, 미확정 |
| 등록일시 | frstRegDt | R |  | String |  | 전처리 결과는 갱신일시 표시 |

#### 여객 동선
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 터미널별 여객 동선 | - | R |  | 차트 |  | T1터미널, T2터미널의 체크인, 출국장, 시큐리티, 출입국심사, 게이트 영역 표시 |

#### 데이터 설정 팝업
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 시설그룹명 | groupNm | R |  | String |  | 터미널, 카테고리명, 시설그룹 설명 함께 표시 |
| 원본 시트 | sheetNm | E |  | Button |  | 시트명과 행 수 표시(예: 여객유형속성, 출현속성, 서비스속성) |
| 현재 시트에서 검색 | query | E |  | String |  |  |
| 행 수 | rowCnt | R |  | Int |  |  |
| 이 시트 변경 | sheetChangeCount | R |  | Int |  | 저장하지 않은 변경 건수 |
| 데이터 그리드 | - | E |  | 그래프 표 |  | 시트의 열 구성에 따라 값을 입력. 운영 기준, 전처리 결과 카테고리는 수정 불가 |
| 누적곡선 미리보기 | - | R |  | 차트 |  | 누적 검증 시트에서만 표시 |

#### 카테고리 복제 팝업
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 원본 카테고리 | srcFixAtrbGroupId | R |  | String |  | 현재 선택한 카테고리 |
| 카테고리명 | atrbGroupNm | E | Y | String |  | 신규 카테고리명 |

#### 운영 반영 이력 팝업
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 반영일시 | frstRegDt | R |  | String |  |  |
| 원본 카테고리 | srcFixAtrbGroupId | R |  | String |  |  |
| 행수 | aplyRowCnt | R |  | Int |  |  |
| 반영자 | frstRgtrId | R |  | String |  |  |
| 상태 | cnclYn | R |  | String |  | N:반영, Y:되돌림 |
| 되돌리기 | btnAplyRevert | E |  | Button |  | 되돌릴 수 있는 반영 세트만 선택 가능 |

### 이벤트/처리 로직

#### CAST 설정
| 이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스 |
|---|---|---|---|
| 화면로딩<br>btnLoad | onLoad | 화면이 로딩될 때 카테고리 목록과 T1, T2 터미널의 시설그룹 목록이 조회되고 첫 번째 카테고리가 선택된다. | CastConfigServiceImpl.retrieveCategoryList<br>CastConfigServiceImpl.retrieveGroupList |
| 카테고리선택<br>cboCtgr | onChange | 선택한 카테고리의 설정값을 조회 대상으로 바꾼다.<br>저장하지 않은 변경이 있으면 변경 내용을 버릴지 확인한다. | 클라이언트에서 구현 |
| 복제<br>btnCopy | onClick | 카테고리 복제 팝업이 표시된다. | 클라이언트에서 구현 |
| 저장<br>btnSave | onClick | 데이터 설정 팝업에서 수정한 값을 검증한 뒤 선택한 카테고리에 저장한다.<br>시트별 합계 기준에 맞지 않으면 저장하지 않고 안내한다. | CastConfigServiceImpl.saveCategorySet |
| 운영반영<br>btnAply | onClick | 확인 후 선택한 카테고리의 T1, T2 전체 설정을 운영 기준정보에 반영한다. | CastConfigServiceImpl.applyCategorySet |
| 엑셀저장<br>btnPrint | onClick | 선택한 카테고리의 전체 설정을 엑셀 파일로 저장한다. | CastConfigServiceImpl.retrieveCategorySet |
| 반영이력<br>btnAplyHist | onClick | 운영 반영 이력 팝업이 표시된다. | CastConfigServiceImpl.retrieveApplySetHistory |
| 시설그룹선택<br>imgFcltGrp | onClick | 여객 동선에서 선택한 시설그룹의 데이터 설정 팝업이 표시되고 첫 번째 원본 시트의 데이터가 조회된다. | CastConfigServiceImpl.retrieveDataset |

#### 데이터 설정 팝업
| 이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스 |
|---|---|---|---|
| 시트선택<br>tabSheet | onClick | 선택한 원본 시트의 데이터가 조회된다. | CastConfigServiceImpl.retrieveDataset |
| 시트검색<br>txtKeyword | onChange | 입력한 값이 포함된 행만 표시한다. | 클라이언트에서 구현 |
| 값입력<br>grdCell | onChange | 셀 값을 수정한다. 수정한 값은 화면의 저장 버튼으로 저장한다. | 클라이언트에서 구현 |
| 누적곡선미리보기<br>btnPreview | onClick | 수정 중인 값으로 그린 누적곡선 차트를 펼치거나 접는다. | 클라이언트에서 구현 |
| 초기화<br>btnReset | onClick | 확인 후 이 시트의 수정 내용을 모두 버린다. | 클라이언트에서 구현 |

#### 카테고리 복제 팝업
| 이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스 |
|---|---|---|---|
| 저장<br>btnSave | onClick | 원본 카테고리의 전체 설정을 입력한 카테고리명으로 복제하고, 복제한 카테고리를 선택한다. | CastConfigServiceImpl.cloneCategory<br>CastConfigServiceImpl.retrieveCategoryList |

#### 운영 반영 이력 팝업
| 이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스 |
|---|---|---|---|
| 되돌리기<br>btnAplyRevert | onClick | 확인 후 선택한 반영 세트의 전체 설정을 반영 직전 값으로 복원한다. 최신 반영 세트부터 되돌릴 수 있다. | CastConfigServiceImpl.revertApplySet<br>CastConfigServiceImpl.retrieveApplySetHistory |

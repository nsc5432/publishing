# UI/UX 설계서 현행화 3단계 초안 — 사용자 시뮬레이션 조건 설정 4개 화면

반영 입력 형식은 [계획](../2026-12-11-uiux-spec-update.md) §5.2를 따른다. 이 머리말(첫 `## PM1xxxxS` 전까지)은 반영하지 않는다.

### 기존 대비 변경 요약

| 화면 | 영역 | 이벤트 |
|---|---|---|
| PM10401S 기준일자/터미널 관리 | 기준일자/터미널 선택 영역 → `조회조건`(기준일자), `일일 현황`, `터미널 선택`(T1, T2 체크), `조건 설정 단계`. 운항편수, 여객수 영역 삭제(현행 터미널 선택 화면에 없음) | 불러오기, 영역 열기 4개(btnFlt, btnCic, btnSci, btnSc) 삭제. 화면로딩, 검색, 시작, 단계선택, 현재상태 저장 추가. 시뮬레이션 수행 → 시뮬레이션 실행(시뮬레이션 실행 관리 화면 이동) |
| PM10402S 운항 정보 변경 관리 | 운항편수, 여객수 영역 → `터미널별 운항편/여객수`(요약, 편집 선택, 차트). 운항편 전체 비율 수정, 시간대별 운항편 수정, 시간대별 승객수 영역 → `시간대별 승객 수`(오전/오후, 일괄 조정, 시간대별 표와 수정) | 불러오기, 운항편 적용, 영역 열기 4개 삭제. 터미널 편집 선택, 오전/오후, 일괄 조정, 시간대 조정 추가 |
| PM10403S 체크인카운터 정보 변경 관리 | 체크인카운터 수정 영역 → `터미널별 체크인카운터`(요약, 운항 요약, 시간대별 운영 아일랜드), `아일랜드 편집`(아일랜드, 부스, 운영시간/항공사, 셀프체크인/셀프백드롭), `부스별 배정 팝업` | 불러오기, 설정, 영역 열기 4개 삭제. 아일랜드 블럭 선택, 아일랜드 선택, 부스 선택, 운영시간 선택, 항공사 배정, 수량 조정, 상세 보기, 적용, 취소 추가 |
| PM10404S 출국장 정보 변경 관리 | 작성 안내 문구 영역 삭제. `터미널별 출국장`, `출국장 편집`(운영 여부, 운영시간, 일반/스마트패스/보안검색대 수량) 새로 작성 | 이벤트 표 새로 작성 |

- 공통: 네 화면은 `/rui/pm/user-smlt/config` 한 화면이다. 조회조건(기준일자), 조건 설정 단계와 상단 바 이벤트(기준일자클릭, 검색, 단계선택, 현재상태 저장, 시뮬레이션 실행)는 네 섹션에 같은 문장, 같은 ID로 적었다. 터미널 편집 선택 스위치는 단계 화면(PM10402S~PM10404S)에 같은 문장으로 적었다.
- 지도 보기 API(`retrieveFcltMap`)는 React에서 부르지 않아 적지 않았다. 툴팁, 상단 바의 최근 저장 일시(마우스를 올리면 표시), 팝업 닫기, 터미널 패널 클릭으로 편집 대상 터미널을 바꾸는 동작은 적지 않았다.
- 2)주기/빈도는 PM10404S만 `사용주기 입력` → `수시`로 바꾸고 나머지는 유지했다.

### 확인 결과

2026-12-11 사용자 확인: 1, 3은 제안대로 확정했고 2는 사용자가 결과 docx에서 직접 고치기로 했다.

1. **새 이벤트 ID**: 아래 "이번 단계에서 정한 이벤트 ID"의 신규 ID를 확정했다.
2. **PM10404S 1)사용자 행**: 초안에서 다루지 않는다. 사용자가 직접 수정한다.
3. **알림만**: 터미널 선택 화면의 안내 문구는 "실행할 때는 선택과 관계없이 T1/T2 전체 조건을 사용합니다"이지만, 현행 동작은 편집 선택한 터미널만 실행 대상이다(`tmnlIdList`, [사용자 시뮬레이션](../../implementation/user-simulation.md) 2026-11-29 변경). 초안은 현행 동작 기준으로 적었다. 화면 문구(image26 포함)는 바꾸지 않는다.

### 이번 단계에서 정한 이벤트 ID

| ID | 조작 | 비고 |
|---|---|---|
| `btnLoad`, `btnFltDt`, `btnSearch`, `btnSave` | 화면로딩, 기준일자클릭, 검색, 현재상태 저장 | 기존 |
| `btnRun` | 시뮬레이션 실행 | 기존(원본 시뮬레이션 수행) |
| `imgIland`, `imgDg` | 시간대별 운영 차트의 아일랜드, 출국장 블럭 선택 | 2단계(도면의 아일랜드, 출국장 선택) |
| `btnFcltUnit` | 편집 영역의 아일랜드, 출국장 선택 | 2단계 |
| `btnDetail` | 상세 보기(부스별 배정 팝업) | 1, 2단계 |
| `btnRevert` | 적용하지 않은 변경 되돌리기(취소) | 1단계 |
| `chkTerSe` | 터미널 선택 화면의 T1, T2 선택 | 신규(`chk` 접두어 신규) |
| `btnStart` | 선택한 터미널로 시작 | 신규 |
| `tabStep` | 조건 설정 단계 선택(이전 단계, 다음 단계 포함) | 신규 |
| `btnTmnlEdit` | 터미널 편집 선택 스위치 | 신규 |
| `btnHalf` | 오전/오후 전환 | 신규 |
| `btnAjmtAll` | 일괄 조정 비율 증감 | 신규 |
| `grdAjmtRt` | 시간대별 조정 비율 증감 | 신규 |
| `btnBooth` | 부스 선택 | 신규 |
| `imgOprHour` | 운영시간/항공사의 시간대 선택 | 신규 |
| `btnAln` | 항공사 배정 | 신규 |
| `btnCntStep` | 셀프 서비스, 검색대 수량 증감 | 신규 |
| `btnEditAply` | 편집 영역 적용 | 신규(1단계 `btnAply`는 운영 반영이라 따로 지었다) |
| `rdoOprYn` | 출국장 운영 여부 | 신규 |
| `tmOprTime` | 출국장 운영시간 선택 | 신규 |

---

## PM10401S 사용자 시뮬레이션 기준일자/터미널 관리

### 개요
- 화면설명: 사용자 시뮬레이션 조건을 설정할 기준일자와 편집할 터미널을 선택하고, 설정한 조건의 저장과 시뮬레이션 실행을 요청하는 화면이다.

### 화면 설명
- 주기/빈도: 유지
- 설명: 기준일자를 설정하여 일일 현황을 확인하고 편집할 터미널을 선택하여 조건 설정 단계를 시작하며, 설정한 조건을 저장하거나 시뮬레이션을 실행한다.
- 특이사항: 시뮬레이션 실행 관리 화면의 조건보기로 열면 저장된 조건을 읽기 전용으로 보여주며 결과 화면으로 버튼으로 돌아간다.

### 항목 설명

#### 조회조건
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 기준일자 | ymd | E | Y | Calendar | 현재날짜 |  |

#### 일일 현황
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 일일 운항계획 | fltPlan | R |  | Int |  | 운항편, 총 여객, 출발, 도착 편수와 여객수 |
| 승객예고/실적 비교 | hourlyPsgList | R |  | 차트 |  | T1, T2 시간대별 예고(막대)와 실적(선) |
| 요일 속성 | dowAttr | R |  | String |  | 주중, 주말 전일, 주말 중 해당 요일과 특이점 표시 |
| 기상정보 | weather | R |  | String |  | 최고, 최저 기온, 습도, 풍속, 기압 |

#### 터미널 선택
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 터미널선택 | tmnlIdList | E | Y | Checkbox |  | T1:Terminal1, T2:Terminal2. 하나 이상 선택 |

#### 조건 설정 단계
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 단계 | activeTab | E |  | Button | 운항편/여객수 | 운항편/여객수, 체크인 카운터, 출국장. 시작 후 상단 바에 표시 |

### 이벤트/처리 로직

| 이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스 |
|---|---|---|---|
| 화면로딩<br>btnLoad | onLoad | 화면이 로딩될 때 현재날짜의 일일 현황과 T1, T2 사용자 시뮬레이션 정보를 조회하고 터미널 선택 화면을 보여준다. | CastSmryServiceImpl.retrieveDailySmltHeader<br>CastUserSmltServiceImpl.retrieveUserSmltInfo |
| 터미널선택<br>chkTerSe | onClick | 편집할 터미널(T1, T2)을 선택하거나 해제한다. | 클라이언트에서 구현 |
| 시작<br>btnStart | onClick | 선택한 터미널로 조건 설정 단계를 시작하고 운항편/여객수 단계를 연다. 터미널을 선택하지 않으면 버튼이 비활성화된다. | CastUserSmltServiceImpl.retrieveFltPsgInfo |
| 기준일자클릭<br>btnFltDt | onClick | 날짜를 선택할 수 있는 달력 레이어가 표시된다. | 클라이언트에서 구현 |
| 검색<br>btnSearch | onClick | 선택한 기준일자의 사용자 시뮬레이션 정보와 열어 본 단계의 T1, T2 조건을 다시 조회한다. 터미널 선택 화면에서는 일일 현황을 다시 조회한다. 저장하지 않은 변경 내용은 버려진다. | CastUserSmltServiceImpl.retrieveUserSmltInfo<br>CastSmryServiceImpl.retrieveDailySmltHeader<br>CastUserSmltServiceImpl.retrieveFltPsgInfo<br>CastUserSmltServiceImpl.retrieveChknCounterInfo<br>CastUserSmltServiceImpl.retrieveDepInfo |
| 단계선택<br>tabStep | onClick | 운항편/여객수, 체크인 카운터, 출국장 중 선택한 단계로 전환된다. 이전 단계, 다음 단계 버튼으로 앞뒤 단계로 옮길 수 있다. 처음 여는 단계는 해당 조건을 조회하고, 앞서 편집한 단계의 변경 내용은 유지된다. | 클라이언트에서 구현 |
| 현재상태 저장<br>btnSave | onClick | 열어 본 단계의 T1, T2 조건을 저장하고 사용자 시뮬레이션 정보를 다시 조회한다. 조건을 불러오지 못한 단계가 있으면 안내 메시지를 보여준다. | CastUserSmltServiceImpl.saveFltPsgInfo<br>CastUserSmltServiceImpl.saveChknCounterInfo<br>CastUserSmltServiceImpl.saveDepInfo<br>CastUserSmltServiceImpl.retrieveUserSmltInfo |
| 시뮬레이션 실행<br>btnRun | onClick | 실행 확인 후 변경한 조건으로 편집 선택한 터미널의 사용자 시뮬레이션 실행을 요청하고 시뮬레이션 실행 관리 화면으로 이동한다. | CastUserSmltServiceImpl.executeUserSmlt |

## PM10402S 사용자 시뮬레이션 운항 정보 변경 관리

### 개요
- 화면설명: 선택한 기준일자, 터미널의 운항편, 여객수를 조회하고 시간대별 승객 수 조정 비율을 변경하는 화면이다.

### 화면 설명
- 주기/빈도: 유지
- 설명: 터미널별 운항편, 여객수와 시간대별 승객 수를 확인하고 일괄 조정 또는 시간대별 조정 비율을 변경하여 시뮬레이션 조건으로 저장한다.
- 특이사항: 조정 비율은 5% 단위로 바꾸며, 바꾼 비율에 따라 운항편, 여객 요약과 변경 승객 수가 다시 계산된다.

### 항목 설명

#### 조회조건
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 기준일자 | ymd | E | Y | Calendar | 현재날짜 |  |

#### 조건 설정 단계
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 단계 | activeTab | E |  | Button | 운항편/여객수 | 운항편/여객수, 체크인 카운터, 출국장 |

#### 터미널별 운항편/여객수
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 운항편 | fltCnt | R |  | Int |  | 조정 비율 반영 |
| 여객 | psgCnt | R |  | Int |  | 조정 비율 반영 |
| 최다 운항 시간대 | peakTime | R |  | String |  |  |
| 편집 선택 | enabled | E |  | Button |  | 편집, 선택 안 함 |
| 운항편/여객수 차트 | - | R |  | 차트 |  | 시간대별 승객(명), 운항(편) |

#### 시간대별 승객 수
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 오전/오후 | half | E |  | Button | 오전 | 표시 시간대 전환. 변경 승객 수 증감 표시 |
| 일괄 조정 | ajmtRt | E |  | Number |  | 모든 시간대에 같은 비율(%) 적용 |
| 시작시간 | bgnTime | R |  | String |  |  |
| 종료시간 | endTime | R |  | String |  |  |
| 승객 수 | psgCnt | R |  | Int |  |  |
| 변경 승객 수 | - | R |  | Int |  | 조정 비율 반영 승객 수 |
| 수정 | ajmtRt | E |  | Number |  | 시간대별 조정 비율(%) |

### 이벤트/처리 로직

| 이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스 |
|---|---|---|---|
| 화면로딩<br>btnLoad | onLoad | 운항편/여객수 단계가 열릴 때 기준일자의 T1, T2 운항편, 여객수와 시간대별 조정 비율이 조회된다. | CastUserSmltServiceImpl.retrieveFltPsgInfo |
| 터미널 편집 선택<br>btnTmnlEdit | onClick | 터미널 패널의 스위치로 편집할 터미널을 켜고 끈다. 편집 터미널은 하나 이상 남아 있어야 하며, 편집 선택한 터미널이 실행 대상이 된다. | 클라이언트에서 구현 |
| 오전/오후<br>btnHalf | onClick | 시간대별 승객 수 표를 오전 또는 오후 시간대로 전환한다. | 클라이언트에서 구현 |
| 일괄 조정<br>btnAjmtAll | onClick | 좌우 버튼으로 전체 조정 비율을 증감하고 모든 시간대의 비율을 같은 값으로 바꾼다. 요약, 차트, 변경 승객 수에 바로 반영된다. | 클라이언트에서 구현 |
| 시간대 조정<br>grdAjmtRt | onClick | 좌우 버튼으로 선택한 시간대의 조정 비율만 증감한다. 요약, 차트, 변경 승객 수에 바로 반영된다. | 클라이언트에서 구현 |
| 기준일자클릭<br>btnFltDt | onClick | 날짜를 선택할 수 있는 달력 레이어가 표시된다. | 클라이언트에서 구현 |
| 검색<br>btnSearch | onClick | 선택한 기준일자의 사용자 시뮬레이션 정보와 열어 본 단계의 T1, T2 조건을 다시 조회한다. 터미널 선택 화면에서는 일일 현황을 다시 조회한다. 저장하지 않은 변경 내용은 버려진다. | CastUserSmltServiceImpl.retrieveUserSmltInfo<br>CastSmryServiceImpl.retrieveDailySmltHeader<br>CastUserSmltServiceImpl.retrieveFltPsgInfo<br>CastUserSmltServiceImpl.retrieveChknCounterInfo<br>CastUserSmltServiceImpl.retrieveDepInfo |
| 단계선택<br>tabStep | onClick | 운항편/여객수, 체크인 카운터, 출국장 중 선택한 단계로 전환된다. 이전 단계, 다음 단계 버튼으로 앞뒤 단계로 옮길 수 있다. 처음 여는 단계는 해당 조건을 조회하고, 앞서 편집한 단계의 변경 내용은 유지된다. | 클라이언트에서 구현 |
| 현재상태 저장<br>btnSave | onClick | 열어 본 단계의 T1, T2 조건을 저장하고 사용자 시뮬레이션 정보를 다시 조회한다. 조건을 불러오지 못한 단계가 있으면 안내 메시지를 보여준다. | CastUserSmltServiceImpl.saveFltPsgInfo<br>CastUserSmltServiceImpl.saveChknCounterInfo<br>CastUserSmltServiceImpl.saveDepInfo<br>CastUserSmltServiceImpl.retrieveUserSmltInfo |
| 시뮬레이션 실행<br>btnRun | onClick | 실행 확인 후 변경한 조건으로 편집 선택한 터미널의 사용자 시뮬레이션 실행을 요청하고 시뮬레이션 실행 관리 화면으로 이동한다. | CastUserSmltServiceImpl.executeUserSmlt |

## PM10403S 사용자 시뮬레이션 체크인카운터 정보 변경 관리

### 개요
- 화면설명: 선택한 기준일자, 터미널의 체크인카운터 아일랜드별 부스 배정 정보를 조회하고 부스별 운영시간, 항공사와 셀프체크인/셀프백드롭 수량을 변경하는 화면이다.

### 화면 설명
- 주기/빈도: 유지
- 설명: 시간대별 운영 아일랜드를 확인하고 아일랜드를 선택하여 부스별 운영시간, 항공사 배정과 셀프 서비스 수량을 변경한다.
- 특이사항: 아일랜드는 L, R 양면에 부스가 18대씩 있으며 운영시간과 항공사는 1시간 단위로 배정한다.

### 항목 설명

#### 조회조건
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 기준일자 | ymd | E | Y | Calendar | 현재날짜 |  |

#### 조건 설정 단계
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 단계 | activeTab | E |  | Button | 운항편/여객수 | 운항편/여객수, 체크인 카운터, 출국장 |

#### 터미널별 체크인카운터
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 전체 아일랜드 수 | - | R |  | Int |  |  |
| 운영 아일랜드 | islandList | R |  | Int |  | 부스가 배정된 아일랜드 수 |
| 운항 요약 | - | R |  | Int |  | 예약승객수(환승객제외), 출국 운항편수, 최다 출발 시간대 |
| 체크인카운터 부스 운영 대수 | - | R |  | Int |  |  |
| 편집 선택 | enabled | E |  | Button |  | 편집, 선택 안 함 |
| 시간대별 운영 아일랜드 | - | E |  | 차트 |  | 시간대별 운영 아일랜드(블럭)와 대기인원수(선). 블럭을 선택하면 그 아일랜드를 편집 |

#### 아일랜드 편집
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 아일랜드 선택 | island | E |  | Button |  | 운영 아일랜드는 색으로 표시 |
| 부스 | boothNo | E |  | Button |  | L, R 면 각 18대. 여러 부스 선택 |
| 운영시간/항공사 | altmntList | E |  | 차트 |  | 선택 부스의 시간대별 항공사 배정. 배정할 시간대 선택 |
| 항공사 | alnCd | E |  | Button |  | 선택한 부스, 시간대에 배정. 미배정 포함 |
| 셀프체크인 | kioskCnt | E |  | Int |  |  |
| 셀프백드롭 | bagDropCnt | E |  | Int |  |  |

#### 부스별 배정 팝업
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 부스별 배정 | boothList | R |  | 그래프 표 |  | 부스별 시간대 항공사 배정, 항공사 색상, 운영시간 |

### 이벤트/처리 로직

| 이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스 |
|---|---|---|---|
| 화면로딩<br>btnLoad | onLoad | 체크인 카운터 단계를 처음 열 때 기준일자의 T1, T2 아일랜드별 부스 배정, 셀프체크인/셀프백드롭 수량, 대기인원과 운항편, 여객수가 조회된다. | CastUserSmltServiceImpl.retrieveChknCounterInfo<br>CastUserSmltServiceImpl.retrieveFltPsgInfo |
| 터미널 편집 선택<br>btnTmnlEdit | onClick | 터미널 패널의 스위치로 편집할 터미널을 켜고 끈다. 편집 터미널은 하나 이상 남아 있어야 하며, 편집 선택한 터미널이 실행 대상이 된다. | 클라이언트에서 구현 |
| 아일랜드 블럭 선택<br>imgIland | onClick | 시간대별 운영 아일랜드 차트에서 블럭을 선택하면 해당 터미널, 아일랜드가 편집 영역에 표시된다. | 클라이언트에서 구현 |
| 아일랜드 선택<br>btnFcltUnit | onClick | 편집 영역에서 선택한 아일랜드의 부스 배정이 표시된다. 운영하지 않는 아일랜드를 선택하면 새로 배정할 수 있다. | 클라이언트에서 구현 |
| 부스 선택<br>btnBooth | onDrag | 부스를 누르거나 끌어서 편집할 부스를 선택한다. | 클라이언트에서 구현 |
| 운영시간 선택<br>imgOprHour | onDrag | 운영시간/항공사에서 배정할 시간대를 끌어서 선택한다. | 클라이언트에서 구현 |
| 항공사 배정<br>btnAln | onClick | 선택한 부스, 시간대에 항공사를 배정한다. 미배정을 선택하면 배정을 지운다. | 클라이언트에서 구현 |
| 수량 조정<br>btnCntStep | onClick | 셀프체크인, 셀프백드롭 수량을 증감한다. | 클라이언트에서 구현 |
| 상세 보기<br>btnDetail | onClick | 선택한 아일랜드의 부스별 배정 팝업이 표시된다. | 클라이언트에서 구현 |
| 적용<br>btnEditAply | onClick | 편집 영역의 변경 내용을 터미널 패널의 차트와 요약에 반영한다. | 클라이언트에서 구현 |
| 취소<br>btnRevert | onClick | 적용하지 않은 편집 영역의 변경 내용을 되돌린다. | 클라이언트에서 구현 |
| 기준일자클릭<br>btnFltDt | onClick | 날짜를 선택할 수 있는 달력 레이어가 표시된다. | 클라이언트에서 구현 |
| 검색<br>btnSearch | onClick | 선택한 기준일자의 사용자 시뮬레이션 정보와 열어 본 단계의 T1, T2 조건을 다시 조회한다. 터미널 선택 화면에서는 일일 현황을 다시 조회한다. 저장하지 않은 변경 내용은 버려진다. | CastUserSmltServiceImpl.retrieveUserSmltInfo<br>CastSmryServiceImpl.retrieveDailySmltHeader<br>CastUserSmltServiceImpl.retrieveFltPsgInfo<br>CastUserSmltServiceImpl.retrieveChknCounterInfo<br>CastUserSmltServiceImpl.retrieveDepInfo |
| 단계선택<br>tabStep | onClick | 운항편/여객수, 체크인 카운터, 출국장 중 선택한 단계로 전환된다. 이전 단계, 다음 단계 버튼으로 앞뒤 단계로 옮길 수 있다. 처음 여는 단계는 해당 조건을 조회하고, 앞서 편집한 단계의 변경 내용은 유지된다. | 클라이언트에서 구현 |
| 현재상태 저장<br>btnSave | onClick | 열어 본 단계의 T1, T2 조건을 저장하고 사용자 시뮬레이션 정보를 다시 조회한다. 조건을 불러오지 못한 단계가 있으면 안내 메시지를 보여준다. | CastUserSmltServiceImpl.saveFltPsgInfo<br>CastUserSmltServiceImpl.saveChknCounterInfo<br>CastUserSmltServiceImpl.saveDepInfo<br>CastUserSmltServiceImpl.retrieveUserSmltInfo |
| 시뮬레이션 실행<br>btnRun | onClick | 실행 확인 후 변경한 조건으로 편집 선택한 터미널의 사용자 시뮬레이션 실행을 요청하고 시뮬레이션 실행 관리 화면으로 이동한다. | CastUserSmltServiceImpl.executeUserSmlt |

## PM10404S 사용자 시뮬레이션 출국장 정보 변경 관리

### 개요
- 화면설명: 선택한 기준일자, 터미널의 출국장 운영 정보를 조회하고 출국장별 운영 여부, 운영시간과 검색대 수량을 변경하는 화면이다.

### 화면 설명
- 주기/빈도: 수시
- 설명: 시간대별 운영 출국장을 확인하고 출국장을 선택하여 운영 여부, 운영시간과 일반, 스마트패스, 보안검색대 수량을 변경한다.
- 특이사항: 출국장은 T1 1~6번, T2 1~2번이며 미사용으로 바꾼 출국장은 운영시간을 수정할 수 없다.

### 항목 설명

#### 조회조건
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 기준일자 | ymd | E | Y | Calendar | 현재날짜 |  |

#### 조건 설정 단계
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 단계 | activeTab | E |  | Button | 운항편/여객수 | 운항편/여객수, 체크인 카운터, 출국장 |

#### 터미널별 출국장
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 전체 출국장 | dptgtList | R |  | Int |  |  |
| 운영 | oprYn | R |  | Int |  | 운영 중인 출국장 수 |
| 운항 요약 | - | R |  | Int |  | 예약승객수(환승객제외), 출국 운항편수, 최다 출발 시간대 |
| 보안검색대 운영 대수 | - | R |  | Int |  |  |
| 편집 선택 | enabled | E |  | Button |  | 편집, 선택 안 함 |
| 시간대별 운영 출국장 | - | E |  | 차트 |  | 시간대별 운영 출국장(블럭)과 대기인원수(선). 블럭을 선택하면 그 출국장을 편집 |

#### 출국장 편집
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 출국장 선택 | dptgtNo | E |  | Button |  | T1 1~6번, T2 1~2번 |
| 출국장 운영 여부 | oprYn | E |  | Radio |  | Y:사용, N:미사용 |
| 운영시간 | oprTimeList | E |  | Time Component |  | 1시간 단위 운영 범위 |
| 일반 | gnrlSrchCntom | E |  | Int |  | 일반 검색대 수량 |
| 스마트패스 | smartPassSrchCntom | E |  | Int |  | 스마트패스 검색대 수량 |
| 보안검색대 | scshCntom | E |  | Int |  |  |

### 이벤트/처리 로직

| 이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스 |
|---|---|---|---|
| 화면로딩<br>btnLoad | onLoad | 출국장 단계를 처음 열 때 기준일자의 T1, T2 출국장별 운영 정보, 대기인원과 운항편, 여객수가 조회된다. | CastUserSmltServiceImpl.retrieveDepInfo<br>CastUserSmltServiceImpl.retrieveFltPsgInfo |
| 터미널 편집 선택<br>btnTmnlEdit | onClick | 터미널 패널의 스위치로 편집할 터미널을 켜고 끈다. 편집 터미널은 하나 이상 남아 있어야 하며, 편집 선택한 터미널이 실행 대상이 된다. | 클라이언트에서 구현 |
| 출국장 블럭 선택<br>imgDg | onClick | 시간대별 운영 출국장 차트에서 블럭을 선택하면 해당 터미널, 출국장이 편집 영역에 표시된다. | 클라이언트에서 구현 |
| 출국장 선택<br>btnFcltUnit | onClick | 편집 영역에서 선택한 출국장의 운영 정보가 표시된다. | 클라이언트에서 구현 |
| 운영 여부<br>rdoOprYn | onChange | 출국장 사용, 미사용을 바꾼다. 미사용이면 운영시간을 수정할 수 없다. | 클라이언트에서 구현 |
| 운영시간 선택<br>tmOprTime | onDrag | 운영시간 바에서 운영할 시간대를 끌어서 선택한다. | 클라이언트에서 구현 |
| 수량 조정<br>btnCntStep | onClick | 일반, 스마트패스, 보안검색대 수량을 증감한다. | 클라이언트에서 구현 |
| 적용<br>btnEditAply | onClick | 편집 영역의 변경 내용을 터미널 패널의 차트와 요약에 반영한다. | 클라이언트에서 구현 |
| 취소<br>btnRevert | onClick | 적용하지 않은 편집 영역의 변경 내용을 되돌린다. | 클라이언트에서 구현 |
| 기준일자클릭<br>btnFltDt | onClick | 날짜를 선택할 수 있는 달력 레이어가 표시된다. | 클라이언트에서 구현 |
| 검색<br>btnSearch | onClick | 선택한 기준일자의 사용자 시뮬레이션 정보와 열어 본 단계의 T1, T2 조건을 다시 조회한다. 터미널 선택 화면에서는 일일 현황을 다시 조회한다. 저장하지 않은 변경 내용은 버려진다. | CastUserSmltServiceImpl.retrieveUserSmltInfo<br>CastSmryServiceImpl.retrieveDailySmltHeader<br>CastUserSmltServiceImpl.retrieveFltPsgInfo<br>CastUserSmltServiceImpl.retrieveChknCounterInfo<br>CastUserSmltServiceImpl.retrieveDepInfo |
| 단계선택<br>tabStep | onClick | 운항편/여객수, 체크인 카운터, 출국장 중 선택한 단계로 전환된다. 이전 단계, 다음 단계 버튼으로 앞뒤 단계로 옮길 수 있다. 처음 여는 단계는 해당 조건을 조회하고, 앞서 편집한 단계의 변경 내용은 유지된다. | 클라이언트에서 구현 |
| 현재상태 저장<br>btnSave | onClick | 열어 본 단계의 T1, T2 조건을 저장하고 사용자 시뮬레이션 정보를 다시 조회한다. 조건을 불러오지 못한 단계가 있으면 안내 메시지를 보여준다. | CastUserSmltServiceImpl.saveFltPsgInfo<br>CastUserSmltServiceImpl.saveChknCounterInfo<br>CastUserSmltServiceImpl.saveDepInfo<br>CastUserSmltServiceImpl.retrieveUserSmltInfo |
| 시뮬레이션 실행<br>btnRun | onClick | 실행 확인 후 변경한 조건으로 편집 선택한 터미널의 사용자 시뮬레이션 실행을 요청하고 시뮬레이션 실행 관리 화면으로 이동한다. | CastUserSmltServiceImpl.executeUserSmlt |

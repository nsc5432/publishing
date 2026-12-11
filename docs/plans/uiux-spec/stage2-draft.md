# UI/UX 설계서 현행화 2단계 초안 — 일일 시뮬레이션 결과 8개 화면

반영 입력 형식은 [계획](../2026-12-11-uiux-spec-update.md) §5.2를 따른다. 이 머리말(첫 `## PM1xxxxS` 전까지)은 반영하지 않는다.

### 기존 대비 변경 요약

| 화면 | 영역 | 이벤트 |
|---|---|---|
| PM10301S 결과 조회 | 조회조건은 기준일자만 남기고 마지막 계산, 재계산 예정을 넣었다. 운항계획 → `일일 현황`(운항계획, 승객예고/실적 비교, 요일 속성, 기상정보, PRIME TIME). `시뮬레이션 요약(T1,T2)`의 하위 영역을 `터미널 현황`, `조회 시각 요약`, `시설 카드`, `예측 상세`로 다시 썼다(최다 혼잡 예측 3개 표 삭제). `혼잡해소 시나리오 팝업`, `실행경과 팝업` 추가 | 이벤트 표 1개 → 3개(결과 조회, 혼잡해소 시나리오 팝업, 실행경과 팝업). 터미널선택, 가장 혼잡할때 4개 삭제. PRIME TIME 선택, 초기화, 시간대 선택, 조회시각 이동, 요약/상세 전환, 시설 선택, 시설 상세이동, 추천 선택, 실행경과, 터미널 이미지 이동, LNB 이동 4개 추가 |
| PM10302S 맵형태 조회 | 영역 정보 → `혼잡 알림`(혼잡도, 알림, 랜드사이드 요약정보). 시뮬레이션 결과 맵에 출국장 운영시간 추가. `아일랜드 상세 팝업`, `출국장 상세 팝업` 추가 | 이벤트 표 1개 → 3개. 출국장선택, 상세보기, LNB 이동 4개 추가 |
| PM10303S 체크인카운터 혼잡도 조회 | 화면 영역, 개별 체크인카운터 현황 → `체크인카운터 요약`(요약 바, 혼잡 알림), `아일랜드 혼잡 현황`(보기 전환) | 셀프체크인/백드롭, 맵보기, 아일랜드번호 선택, 체크인카운터번호 선택 삭제(현행 화면에 없음) |
| PM10304S 체크인카운터 혼잡도 상세 조회 | 리스트영역 → `아일랜드별 Queue/혼잡 현황`(표 보기 12열) | 엑셀다운로드, 셀프체크인/백드롭, 맵보기 삭제. PM10303S와 같은 이벤트 표 |
| PM10305S 체크인카운터 혼잡도 차트 조회 | 조회조건에서 현재일자, 비교일자1, 2, 체크인ID 삭제. 체크인카운터 혼잡도 영역 → `아일랜드 운영 대비 대기인원`(차트, 아일랜드 상태) | 비교일자 클릭 2개, 셀프체크인/백드롭, 맵보기 삭제. PM10303S와 같은 이벤트 표 |
| PM10309S 출국장 혼잡도 조회 | 화면 영역, 출국장 영역, 출국장 구역 영역 → `혼잡 알림`, `맵 보기`(보기 전환, 도면, 출국장 카드) | 출국장 번호 선택(팝업) 삭제(현행은 마우스를 올리면 카드만 강조), 셀프체크인/백드롭 삭제 |
| PM10310S 출국장 혼잡도 상세 조회 | 개별 출국장 영역 → `출국장별 혼잡 현황`(표 보기 8열) | 엑셀다운로드, 셀프체크인/백드롭 삭제. PM10309S와 같은 이벤트 표 |
| PM10311S 출국장 혼잡도 차트 조회 | 조회조건에서 비교일자1, 2, 출국장ID 삭제. 출국장 영역 → `출국장별 대기인원 추이` | 셀프체크인/백드롭 삭제. PM10309S와 같은 이벤트 표 |

- 공통: 터미널선택은 라디오이고 바꾸면 바로 다시 조회한다(`rdoTerSe`, 관련 클래스 표기). 시간 조회 바는 30분 단위이고 재생, 이전, 다음 버튼은 `tmCtrl` 한 행에 합쳤다. 화면 이동은 LNB `일일 시뮬레이션` 메뉴의 요약보기, 맵형태보기, 체크인카운터, 출국장 4개를 8개 섹션에 같은 문장으로 적었다.
- 툴팁, 마우스 올림 강조, 팝업 닫기, 다시 계산/다시 불러오기(오류 재시도)는 적지 않았다.

### 확인 결과

2026-12-11 사용자 확인: 아래 1~3은 제안대로 확정했고 4는 알림으로 처리했다.

1. **체크인카운터 3개 화면 분담(PM10303S~PM10305S)**: 현행 화면에는 맵 보기가 없고 차트(기본), 표 보기만 있다. 아일랜드 칩 줄은 차트 보기에만 나온다. 아래처럼 나눴다.
   - PM10303S: 화면 공통(조회조건, 체크인카운터 요약 바와 혼잡 알림, 보기 전환)과 본문을 한 행으로 묶은 `아일랜드 혼잡 현황`
   - PM10304S: 조회조건 + 표 보기
   - PM10305S: 조회조건 + 차트 보기(차트, 아일랜드 칩)
   - 요약 바, 혼잡 알림은 PM10303S에만 적고 PM10304S, PM10305S는 조회조건만 다시 적었다(§2 공유 화면의 "조회조건, 헤더"). 출국장 3개 화면(PM10309S~PM10311S)도 같은 방식이며 PM10309S는 공통 + 맵 보기(기본)다.
   - 알림만: PM10303S와 PM10305S는 같은 이미지(image21, 차트 보기)를 쓴다. 이미지는 바꾸지 않는다.
2. **매출 패널 생략(PM10302S)**: 아일랜드 상세 팝업의 상업시설 매출 패널(`SalesPanel`)은 매출 원천 API가 없어 `cmrcSales.service.ts`가 목업 데이터만 돌려준다. 운영에서 동작하지 않는 기능이라 초안에서는 항목, 이벤트에서 뺐다. 넣기를 원하면 아일랜드 상세 팝업에 `상업시설 매출 | sales | R | | 차트 | | 매출조회 권한이 있을 때 표시` 한 행을 추가하고 관련 클래스는 적지 않는다.
3. **새 이벤트 ID**: 아래 "이번 단계에서 정한 이벤트 ID"의 신규 ID를 확인해 달라. 보기 전환은 기존 문서에서 `btnMap`(맵형태보기)과 겹쳐 `btnMapView`, `btnTableView`, `btnChartView`로 새로 지었다.
4. **알림만**: 실행경과 팝업 요약 카드 라벨은 화면에서 가운뎃점을 쓰지만 `출국장/보안검색대`로 적었다. image18(PM10301S)에는 실행경과 버튼이 없다(지난 일자 캡처, 금일 일자에서만 보인다).

### 4단계 재사용 구분

4단계(사용자 시뮬레이션 결과)에서 바꿀 일일 전용 문장은 아래와 같다. 나머지 문장은 일일, 사용자 공통이다.

- 화면로딩의 "현재날짜의 일일 시뮬레이션 기준정보를 조회하고"(`retrieveDailySmltBaseInfo`)
- 조회조건의 기준일자(E, 현재날짜), 기준일자클릭(`btnFltDt`), 검색의 "기준일자를 선택하지 않으면 안내 메시지를 보여준다"
- PM10301S 조회조건의 마지막 계산, 재계산 예정, 실행경과의 "금일 일자의 결과에서만 버튼이 보인다"
- LNB 이동 4개(`btnSmry`, `btnMap`, `btnCic`, `btnDg`)와 화면 이동 문장의 "일일 시뮬레이션 결과"

### 이번 단계에서 정한 이벤트 ID

| ID | 조작 | 비고 |
|---|---|---|
| `btnLoad`, `btnSearch`, `rdoTerSe`, `btnFold` | 화면로딩, 검색, 터미널선택(라디오), 펼치기/접기 | 1단계 |
| `btnDetail` | 상세보기(상세 화면 이동) | 1단계 결과보기와 같은 화면 이동 버튼 |
| `btnFltDt` | 기준일자클릭 | 기존 |
| `tmCtrl` | 시간 조회 바(재생, 이전, 다음 포함) | 기존 |
| `imgIland`, `imgDg` | 도면의 아일랜드, 출국장 선택 | 기존 |
| `btnSmry`, `btnMap`, `btnCic`, `btnDg` | LNB 요약보기, 맵형태보기, 체크인카운터, 출국장 | 기존 |
| `btnMapView`, `btnTableView`, `btnChartView` | 맵, 표, 차트 보기 전환 | 신규 |
| `btnPrimeTime` | PRIME TIME 항목 선택 | 신규 |
| `btnPrimeReset` | PRIME TIME 초기화(현재 시각) | 신규 |
| `imgRsltChart` | 시간대별 예측 차트에서 시각 선택 | 신규 |
| `btnTmStep` | 조회 시각 10분 이동 | 신규 |
| `btnSmryDtl` | 요약/상세 전환 | 신규 |
| `btnTmnlMap` | 터미널 이미지 선택(맵형태보기 이동) | 신규 |
| `btnFcltUnit` | 시설 카드의 아일랜드, 출국장 선택(화살표, 칩) | 신규 |
| `btnFcltMove` | 시설 카드 상세 화면 이동(+ 버튼) | 신규 |
| `btnRcmd` | 추천 선택(혼잡해소 시나리오 팝업) | 신규 |
| `btnExcnRpt` | 실행경과 | 신규 |
| `btnTrgtStep` | 목표 해소시간 조정 | 신규 |
| `imgQueueBar` | 수량별 해소 예상 막대 선택 | 신규 |
| `tabTmnl` | 팝업 안 터미널 탭(T1, T2) | 신규 |
| `grdExcnHour` | 실행경과 시각 선택 | 신규 |

---

## PM10301S 일일 시뮬레이션 결과 조회

### 개요
- 화면설명: 일일 시뮬레이션 결과를 운항계획, 터미널별 예측 요약, 체크인카운터와 출국장의 혼잡 예측 및 추천 수량으로 요약하여 조회하는 화면이다.

### 화면 설명
- 주기/빈도: 유지
- 설명: 기준일자를 설정하여 T1, T2 터미널의 시간대별 예측 결과와 시설별 혼잡 예측을 조회하고, PRIME TIME 시각 이동, 혼잡해소 시나리오와 실행경과를 확인한다.
- 특이사항: 터미널마다 조회 시각을 따로 옮길 수 있으며, 실행경과는 금일 일자의 결과에서만 확인할 수 있다.

### 항목 설명

#### 조회조건
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 기준일자 | ymd | E | Y | Calendar | 현재날짜 |  |
| 마지막 계산 | lastCalcDt | R |  | String |  |  |
| 재계산 예정 | nextCalcDt | R |  | String |  |  |

#### 일일 현황
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 일일 운항계획 | fltPlan | R |  | Int |  | 운항편, 총 여객, 출발, 도착 편수와 여객수 |
| 승객예고/실적 비교 | hourlyPsgList | R |  | 차트 |  | T1, T2 시간대별 예고(막대)와 실적(선) |
| 요일 속성 | dowAttr | R |  | String |  | 주중, 주말 전일, 주말 중 해당 요일과 특이점 표시 |
| 기상정보 | weather | R |  | String |  | 최고, 최저 기온, 습도, 풍속, 기압 |
| PRIME TIME | category | E |  | Button |  | 터미널 여객수, 운항편, 체크인카운터, 출국장 |

#### 시뮬레이션 요약(T1,T2)
##### 터미널 현황
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 운항편 | fltCnt | R |  | Int |  | 지난주 同요일 대비 증감 표시 |
| 여객수 | psgCnt | R |  | Int |  | 지난주 同요일 대비 증감 표시 |
| 탑승률 | brdgRate | R |  | Number |  |  |
| 피크시간 | peakTime | R |  | String |  | 피크 시각의 대기인원, 대기시간, 처리인원 함께 표시 |
| 시간대별 예측 | - | E |  | 차트 |  | 시간대별 Cast, Xovis 대기인원과 운항편수. 선택하면 그 시각으로 조회 |

##### 조회 시각 요약
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 조회 시각 | hhmm | E |  | Time Component | 현재시간 | 10분 단위 이동. 현재시간에 가장 가까운 결과 시각 |
| 요약/상세 | viewKind | E |  | Button | 요약 | 요약: 시설 카드, 상세: 예측 상세 표 |
| 운항 계획 | intrvlList | R |  | Int |  | 현재, +1시간, +2시간 구간의 운항편수, 여객수 |
| 전체 대기인원 | smryWtngPsgCnt | R |  | Int |  | PRIME TIME 항목에 따라 랜드사이드, 체크인카운터, 출국장 기준 |
| 평균 대기시간 | smryAvgWtngSec | R |  | String |  | 분 표시 |
| 유입인원 | smryIntvArvlPsgCnt | R |  | Int |  |  |
| 처리인원 | smryIntvPrcsPsgCnt | R |  | Int |  |  |

##### 시설 카드(체크인카운터, 출국장)
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 시설 전체 대기인원 | wtngPsgCnt | R |  | Int |  |  |
| 시설 선택 | unitCd | E |  | Button |  | 화살표, 하단 칩으로 아일랜드(출국장) 선택 |
| 시설 혼잡 현황 | - | R |  | 차트 |  | 혼잡도, 운영 수량, 현재와 +1시간 대기인원, 대기시간, 1시간 유입인원 |
| 현재 운영 | - | R |  | 차트 |  | 현재 운영 수량의 1시간 처리인원과 혼잡해소 예상 |
| 추천 | recommend | E |  | Button |  | 추천 수량. 선택하면 혼잡해소 시나리오 팝업 표시 |
| 추천 운영 | - | R |  | 차트 |  | 추천 수량 적용 시 1시간 처리인원과 혼잡해소 예상 |

##### 예측 상세
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 시간대 | time | R |  | String |  |  |
| 예약승객수 | psgCnt | R |  | Int |  | 운항편 기준이면 운항편수 |
| 유입인원 | arvlPsgCnt | R |  | Int |  |  |
| 처리인원 | prcsPsgCnt | R |  | Int |  |  |
| 대기시간 | wtngHr | R |  | String |  |  |
| 처리시간 | prcsHr | R |  | String |  |  |
| 대기인원 | wtngPsgCnt | R |  | Int |  | 운항편 기준이면 시간대 비중(%) |

#### 혼잡해소 시나리오 팝업
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 대상 시설 | fcltNm | R |  | String |  | 터미널, 체크인카운터(보안검색대), 시설명 |
| 목표 | targetMinutes | E |  | Number | 30분 | 목표 해소시간. 5분 단위 조정 |
| 수량별 해소 예상 | - | E |  | 차트 |  | 운영 수량별 해소 소요시간 막대. 선택한 수량의 상세 표시 |
| 선택 수량, 추천 | - | R |  | String |  | 선택한 수량의 해소 예상과 목표 기준 추천 수량 |
| 시간대별 예측 | - | R |  | 차트 |  | 선택한 수량 운영 시 10분 단위 평균 대기, 유입 |
| 계산 근거 | basis | R |  | String |  | 계산 기준 시각, 해소 기준, 유입률, 처리율 등. 펼쳐서 확인 |

#### 실행경과 팝업
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 터미널 | tmnlId | E |  | Button |  | T1, T2 |
| 실행 요약 | - | R |  | Int |  | 반영 출발편, 제외 출발편, 체크인카운터 배정, 출국장/보안검색대 |
| 시간대별 실행 현황 | - | E |  | 그래프 표 |  | 24시간 축의 출발편(반영, 제외), 아일랜드별 체크인카운터 배정, 출국장 운영, 보안검색대 |
| 시각별 상세 | - | R |  | String |  | 선택한 시각의 배정 카운터, 운영 출국장, 보안검색대 수와 출발편 목록 |
| 제외 출발편 | exclFltList | R |  | 그래프 표 |  | 편명, 항공사, 출발(계획, 예측), 체크인 구간, 여객, 제외 사유. 펼쳐서 확인 |

### 이벤트/처리 로직

#### 결과 조회
| 이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스 |
|---|---|---|---|
| 화면로딩<br>btnLoad | onLoad | 화면이 로딩될 때 현재날짜의 일일 시뮬레이션 기준정보를 조회하고, 현재시간에 가장 가까운 결과 시각으로 일일 현황과 T1, T2 터미널의 예측 요약, 시설 카드가 조회된다. | CastSmryServiceImpl.retrieveDailySmltBaseInfo<br>CastSmryServiceImpl.retrieveDailySmltHeader<br>CastSmryServiceImpl.retrieveDailySmltTmnlSmry<br>CastSmryServiceImpl.retrieveDailySmltTmnlRsltByTime<br>CastSmryServiceImpl.retrieveDailySmltFcltCard |
| 기준일자클릭<br>btnFltDt | onClick | 날짜를 선택할 수 있는 달력 레이어가 표시된다. | 클라이언트에서 구현 |
| 검색<br>btnSearch | onClick | 선택한 기준일자의 결과를 다시 조회한다. 기준일자가 같으면 터미널별 조회 시각을 유지한다. | CastSmryServiceImpl.retrieveDailySmltBaseInfo<br>CastSmryServiceImpl.retrieveDailySmltHeader<br>CastSmryServiceImpl.retrieveDailySmltTmnlSmry<br>CastSmryServiceImpl.retrieveDailySmltTmnlRsltByTime<br>CastSmryServiceImpl.retrieveDailySmltFcltCard |
| PRIME TIME 선택<br>btnPrimeTime | onClick | 선택한 항목(터미널 여객수, 운항편, 체크인카운터, 출국장)이 가장 많은 시각으로 T1, T2 터미널의 조회 시각을 각각 옮기고, 요약정보를 그 항목 기준으로 다시 조회한다. | CastSmryServiceImpl.retrieveDailySmltTmnlRsltByTime<br>CastSmryServiceImpl.retrieveDailySmltTmnlSmry<br>CastSmryServiceImpl.retrieveDailySmltFcltCard |
| PRIME TIME 초기화<br>btnPrimeReset | onClick | 요약정보 기준을 터미널 여객수로 되돌리고 현재시간에 가장 가까운 결과 시각으로 다시 조회한다. | CastSmryServiceImpl.retrieveDailySmltHeader<br>CastSmryServiceImpl.retrieveDailySmltTmnlSmry<br>CastSmryServiceImpl.retrieveDailySmltTmnlRsltByTime<br>CastSmryServiceImpl.retrieveDailySmltFcltCard |
| 시간대 선택<br>imgRsltChart | onClick | 시간대별 예측 차트에서 선택한 정각으로 해당 터미널의 조회 시각을 옮겨 다시 조회한다. | CastSmryServiceImpl.retrieveDailySmltTmnlSmry<br>CastSmryServiceImpl.retrieveDailySmltTmnlRsltByTime<br>CastSmryServiceImpl.retrieveDailySmltFcltCard |
| 조회시각 이동<br>btnTmStep | onClick | 해당 터미널의 조회 시각을 10분 전, 10분 뒤로 옮겨 다시 조회한다. | CastSmryServiceImpl.retrieveDailySmltTmnlSmry<br>CastSmryServiceImpl.retrieveDailySmltTmnlRsltByTime<br>CastSmryServiceImpl.retrieveDailySmltFcltCard |
| 요약/상세 전환<br>btnSmryDtl | onClick | 시설 카드와 예측 상세 표를 전환한다. | 클라이언트에서 구현 |
| 시설 선택<br>btnFcltUnit | onClick | 시설 카드에 표시할 아일랜드, 출국장을 바꾼다. | 클라이언트에서 구현 |
| 시설 상세이동<br>btnFcltMove | onClick | 해당 터미널, 조회 시각으로 일일 시뮬레이션 결과 체크인카운터 혼잡도 조회 또는 출국장 혼잡도 조회 화면으로 이동한다. | 클라이언트에서 구현 |
| 추천 선택<br>btnRcmd | onClick | 혼잡해소 시나리오 팝업이 표시되고 선택한 시설의 운영 수량별 해소 예상이 조회된다. | CastSmryServiceImpl.retrieveFcltQueueScenario |
| 실행경과<br>btnExcnRpt | onClick | 실행경과 팝업이 표시되고 시뮬레이션 실행에 반영된 출발편과 자원 정보가 조회된다. 금일 일자의 결과에서만 버튼이 보인다. | CastSmryServiceImpl.retrieveSmltExcnRpt |
| 터미널 이미지 선택<br>btnTmnlMap | onClick | 해당 터미널을 선택한 상태로 일일 시뮬레이션 결과 맵형태 조회 화면으로 이동한다. | 클라이언트에서 구현 |
| 요약보기<br>btnSmry | onClick | 일일 시뮬레이션 결과 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 맵형태보기<br>btnMap | onClick | 일일 시뮬레이션 결과 맵형태 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 체크인카운터<br>btnCic | onClick | 일일 시뮬레이션 결과 체크인카운터 혼잡도 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 출국장<br>btnDg | onClick | 일일 시뮬레이션 결과 출국장 혼잡도 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |

#### 혼잡해소 시나리오 팝업
| 이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스 |
|---|---|---|---|
| 목표 조정<br>btnTrgtStep | onClick | 목표 해소시간을 5분씩 늘리거나 줄여 운영 수량별 해소 예상을 다시 계산한다. | CastSmryServiceImpl.retrieveFcltQueueScenario |
| 수량 선택<br>imgQueueBar | onClick | 선택한 수량의 해소 예상과 시간대별 예측이 표시된다. | 클라이언트에서 구현 |
| 펼치기/접기<br>btnFold | onClick | 계산 근거를 펼치거나 접는다. | 클라이언트에서 구현 |

#### 실행경과 팝업
| 이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스 |
|---|---|---|---|
| 터미널 선택<br>tabTmnl | onClick | 선택한 터미널의 실행경과를 표시한다. | 클라이언트에서 구현 |
| 시각 선택<br>grdExcnHour | onClick | 선택한 시각의 배정 카운터, 운영 출국장, 보안검색대 수와 출발편 목록이 표시된다. | 클라이언트에서 구현 |
| 펼치기/접기<br>btnFold | onClick | 제외 출발편 표를 펼치거나 접는다. | 클라이언트에서 구현 |

## PM10302S 일일 시뮬레이션 결과 맵형태 조회

### 개요
- 화면설명: 일일 시뮬레이션 결과를 터미널 도면 위 아일랜드, 출국장의 혼잡도와 출국장 운영시간으로 조회하는 화면이다.

### 화면 설명
- 주기/빈도: 유지
- 설명: 기준일자와 터미널을 선택하여 시간대별 아일랜드, 출국장 혼잡도와 랜드사이드 요약정보를 조회하고, 아일랜드나 출국장을 선택하여 시설 혼잡 현황을 확인한다.
- 특이사항: 도면의 혼잡도와 상세 팝업은 시간 조회 바에서 선택한 시각(30분 단위)의 결과를 표시한다.

### 항목 설명

#### 조회조건
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 기준일자 | ymd | E | Y | Calendar | 현재날짜 |  |
| 터미널선택 | tmnlId | E | Y | Radio | T1 | T1:T1터미널, T2:T2터미널 |
| 시간 조회 바 | hhmm | E |  | Time Component | 00:00 | 30분 단위. 재생, 이전, 다음 버튼 |

#### 혼잡 알림
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 혼잡도 | cgnStatus | R |  | String |  | 여유, 보통, 혼잡, 매우혼잡, 산정 불가 |
| 알림 내용 | itemList | R |  | String |  | 부스 추가 운영이 필요한 시설. 없으면 혼잡도 안내 문구 |
| 랜드사이드 요약정보 | landsideSmry | R |  | Int |  | 전체 대기인원, 평균 대기시간, 시간당 유입인원, 시간당 처리인원 |

#### 시뮬레이션 결과 맵
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 출국장 운영시간 | operCardList | R |  | 차트 |  | 출국장별 운영 시작~종료 시각과 운영 시간 |
| 터미널 혼잡도 시각화 | - | E |  | 맵 이미지 |  | 도면 위 아일랜드, 출국장 번호를 혼잡도 색으로 표시. 선택하면 상세 팝업 표시 |

#### 아일랜드 상세 팝업
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 아일랜드 | island | R |  | String |  | 아일랜드명과 시설코드 |
| 시설 구성 | fcltList | R |  | String |  | 체크인카운터, 셀프체크인 등 시설과 처리율 |
| 혼잡도 | cgnStatus | R |  | String |  | 여유, 보통, 혼잡, 매우혼잡, 산정 불가 |
| 대기인원 | wtngPsgCnt | R |  | Int |  | 터미널 평균 대비 표시 |
| 대기시간 | wtngHr | R |  | String |  | 터미널 평균 대비 표시 |
| 처리인원 | prcsPsgCnt | R |  | Int |  | 터미널 평균 대비 표시 |
| 처리시간 | prcsHr | R |  | String |  | 터미널 평균 대비 표시 |

#### 출국장 상세 팝업
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 출국장 | label | R |  | String |  |  |
| 혼잡도 | cgnStatus | R |  | String |  | 여유, 보통, 혼잡, 매우혼잡, 산정 불가 |
| 대기인원 | wtngPsgCnt | R |  | Int |  | 터미널 평균 대비 표시 |
| 대기시간 | wtngHr | R |  | String |  | 터미널 평균 대비 표시 |
| 처리인원 | prcsPsgCnt | R |  | Int |  | 터미널 평균 대비 표시 |
| 처리시간 | prcsHr | R |  | String |  | 터미널 평균 대비 표시 |

### 이벤트/처리 로직

#### 맵형태 조회
| 이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스 |
|---|---|---|---|
| 화면로딩<br>btnLoad | onLoad | 화면이 로딩될 때 현재날짜의 일일 시뮬레이션 기준정보를 조회하고, 선택한 터미널(기본 T1)의 시간대별 맵형태 결과가 조회된다. | CastSmryServiceImpl.retrieveDailySmltBaseInfo<br>CastSmryServiceImpl.retrieveSmltMap |
| 기준일자클릭<br>btnFltDt | onClick | 날짜를 선택할 수 있는 달력 레이어가 표시된다. | 클라이언트에서 구현 |
| 터미널선택<br>rdoTerSe | onChange | 선택한 터미널의 결과가 조회된다. | CastSmryServiceImpl.retrieveSmltMap |
| 검색<br>btnSearch | onClick | 선택한 기준일자, 터미널의 결과를 다시 조회한다. 기준일자를 선택하지 않으면 안내 메시지를 보여준다. | CastSmryServiceImpl.retrieveDailySmltBaseInfo<br>CastSmryServiceImpl.retrieveSmltMap |
| 시간 조회 바<br>tmCtrl | onDrag | 조회 바의 위치(30분 단위)에 해당하는 시각의 결과가 보여진다. 이전, 다음 버튼으로 30분씩 옮기고 재생 버튼으로 시각을 자동으로 넘긴다. | 클라이언트에서 구현 |
| 아일랜드선택<br>imgIland | onClick | 도면에서 선택한 아일랜드의 상세 정보가 팝업창으로 표시된다. | 클라이언트에서 구현 |
| 출국장선택<br>imgDg | onClick | 도면에서 선택한 출국장의 시설 혼잡 현황이 팝업창으로 표시된다. | 클라이언트에서 구현 |
| 요약보기<br>btnSmry | onClick | 일일 시뮬레이션 결과 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 맵형태보기<br>btnMap | onClick | 일일 시뮬레이션 결과 맵형태 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 체크인카운터<br>btnCic | onClick | 일일 시뮬레이션 결과 체크인카운터 혼잡도 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 출국장<br>btnDg | onClick | 일일 시뮬레이션 결과 출국장 혼잡도 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |

#### 아일랜드 상세 팝업
| 이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스 |
|---|---|---|---|
| 상세보기<br>btnDetail | onClick | 해당 터미널, 시각으로 일일 시뮬레이션 결과 체크인카운터 혼잡도 조회 화면으로 이동한다. | 클라이언트에서 구현 |

#### 출국장 상세 팝업
| 이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스 |
|---|---|---|---|
| 상세보기<br>btnDetail | onClick | 해당 터미널, 시각으로 일일 시뮬레이션 결과 출국장 혼잡도 조회 화면으로 이동한다. | 클라이언트에서 구현 |

## PM10303S 일일 시뮬레이션 결과 체크인카운터 혼잡도 조회

### 개요
- 화면설명: 일일 시뮬레이션 결과를 체크인카운터 요약 지표와 시간대별 아일랜드 혼잡 현황으로 조회하는 화면이다.

### 화면 설명
- 주기/빈도: 유지
- 설명: 기준일자와 터미널을 선택하여 체크인카운터 운영 규모와 대기 지표, 시간대별 아일랜드 혼잡 현황을 차트 보기 또는 표 보기로 조회한다.
- 특이사항: 차트 보기(PM10305S)와 표 보기(PM10304S)는 같은 조회 결과를 쓰며, 시간 조회 바를 옮기면 혼잡 알림과 두 보기가 함께 바뀐다.

### 항목 설명

#### 조회조건
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 기준일자 | ymd | E | Y | Calendar | 현재날짜 |  |
| 터미널선택 | tmnlId | E | Y | Radio | T1 | T1:T1터미널, T2:T2터미널 |
| 시간 조회 바 | hhmm | E |  | Time Component | 00:00 | 30분 단위. 재생, 이전, 다음 버튼. 다른 화면에서 이동하면 그 시각 |

#### 체크인카운터 요약
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 전체 카운터 | totCnt | R |  | Int |  |  |
| 운영 아일랜드 | oprIslandCnt | R |  | Int |  |  |
| 피크 카운터 | peakCounterCnt | R |  | Int |  |  |
| 셀프체크인 | totKioskCnt | R |  | Int |  |  |
| 셀프백드롭 | totBagDropCnt | R |  | Int |  |  |
| 평균 대기 | avgWaitMin | R |  | Int |  | 분 |
| 최대 대기 | maxWaitMin | R |  | Int |  | 분. 발생 아일랜드와 시각 표시 |
| 최대 Queue | waitMaxCnt | R |  | Int |  | 발생 아일랜드와 시각 표시 |
| 총 처리인원 | prcsPsgCnt | R |  | Int |  |  |
| 혼잡 알림 | notice | R |  | String |  | 선택한 시각의 혼잡도와 부스 추가 운영이 필요한 아일랜드 |

#### 아일랜드 혼잡 현황
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 보기 전환 | view | E |  | Button | 차트 보기 | 차트 보기, 표 보기 |
| 아일랜드 혼잡 현황 | - | R |  | 차트 |  | 차트 보기(PM10305S) 또는 표 보기(PM10304S)로 표시 |

### 이벤트/처리 로직

| 이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스 |
|---|---|---|---|
| 화면로딩<br>btnLoad | onLoad | 화면이 로딩될 때 현재날짜의 일일 시뮬레이션 기준정보를 조회하고, 선택한 터미널(기본 T1)의 체크인카운터 혼잡도 결과가 차트 보기로 조회된다. | CastSmryServiceImpl.retrieveDailySmltBaseInfo<br>CastSmryServiceImpl.retrieveChknCounter |
| 기준일자클릭<br>btnFltDt | onClick | 날짜를 선택할 수 있는 달력 레이어가 표시된다. | 클라이언트에서 구현 |
| 터미널선택<br>rdoTerSe | onChange | 선택한 터미널의 결과가 조회된다. | CastSmryServiceImpl.retrieveChknCounter |
| 검색<br>btnSearch | onClick | 선택한 기준일자, 터미널의 결과를 다시 조회한다. 기준일자를 선택하지 않으면 안내 메시지를 보여준다. | CastSmryServiceImpl.retrieveDailySmltBaseInfo<br>CastSmryServiceImpl.retrieveChknCounter |
| 시간 조회 바<br>tmCtrl | onDrag | 조회 바의 위치(30분 단위)에 해당하는 시각의 결과가 보여진다. 이전, 다음 버튼으로 30분씩 옮기고 재생 버튼으로 시각을 자동으로 넘긴다. | 클라이언트에서 구현 |
| 차트보기<br>btnChartView | onClick | 아일랜드 운영 대비 대기인원 차트와 아일랜드 상태를 표시한다. | 클라이언트에서 구현 |
| 표보기<br>btnTableView | onClick | 시간 조회 바 시각의 아일랜드별 Queue/혼잡 현황 표를 표시한다. | 클라이언트에서 구현 |
| 요약보기<br>btnSmry | onClick | 일일 시뮬레이션 결과 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 맵형태보기<br>btnMap | onClick | 일일 시뮬레이션 결과 맵형태 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 체크인카운터<br>btnCic | onClick | 일일 시뮬레이션 결과 체크인카운터 혼잡도 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 출국장<br>btnDg | onClick | 일일 시뮬레이션 결과 출국장 혼잡도 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |

## PM10304S 일일 시뮬레이션 결과 체크인카운터 혼잡도 상세 조회

### 개요
- 화면설명: 일일 시뮬레이션 결과를 선택한 시각의 아일랜드별 Queue, 혼잡 현황 표로 조회하는 화면이다.

### 화면 설명
- 주기/빈도: 유지
- 설명: 기준일자와 터미널을 선택하고 표 보기로 전환하여 시간 조회 바 시각의 아일랜드별 운영 부스, Queue, 대기, 처리 현황을 조회한다.
- 특이사항: 체크인카운터 혼잡도 조회 화면(PM10303S)의 표 보기이며, 시간 조회 바를 옮기면 표가 함께 바뀐다.

### 항목 설명

#### 조회조건
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 기준일자 | ymd | E | Y | Calendar | 현재날짜 |  |
| 터미널선택 | tmnlId | E | Y | Radio | T1 | T1:T1터미널, T2:T2터미널 |
| 시간 조회 바 | hhmm | E |  | Time Component | 00:00 | 30분 단위. 재생, 이전, 다음 버튼. 다른 화면에서 이동하면 그 시각 |

#### 아일랜드별 Queue/혼잡 현황
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 보기 전환 | view | E |  | Button | 차트 보기 | 차트 보기, 표 보기 |
| 아일랜드 | fcltNm | R |  | String |  |  |
| 상태 | cgnStatus | R |  | String |  | 여유, 보통, 혼잡, 매우혼잡, 산정 불가, 미운영 |
| 운영 부스 | oprBoothCnt | R |  | Int |  |  |
| 현재 Queue | wtngPsgCnt | R |  | Int |  |  |
| 평균 Queue | avgQueuePsgCnt | R |  | Int |  |  |
| 최대 Queue | maxQueuePsgCnt | R |  | Int |  |  |
| 평균대기 | wtngHr | R |  | Int |  | 분 |
| 30분 처리인원 | prcsPsgCnt | R |  | Int |  |  |
| 사용률 | prcsRate | R |  | Number |  | % |
| NORMAL 도달 | cgnClearMin | R |  | String |  | 혼잡등급 NORMAL까지 해소 예상 분 |
| 총 소요 부스 | reqCnt | R |  | String |  |  |
| 항공사 | alnCdList | R |  | String |  |  |

### 이벤트/처리 로직

| 이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스 |
|---|---|---|---|
| 화면로딩<br>btnLoad | onLoad | 화면이 로딩될 때 현재날짜의 일일 시뮬레이션 기준정보를 조회하고, 선택한 터미널(기본 T1)의 체크인카운터 혼잡도 결과가 차트 보기로 조회된다. | CastSmryServiceImpl.retrieveDailySmltBaseInfo<br>CastSmryServiceImpl.retrieveChknCounter |
| 기준일자클릭<br>btnFltDt | onClick | 날짜를 선택할 수 있는 달력 레이어가 표시된다. | 클라이언트에서 구현 |
| 터미널선택<br>rdoTerSe | onChange | 선택한 터미널의 결과가 조회된다. | CastSmryServiceImpl.retrieveChknCounter |
| 검색<br>btnSearch | onClick | 선택한 기준일자, 터미널의 결과를 다시 조회한다. 기준일자를 선택하지 않으면 안내 메시지를 보여준다. | CastSmryServiceImpl.retrieveDailySmltBaseInfo<br>CastSmryServiceImpl.retrieveChknCounter |
| 시간 조회 바<br>tmCtrl | onDrag | 조회 바의 위치(30분 단위)에 해당하는 시각의 결과가 보여진다. 이전, 다음 버튼으로 30분씩 옮기고 재생 버튼으로 시각을 자동으로 넘긴다. | 클라이언트에서 구현 |
| 차트보기<br>btnChartView | onClick | 아일랜드 운영 대비 대기인원 차트와 아일랜드 상태를 표시한다. | 클라이언트에서 구현 |
| 표보기<br>btnTableView | onClick | 시간 조회 바 시각의 아일랜드별 Queue/혼잡 현황 표를 표시한다. | 클라이언트에서 구현 |
| 요약보기<br>btnSmry | onClick | 일일 시뮬레이션 결과 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 맵형태보기<br>btnMap | onClick | 일일 시뮬레이션 결과 맵형태 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 체크인카운터<br>btnCic | onClick | 일일 시뮬레이션 결과 체크인카운터 혼잡도 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 출국장<br>btnDg | onClick | 일일 시뮬레이션 결과 출국장 혼잡도 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |

## PM10305S 일일 시뮬레이션 결과 체크인카운터 혼잡도 차트 조회

### 개요
- 화면설명: 일일 시뮬레이션 결과를 30분 단위 아일랜드별 운영 부스와 대기인원 차트로 조회하는 화면이다.

### 화면 설명
- 주기/빈도: 유지
- 설명: 기준일자와 터미널을 선택하여 하루 동안의 아일랜드 운영 부스와 Queue 대기인원 추이, 선택한 시각의 아일랜드 상태를 조회한다.
- 특이사항: 체크인카운터 혼잡도 조회 화면(PM10303S)의 기본 보기이며, 시간 조회 바를 옮기면 차트의 표시 시각과 아일랜드 상태가 함께 바뀐다.

### 항목 설명

#### 조회조건
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 기준일자 | ymd | E | Y | Calendar | 현재날짜 |  |
| 터미널선택 | tmnlId | E | Y | Radio | T1 | T1:T1터미널, T2:T2터미널 |
| 시간 조회 바 | hhmm | E |  | Time Component | 00:00 | 30분 단위. 재생, 이전, 다음 버튼. 다른 화면에서 이동하면 그 시각 |

#### 아일랜드 운영 대비 대기인원
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 보기 전환 | view | E |  | Button | 차트 보기 | 차트 보기, 표 보기 |
| 아일랜드 운영 대비 대기인원 | - | R |  | 차트 |  | 30분 단위 아일랜드별 운영 부스(막대)와 Cast Queue, Xovis Queue 대기인원(선). 시간 조회 바 시각 표시 |
| 아일랜드 상태 | - | R |  | 그래프 표 |  | 시간 조회 바 시각의 아일랜드별 Queue, 운영 부스, 대기시간을 혼잡도 색으로 표시 |

### 이벤트/처리 로직

| 이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스 |
|---|---|---|---|
| 화면로딩<br>btnLoad | onLoad | 화면이 로딩될 때 현재날짜의 일일 시뮬레이션 기준정보를 조회하고, 선택한 터미널(기본 T1)의 체크인카운터 혼잡도 결과가 차트 보기로 조회된다. | CastSmryServiceImpl.retrieveDailySmltBaseInfo<br>CastSmryServiceImpl.retrieveChknCounter |
| 기준일자클릭<br>btnFltDt | onClick | 날짜를 선택할 수 있는 달력 레이어가 표시된다. | 클라이언트에서 구현 |
| 터미널선택<br>rdoTerSe | onChange | 선택한 터미널의 결과가 조회된다. | CastSmryServiceImpl.retrieveChknCounter |
| 검색<br>btnSearch | onClick | 선택한 기준일자, 터미널의 결과를 다시 조회한다. 기준일자를 선택하지 않으면 안내 메시지를 보여준다. | CastSmryServiceImpl.retrieveDailySmltBaseInfo<br>CastSmryServiceImpl.retrieveChknCounter |
| 시간 조회 바<br>tmCtrl | onDrag | 조회 바의 위치(30분 단위)에 해당하는 시각의 결과가 보여진다. 이전, 다음 버튼으로 30분씩 옮기고 재생 버튼으로 시각을 자동으로 넘긴다. | 클라이언트에서 구현 |
| 차트보기<br>btnChartView | onClick | 아일랜드 운영 대비 대기인원 차트와 아일랜드 상태를 표시한다. | 클라이언트에서 구현 |
| 표보기<br>btnTableView | onClick | 시간 조회 바 시각의 아일랜드별 Queue/혼잡 현황 표를 표시한다. | 클라이언트에서 구현 |
| 요약보기<br>btnSmry | onClick | 일일 시뮬레이션 결과 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 맵형태보기<br>btnMap | onClick | 일일 시뮬레이션 결과 맵형태 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 체크인카운터<br>btnCic | onClick | 일일 시뮬레이션 결과 체크인카운터 혼잡도 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 출국장<br>btnDg | onClick | 일일 시뮬레이션 결과 출국장 혼잡도 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |

## PM10309S 일일 시뮬레이션 결과 출국장 혼잡도 조회

### 개요
- 화면설명: 일일 시뮬레이션 결과를 터미널 도면 위 출국장별 혼잡 현황 카드로 조회하는 화면이다.

### 화면 설명
- 주기/빈도: 유지
- 설명: 기준일자와 터미널을 선택하여 시간대별 출국장 혼잡도와 대기, 처리 현황을 맵 보기, 표 보기, 차트 보기로 조회한다.
- 특이사항: 맵 보기(기본), 표 보기(PM10310S), 차트 보기(PM10311S)는 같은 조회 결과를 쓰며, 시간 조회 바를 옮기면 혼잡 알림과 각 보기가 함께 바뀐다.

### 항목 설명

#### 조회조건
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 기준일자 | ymd | E | Y | Calendar | 현재날짜 |  |
| 터미널선택 | tmnlId | E | Y | Radio | T1 | T1:T1터미널, T2:T2터미널 |
| 시간 조회 바 | hhmm | E |  | Time Component | 00:00 | 30분 단위. 재생, 이전, 다음 버튼. 다른 화면에서 이동하면 그 시각 |

#### 혼잡 알림
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 혼잡도 | cgnStatus | R |  | String |  | 여유, 보통, 혼잡, 매우혼잡, 산정 불가 |
| 알림 내용 | itemList | R |  | String |  | 부스 추가 운영이 필요한 출국장. 없으면 혼잡도 안내 문구 |

#### 맵 보기
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 보기 전환 | view | E |  | Button | 맵 보기 | 맵 보기, 표 보기, 차트 보기 |
| 출국장 혼잡도 시각화 | - | R |  | 맵 이미지 |  | 도면 위 출국장 번호와 아일랜드를 혼잡도 색으로 표시 |
| 출국장 | dptgtNm | R |  | String |  |  |
| 혼잡도 | cgnStatus | R |  | String |  | 여유, 보통, 혼잡, 매우혼잡, 산정 불가 |
| 대기인원 | wtngPsgCnt | R |  | Int |  | 전체 대비 비율 표시 |
| 대기시간 | wtngHr | R |  | String |  | 평균 대비 표시 |
| 처리인원 | prcsPsgCnt | R |  | Int |  | 평균 대비 표시 |
| 처리시간 | prcsHr | R |  | String |  | 평균 대비 표시 |

### 이벤트/처리 로직

| 이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스 |
|---|---|---|---|
| 화면로딩<br>btnLoad | onLoad | 화면이 로딩될 때 현재날짜의 일일 시뮬레이션 기준정보를 조회하고, 선택한 터미널(기본 T1)의 출국장 혼잡도 결과가 맵 보기로 조회된다. | CastSmryServiceImpl.retrieveDailySmltBaseInfo<br>CastSmryServiceImpl.retrieveDepHall |
| 기준일자클릭<br>btnFltDt | onClick | 날짜를 선택할 수 있는 달력 레이어가 표시된다. | 클라이언트에서 구현 |
| 터미널선택<br>rdoTerSe | onChange | 선택한 터미널의 결과가 조회된다. | CastSmryServiceImpl.retrieveDepHall |
| 검색<br>btnSearch | onClick | 선택한 기준일자, 터미널의 결과를 다시 조회한다. 기준일자를 선택하지 않으면 안내 메시지를 보여준다. | CastSmryServiceImpl.retrieveDailySmltBaseInfo<br>CastSmryServiceImpl.retrieveDepHall |
| 시간 조회 바<br>tmCtrl | onDrag | 조회 바의 위치(30분 단위)에 해당하는 시각의 결과가 보여진다. 이전, 다음 버튼으로 30분씩 옮기고 재생 버튼으로 시각을 자동으로 넘긴다. | 클라이언트에서 구현 |
| 맵보기<br>btnMapView | onClick | 터미널 도면 위에 출국장 혼잡도와 출국장 카드를 표시한다. | 클라이언트에서 구현 |
| 표보기<br>btnTableView | onClick | 시간 조회 바 시각의 출국장별 혼잡 현황 표를 표시한다. | 클라이언트에서 구현 |
| 차트보기<br>btnChartView | onClick | 출국장별 대기인원 추이 차트를 표시한다. | 클라이언트에서 구현 |
| 요약보기<br>btnSmry | onClick | 일일 시뮬레이션 결과 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 맵형태보기<br>btnMap | onClick | 일일 시뮬레이션 결과 맵형태 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 체크인카운터<br>btnCic | onClick | 일일 시뮬레이션 결과 체크인카운터 혼잡도 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 출국장<br>btnDg | onClick | 일일 시뮬레이션 결과 출국장 혼잡도 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |

## PM10310S 일일 시뮬레이션 결과 출국장 혼잡도 상세 조회

### 개요
- 화면설명: 일일 시뮬레이션 결과를 선택한 시각의 출국장별 혼잡 현황 표로 조회하는 화면이다.

### 화면 설명
- 주기/빈도: 유지
- 설명: 기준일자와 터미널을 선택하고 표 보기로 전환하여 시간 조회 바 시각의 출국장별 대기, 처리 현황과 운영 부스, 운영 시간을 조회한다.
- 특이사항: 출국장 혼잡도 조회 화면(PM10309S)의 표 보기이며, 시간 조회 바를 옮기면 표가 함께 바뀐다.

### 항목 설명

#### 조회조건
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 기준일자 | ymd | E | Y | Calendar | 현재날짜 |  |
| 터미널선택 | tmnlId | E | Y | Radio | T1 | T1:T1터미널, T2:T2터미널 |
| 시간 조회 바 | hhmm | E |  | Time Component | 00:00 | 30분 단위. 재생, 이전, 다음 버튼. 다른 화면에서 이동하면 그 시각 |

#### 출국장별 혼잡 현황
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 보기 전환 | view | E |  | Button | 맵 보기 | 맵 보기, 표 보기, 차트 보기 |
| 출국장 | dptgtNm | R |  | String |  |  |
| 상태 | cgnStatus | R |  | String |  | 여유, 보통, 혼잡, 매우혼잡, 산정 불가 |
| 대기인원 | wtngPsgCnt | R |  | Int |  |  |
| 대기시간 | wtngHr | R |  | String |  |  |
| 처리인원 | prcsPsgCnt | R |  | Int |  |  |
| 처리시간 | prcsHr | R |  | String |  |  |
| 운영 부스 | boothCnt | R |  | Int |  |  |
| 운영 시간 | oprBgnTime | R |  | String |  | 운영 시작~종료 시각 |

### 이벤트/처리 로직

| 이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스 |
|---|---|---|---|
| 화면로딩<br>btnLoad | onLoad | 화면이 로딩될 때 현재날짜의 일일 시뮬레이션 기준정보를 조회하고, 선택한 터미널(기본 T1)의 출국장 혼잡도 결과가 맵 보기로 조회된다. | CastSmryServiceImpl.retrieveDailySmltBaseInfo<br>CastSmryServiceImpl.retrieveDepHall |
| 기준일자클릭<br>btnFltDt | onClick | 날짜를 선택할 수 있는 달력 레이어가 표시된다. | 클라이언트에서 구현 |
| 터미널선택<br>rdoTerSe | onChange | 선택한 터미널의 결과가 조회된다. | CastSmryServiceImpl.retrieveDepHall |
| 검색<br>btnSearch | onClick | 선택한 기준일자, 터미널의 결과를 다시 조회한다. 기준일자를 선택하지 않으면 안내 메시지를 보여준다. | CastSmryServiceImpl.retrieveDailySmltBaseInfo<br>CastSmryServiceImpl.retrieveDepHall |
| 시간 조회 바<br>tmCtrl | onDrag | 조회 바의 위치(30분 단위)에 해당하는 시각의 결과가 보여진다. 이전, 다음 버튼으로 30분씩 옮기고 재생 버튼으로 시각을 자동으로 넘긴다. | 클라이언트에서 구현 |
| 맵보기<br>btnMapView | onClick | 터미널 도면 위에 출국장 혼잡도와 출국장 카드를 표시한다. | 클라이언트에서 구현 |
| 표보기<br>btnTableView | onClick | 시간 조회 바 시각의 출국장별 혼잡 현황 표를 표시한다. | 클라이언트에서 구현 |
| 차트보기<br>btnChartView | onClick | 출국장별 대기인원 추이 차트를 표시한다. | 클라이언트에서 구현 |
| 요약보기<br>btnSmry | onClick | 일일 시뮬레이션 결과 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 맵형태보기<br>btnMap | onClick | 일일 시뮬레이션 결과 맵형태 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 체크인카운터<br>btnCic | onClick | 일일 시뮬레이션 결과 체크인카운터 혼잡도 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 출국장<br>btnDg | onClick | 일일 시뮬레이션 결과 출국장 혼잡도 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |

## PM10311S 일일 시뮬레이션 결과 출국장 혼잡도 차트 조회

### 개요
- 화면설명: 일일 시뮬레이션 결과를 출국장별 대기인원 추이 차트로 조회하는 화면이다.

### 화면 설명
- 주기/빈도: 유지
- 설명: 기준일자와 터미널을 선택하고 차트 보기로 전환하여 하루 동안의 출국장별 대기인원 추이를 조회한다.
- 특이사항: 출국장 혼잡도 조회 화면(PM10309S)의 차트 보기이며, 시간 조회 바를 옮기면 차트의 표시 시각이 함께 바뀐다.

### 항목 설명

#### 조회조건
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 기준일자 | ymd | E | Y | Calendar | 현재날짜 |  |
| 터미널선택 | tmnlId | E | Y | Radio | T1 | T1:T1터미널, T2:T2터미널 |
| 시간 조회 바 | hhmm | E |  | Time Component | 00:00 | 30분 단위. 재생, 이전, 다음 버튼. 다른 화면에서 이동하면 그 시각 |

#### 출국장별 대기인원 추이
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 보기 전환 | view | E |  | Button | 맵 보기 | 맵 보기, 표 보기, 차트 보기 |
| 출국장별 대기인원 추이 | - | R |  | 차트 |  | 30분 단위 출국장별 대기인원(선). 시간 조회 바 시각 표시 |

### 이벤트/처리 로직

| 이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스 |
|---|---|---|---|
| 화면로딩<br>btnLoad | onLoad | 화면이 로딩될 때 현재날짜의 일일 시뮬레이션 기준정보를 조회하고, 선택한 터미널(기본 T1)의 출국장 혼잡도 결과가 맵 보기로 조회된다. | CastSmryServiceImpl.retrieveDailySmltBaseInfo<br>CastSmryServiceImpl.retrieveDepHall |
| 기준일자클릭<br>btnFltDt | onClick | 날짜를 선택할 수 있는 달력 레이어가 표시된다. | 클라이언트에서 구현 |
| 터미널선택<br>rdoTerSe | onChange | 선택한 터미널의 결과가 조회된다. | CastSmryServiceImpl.retrieveDepHall |
| 검색<br>btnSearch | onClick | 선택한 기준일자, 터미널의 결과를 다시 조회한다. 기준일자를 선택하지 않으면 안내 메시지를 보여준다. | CastSmryServiceImpl.retrieveDailySmltBaseInfo<br>CastSmryServiceImpl.retrieveDepHall |
| 시간 조회 바<br>tmCtrl | onDrag | 조회 바의 위치(30분 단위)에 해당하는 시각의 결과가 보여진다. 이전, 다음 버튼으로 30분씩 옮기고 재생 버튼으로 시각을 자동으로 넘긴다. | 클라이언트에서 구현 |
| 맵보기<br>btnMapView | onClick | 터미널 도면 위에 출국장 혼잡도와 출국장 카드를 표시한다. | 클라이언트에서 구현 |
| 표보기<br>btnTableView | onClick | 시간 조회 바 시각의 출국장별 혼잡 현황 표를 표시한다. | 클라이언트에서 구현 |
| 차트보기<br>btnChartView | onClick | 출국장별 대기인원 추이 차트를 표시한다. | 클라이언트에서 구현 |
| 요약보기<br>btnSmry | onClick | 일일 시뮬레이션 결과 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 맵형태보기<br>btnMap | onClick | 일일 시뮬레이션 결과 맵형태 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 체크인카운터<br>btnCic | onClick | 일일 시뮬레이션 결과 체크인카운터 혼잡도 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |
| 출국장<br>btnDg | onClick | 일일 시뮬레이션 결과 출국장 혼잡도 조회 화면으로 이동한다. 기준일자는 유지된다. | 클라이언트에서 구현 |

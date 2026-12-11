# UI/UX 설계서(PM) 현행화 계획

`UIUX설계서.docx`의 PM 예측관리 화면 중 React로 다시 만든 화면의 본문(개요, 화면 설명, 항목 설명, 이벤트/처리 로직)을 현행 소스(`react/`)에 맞게 갱신한다. 세션 하나에서 한 단계씩 진행한다.

## 작업 원칙 (필수 — 모든 단계에 적용)

1. **새 서식을 만들지 않는다. 기존 산출물에 있는 템플릿만 재사용한다.**
   - 표, 행, 문단, 셀 구조는 원본 docx에 이미 있는 것을 복제해서 텍스트만 바꾼다.
   - 원본에 없는 표 형태, 열, 문단 스타일, 글꼴, 색, 굵기, 소제목 단계, 표기 형식을 새로 추가하지 않는다.
   - 표현할 방법이 기존 템플릿에 없으면 기존 형식 안에서 줄글로 처리하거나 생략한다.
2. **화면을 이해하는 데 필요한 수준까지만 적는다. 소스 내용을 전부 옮기지 않는다.**
   - 항목은 사용자가 화면에서 보고 조작하는 주요 항목만 적는다. 차트, 맵, 카드 묶음 같은 시각화는 한 행으로 묶는다(선례: PM10301S `레포트화면 | - | R | | 차트 | | 레포트 표시화면, 그래프 차트`).
   - 이벤트는 사용자 조작 단위로 적는다. 툴팁, hover, 스크롤, 애니메이션, 내부 상태 갱신, 오류 토스트 세부는 적지 않는다.
   - 계산식, 혼잡등급 임계값, 분기 세부 조건은 적지 않는다. 필요하면 "~ 기준으로 혼잡도를 표시한다" 수준으로 줄인다.
3. **화면 이미지와 표의 틀은 고정하고 텍스트 내용만 갱신한다.**
   - 화면 이미지는 건드리지 않는다. 이미지는 이미 현행 React 화면 캡처(2026-11-23)다. 이미지와 현행 화면이 어긋나 보이면 초안의 `[확인필요]`에 적고 사용자에게 알리기만 한다.
   - 표는 헤더 행, 열 구성, 열 너비, 병합, 셀 서식을 그대로 두고 셀 텍스트만 바꾼다. 항목 수가 달라 행을 늘리거나 줄일 때도 같은 표의 기존 데이터 행을 복제하거나 지우기만 한다.
4. **서식은 현재 문서에 있는 것만 쓴다.** 스타일, 번호 매기기, 들여쓰기, 글꼴, 표 서식은 원본 docx에 이미 있는 값 중에서 고른다. 원본에 없는 스타일, 값을 새로 정의하지 않는다(§4.6의 들여쓰기 조정도 이미 있는 값 `0`으로 맞추는 것이다).
5. **"·"(가운뎃점) 문자를 쓰지 않는다.** 초안과 docx에 들어가는 모든 텍스트에 적용한다. 나열은 쉼표(`, `)로, 짝이나 범위는 `/`나 `~`로 쓴다(예: `운영센터, 운영기획`, `조회/저장`). 원본 docx에도 "·"는 한 번도 쓰이지 않았다(2026-12-11 확인).
6. **문단 왼쪽 공백이 지나치게 큰 영역 제목은 문서 전체에서 일괄 조정한다.** 원인과 방법은 §4.6, 실행 시점은 §6.1 사전 작업이다.

## 진행 상태

| 단계 | 대상 화면 | 상태 | 초안 |
|---|---|---|---|
| 1단계 | PM10107S, PM10109S, PM10110S | 반영 완료 | `docs/plans/uiux-spec/stage1-draft.md` |
| 2단계 | PM10301S~PM10305S, PM10309S~PM10311S (8개) | 반영 완료 | `docs/plans/uiux-spec/stage2-draft.md` |
| 3단계 | PM10401S~PM10404S | 반영 완료 | `docs/plans/uiux-spec/stage3-draft.md` |
| 4단계 | PM10501S~PM10505S, PM10509S~PM10511S (8개) | 반영 완료 | `docs/plans/uiux-spec/stage4-draft.md` |

상태 값: 대기 → 초안 작성 → 초안 확인 → 반영 완료

---

## 0. 세션 시작 방법

사용자가 "plan md 파일 참고해서 N단계 진행해줘"라고 요청하면 아래 순서로 진행한다.

1. 이 문서의 "작업 원칙", §1~§5(공통), §6.N(해당 단계), §7(진행 기록)만 읽는다. 다른 단계 절은 읽지 않는다.
2. §5.1로 덤프를 만들고 대상 화면의 현재 본문과 이미지를 확인한다.
3. §6.N의 "읽을 소스"를 읽고 화면 항목, 이벤트, 호출 API를 추적한다.
4. §5.2 형식으로 초안 md를 작성하고, 사용자에게 초안 확인을 요청한 뒤 **멈춘다.**
5. 사용자가 확인(수정 요청 포함)하면 초안을 고친 다음 §5.3 절차로 결과 docx에 반영한다.
6. §5.4로 검증한 뒤 위 "진행 상태" 표와 §7 진행 기록을 갱신한다.

초안 확인과 반영은 같은 세션에서 끝낸다. 세션이 끊겼으면 "진행 상태"와 §7을 보고 이어서 진행한다.

## 1. 목표와 범위

- 대상 화면 섹션(스타일 1 제목 `PM1xxxxS 화면명`부터 다음 스타일 1 제목 전까지)에서 아래를 다시 쓴다.
  - 개요 표의 **화면설명** 셀
  - 화면 설명 표의 **3)설명**, **4)특이사항** 셀(필요하면 2)주기/빈도)
  - **항목 설명** 이하 영역 전체(스타일 3, 4 영역 제목, `*속성` 문단, 항목 표)
  - **이벤트/처리 로직** 이하 이벤트 표 전체(이벤트 표가 여러 개면 스타일 3 영역 제목 포함)
- 예외: 영역 제목(스타일 3) 들여쓰기 일괄 조정(§4.6)은 대상 섹션에 한정하지 않고 문서 전체에 적용한다.
- 바꾸지 않는 것: 화면 Layout 표의 이미지 행, 개요 표의 Lev.1, Lev.2, 화면ID, 화면/보고서명, 관련 유스케이스ID, 화면 설명 표의 1)사용자, 스타일 1, 2 제목(목차 책갈피 `_Toc*`가 달려 있다), 섹션 끝 쪽나눔 문단, 1장 화면 목록 표, 목차, 대상 외 섹션.
- 참고 소스: `react/` (화면, 항목, 이벤트), `java/cast/controller`, `java/cast/service` (이벤트의 관련 클래스 이름 확인용).

## 2. 확정된 결정 사항

| 항목 | 결정 |
|---|---|
| 산출 방식 | 단계마다 md 초안 → 사용자 확인 → docx XML 직접 반영(서식 유지) |
| 결과 파일 | 원본 `UIUX설계서.docx`는 수정하지 않고 `UIUX설계서_현행화.docx`에 단계별로 누적 반영. 원본, 결과 docx는 사용자가 커밋을 요청할 때 올린다 |
| 화면 이미지 | 유지. 교체하지 않는다(작업 원칙 3) |
| 서식 | 원본 docx에 있는 서식만 쓴다(작업 원칙 4) |
| 가운뎃점 | "·" 사용 금지. 쉼표나 `/`로 쓴다(작업 원칙 5) |
| 영역 제목 들여쓰기 | 문서 전체 스타일 3 문단의 왼쪽 들여쓰기를 스타일 2, 4와 같은 `0`으로 일괄 조정한다(§4.6). 1단계 사전 작업에서 한 번만 한다 |
| 이벤트명 표기 | 기존 형식 `한글 이벤트명` + 줄바꿈 + `영문 ID`를 따른다. React에는 컴포넌트 ID가 없으므로 기존 접두어 관례로 이름을 새로 짓는다(§4.5) |
| 1)사용자 행 | 기존 문구 유지. 고치지 않는다 |
| 개요 화면설명 | 개요 표만 고친다. 1장 화면 목록 표의 화면 설명은 그대로 둔다(템플릿 PM10101S 선례) |
| 관련 화면/클래스 | API를 호출하면 그 API를 처리하는 Java 서비스 구현체 메서드(`CastFcltServiceImpl.retrieveFcltMapList`), 화면 안에서 끝나면 `클라이언트에서 구현` |
| 영문명 | React가 서버로 보내거나 받는 DTO 필드명(`react/src/types/api.types.ts`)을 우선한다. DTO에 없는 화면 상태는 React 상태, props 이름, 시각화 묶음 행은 `-` |
| 현행 화면에 없는 영역 | 해당 영역의 항목 표, 이벤트 표를 지운다(예: PM10109S 기초파라미터 세트 목록, 수정. 클래스컴포넌트설계서에서 고정 파라미터 관리 섹션을 지운 것과 같은 판단) |
| 공유 화면 | 같은 React 화면을 여러 화면ID가 나눠 쓰면(체크인카운터 보기 전환, 일일, 사용자 결과) 섹션마다 그 화면ID에 해당하는 영역과 공통 영역(조회조건, 헤더)을 다시 적어 섹션 단독으로 읽히게 한다 |

## 3. 파일, 경로

| 구분 | 경로 |
|---|---|
| 원본(수정 금지) | `UIUX설계서.docx` |
| 결과 | `UIUX설계서_현행화.docx` (1단계 시작 시 없으면 원본을 복사해 만든다) |
| 초안 | `docs/plans/uiux-spec/stageN-draft.md` |
| 덤프 도구 | `docs/plans/class-spec/tools/dump_docx.py` (클래스컴포넌트설계서용이지만 문서 구조와 무관하게 동작한다. 그대로 쓴다) |
| 반영 헬퍼 | `docs/plans/uiux-spec/tools/uiux_spec.py` (1단계에서 작성, 2~4단계에서 재사용) |
| 작업 폴더 | 세션 scratchpad (덤프, 추출한 이미지 등 임시 파일) |

Python은 `python -I -X utf8`로 실행한다. `lxml`이 설치되어 있다. LibreOffice, pandoc은 없다. `word/document.xml`이 약 10MB라 덤프에서 필요한 범위만 읽는다.

## 4. 서식, 작성 규칙 (템플릿 PM10101S, PM10102S에서 정리)

템플릿 섹션: PM10101S 운항 데이터 관리, PM10102S 체크인카운터배정정보 데이터 관리. 하위 영역(스타일 4) 선례는 PM10301S, 이벤트 표가 여러 개인 선례는 PM10109S다. 헷갈리면 덤프에서 이 섹션을 다시 본다.

### 4.1 섹션 구조 (body 직속 요소 순서)

```
P[1]  PM10101S 운항 데이터 관리         ← _Toc 책갈피. 유지
P[2]  화면 Layout                       ← 유지
TBL   개요 표(6행, 마지막 행 = 화면 이미지)
P[]   (빈 문단)
P[2]  화면 설명
TBL   화면 설명 표(6행)
P[]   (빈 문단)
P[2]  항목 설명
  P[3]  조회조건                         ← 영역 제목. 책갈피 없음
  P[]   *속성 R:ReadOnly, E:Editable, H:Hidden
  TBL   항목 표
  P[]   (빈 문단)
  P[3]  리스트영역
  P[]   *속성 …
  TBL   항목 표
  P[]   (빈 문단)
P[2]  이벤트/처리 로직
  (P[3] 영역 제목)                       ← 이벤트 표가 2개 이상일 때만
  TBL   이벤트 표
  P[]   (빈 문단)
P[]   (쪽나눔 w:br 문단)                 ← 섹션 끝. 유지
```

- 하위 영역이 있으면 `P[3] 영역 → P[4] 하위 영역 → *속성 → 항목 표 → 빈 문단`을 하위 영역마다 반복한다. 하위 영역만 있는 스타일 3 영역은 `*속성`, 표 없이 바로 스타일 4가 온다(PM10301S `시뮬레이션 요약(T1,T2)`).
- 영역 제목은 조회조건 → 화면 상단 요약 → 본문 영역 → 팝업 순으로 화면 배치를 따른다. 팝업은 `<팝업명> 팝업` 영역으로 둔다.

### 4.2 개요 표, 화면 설명 표

- 화면설명: 1~2문장, "~ 화면이다." 또는 "~ 조회한다/관리한다."로 끝낸다(PM10101S `운항 스케쥴 정보(GD)를 조회하는 화면이다.`).
- 3)설명: 사용자가 이 화면에서 하는 일을 한 문장으로 적는다(PM10101S `기준일자를 설정하여 운항 데이터를 조회하고 조회결과를 엑셀로 저장한다.`).
- 4)특이사항: 한 문장 또는 `N/A`.

### 4.3 항목 표 (7열)

헤더 2행(`항목명 | 영문명 | 속성* | Validation(필수여부, 항목포맷, Default) | 비고`)은 그대로 두고 데이터 행만 바꾼다.

| 열 | 규칙 |
|---|---|
| 항목명 | 화면에 보이는 라벨 그대로 |
| 영문명 | §2 결정 |
| 속성 | `R`(표시만) / `E`(입력, 선택 가능) / `H`(숨김) |
| 필수여부 | 필수 조회조건, 입력값만 `Y`, 나머지는 빈칸 |
| 항목포맷 | 기존 문서 어휘를 쓴다: `Calendar`, `Combo`, `Radio`, `String`, `Number`, `Int`, `Button`, `Checkbox`, `Time Component`, `차트`, `맵 이미지`, `그래프 표` |
| Default | 초기값이 있을 때만(`현재날짜`, `T1`, `전체`) |
| 비고 | 코드값 의미(`T1:T1터미널, T2:T2터미널`), 묶음 행 설명. 없으면 빈칸 |

### 4.4 이벤트 표 (4열)

`이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스`

- 이벤트명: 셀 안 문단 2개 `한글명` / `영문 ID`(§4.5).
- 이벤트방식: `onLoad`, `onClick`, `onChange`, `onDrag` 등 기존 어휘. 자동 조회 타이머처럼 기존 어휘가 없으면 `onTimer`를 쓰고 `[확인필요]`를 붙인다.
- 이벤트설명: "~된다." / "~한다." 문장. 긴 설명은 셀 안 문단을 나눈다(선례: 검색 이벤트의 3문단).
- 첫 행은 화면로딩(`화면로딩` / `btnLoad`, `onLoad`)으로 시작한다.
- 관련 화면/클래스: §2 결정. 화면 이동은 `클라이언트에서 구현`이고 설명에 "~ 화면으로 이동한다."를 쓴다. 한 이벤트가 API를 2개 이상 부르면 셀 안 문단을 나눠 모두 적는다.
- 서비스 구현체 이름은 [클래스컴포넌트설계서 현행화 계획](2026-12-10-class-component-spec-update.md), `클래스컴포넌트설계서_PM_현행화.docx`의 표기와 맞춘다.

### 4.5 이벤트 영문 ID 작명

기존 문서 접두어를 쓴다. 이름은 lowerCamelCase 영문 표준 약어로 짓는다.

| 접두어 | 대상 | 기존 예 |
|---|---|---|
| `btn` | 버튼, 화면로딩 | `btnLoad`, `btnSearch`, `btnSave`, `btnPrint`(엑셀저장), `btnDetail` |
| `cbo` | 셀렉트(콤보) | `cboTerSe` |
| `rdo` | 라디오 | (신규) |
| `tab` | 탭 | `tabT1Tmnl` |
| `cal` | 달력 입력 | (기존은 `btnFltDt` — 날짜 클릭은 기존처럼 `btn`을 쓴다) |
| `grd` | 표 행 선택 | (신규) |
| `img` | 맵, 도식 요소 선택 | `imgIland`, `imgCicDtl` |
| `tmCtrl` | 시간 조회 바 | `tmCtrl` |

한 문서 안에서 같은 조작은 같은 ID를 쓴다(예: 터미널 선택은 모든 화면에서 같은 ID). 단계마다 정한 ID는 §7에 적어 다음 단계에서 재사용한다.

### 4.6 영역 제목 들여쓰기 일괄 조정

**현상**: `3.3.1 조회조건`처럼 영역 제목(스타일 3) 앞에 왼쪽 공백이 지나치게 크다(2026-12-11 사용자 지적, PM10102S 캡처).

**원인** (2026-12-11 원본 확인):
- 스타일 1~4는 모두 번호 정의 `abstractNum 9`(`numId` 2, 3, 4, 32, 33, 34가 같이 씀)를 쓴다. 이 정의의 수준별 왼쪽 들여쓰기가 `ilvl 0, 1, 3`(스타일 1, 2, 4)은 `w:left="0"`인데 `ilvl 2`(스타일 3)만 `w:left="1701"`(3cm)이다. 직접 들여쓰기가 없는 스타일 3 문단 190여 개가 이 값을 받는다.
- 일부 스타일 3 문단은 문단에 직접 `w:ind`를 줬고 값이 제각각이다: `left 220`(14개), `left 284 leftChars 129`(4개), `left 1000 hanging 400`(9개, PM20162M 등), `hanging 107`(1개), `right 220`만(12개) 등.
- 스타일 3 외의 문단(본문, 표 안 문단)에는 1cm 이상 왼쪽 들여쓰기가 없다.

**조정 방법** (기존 값으로만 맞춘다):
1. `word/numbering.xml`의 `abstractNum 9` → `lvl ilvl="2"`의 `w:ind w:left="1701"`을 `w:left="0"`으로 바꾼다(같은 정의의 1, 2, 4수준 값). `w:firstLine="0"`은 그대로 둔다.
2. `word/document.xml`의 모든 스타일 3 문단(표 안 포함)에서 직접 `w:ind`의 왼쪽 계열 속성(`w:left`, `w:start`, `w:leftChars`, `w:startChars`, `w:hanging`, `w:hangingChars`, `w:firstLine`, `w:firstLineChars`)을 지운다. `w:right` 등 오른쪽 속성은 둔다. 남은 속성이 없으면 `w:ind` 요소를 지운다.
3. 문서 전체에 적용한다(대상 섹션 밖 포함, §1 예외). 스타일 정의(`styles.xml`)는 바꾸지 않는다.
4. 섹션 반영(§5.3)에서 복제하는 스타일 3 제목은 PM10101S 것(직접 `w:ind` 없음)이므로 조정 후에도 왼쪽 들여쓰기가 다시 생기지 않는다.

**확인**: 조정 후 스타일 3 문단의 직접 왼쪽 들여쓰기가 0개이고, `abstractNum 9 ilvl 2`가 `left 0`인지 본다. 덤프 텍스트는 조정 전과 같아야 한다.

## 5. 작업 절차

### 5.1 덤프

```bash
python -I -X utf8 docs/plans/class-spec/tools/dump_docx.py UIUX설계서.docx <scratchpad>/orig.txt
python -I -X utf8 docs/plans/class-spec/tools/dump_docx.py UIUX설계서_현행화.docx <scratchpad>/cur.txt
```

대상 섹션은 `grep -n "^\[P:1\] PM10107S"`처럼 스타일 1 제목으로 찾는다(`[P:19]`는 목차 줄이다). 덤프는 셀 안 문단을 ` / `로 잇고 빈 문단은 생략한다. 빈 문단, 쪽나눔까지 보려면 body 직속 요소를 스타일, 텍스트, `w:br` 수와 함께 출력하는 짧은 스크립트를 scratchpad에 만들어 쓴다.

화면 이미지는 `zipfile`로 `word/media/imageN.png`를 scratchpad에 꺼내 Read로 본다. 화면별 이미지 번호는 §6에 적었다.

### 5.2 초안 md 형식

초안은 docx 반영 입력으로도 쓰므로 아래 형식을 그대로 지킨다. 표 셀 안 `<br>`이 셀 안 문단 나눔이다.

````markdown
## PM10107S 시설물 매핑 관리

### 개요
- 화면설명: <새 문장. 유지하면 "유지">

### 화면 설명
- 주기/빈도: 유지
- 설명: ...
- 특이사항: ...

### 항목 설명

#### 조회조건
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| 터미널선택 | tmnlId | E | Y | Radio | T1 | T1:T1터미널, T2:T2터미널 |

#### 시뮬레이션 요약(T1,T2)
##### 체크인카운터 최다 혼잡 예측
| 항목명 | 영문명 | 속성 | 필수여부 | 항목포맷 | Default | 비고 |
|---|---|---|---|---|---|---|
| ... |

### 이벤트/처리 로직

#### 시설물 매핑
| 이벤트명 | 이벤트방식 | 이벤트설명 | 관련 화면/클래스 |
|---|---|---|---|
| 화면로딩<br>btnLoad | onLoad | 화면이 로딩될 때 ... 조회된다. | CastFcltServiceImpl.retrieveFcltMapList |
````

- `####` = 스타일 3 영역, `#####` = 스타일 4 하위 영역.
- 이벤트 표가 하나면 `### 이벤트/처리 로직` 바로 아래에 표를 두고 `####`를 쓰지 않는다.
- 초안 맨 위에는 "기존 대비 변경 요약"(영역 추가, 삭제, 이름 변경, 이벤트 증감)과 `[확인필요]` 목록, 이번 단계에서 새로 정한 이벤트 ID 목록을 둔다. `[확인필요]`는 반영 전에 모두 해소하고 반영할 텍스트에는 남기지 않는다.

### 5.3 docx 반영

1. 결과 docx가 없으면 원본을 복사해 만든다.
2. `uiux_spec.py`로 `word/document.xml`을 lxml로 편집한다. 1단계에서 아래 요구사항으로 작성한다.
   - 사용: `python -I -X utf8 docs/plans/uiux-spec/tools/uiux_spec.py <결과.docx> <stageN-draft.md>`. 초안의 `## PM1xxxxS` 섹션마다 대상 섹션을 다시 쓰고 docx를 그 자리에서 덮어쓴다(zip은 메모리에서 다시 묶고 `[Content_Types].xml`을 맨 앞에 둔다. `word/media/*` 등 다른 zip 항목은 바이트 그대로 옮긴다).
   - 섹션 찾기: 스타일 1 문단 텍스트가 `PM1xxxxS `로 시작하고 초안 제목과 화면명이 같아야 한다. 다르면 멈춘다.
   - 개요, 화면 설명: 해당 행의 값 셀 텍스트만 바꾼다. `유지`면 건드리지 않는다.
   - 항목 설명, 이벤트/처리 로직: 스타일 2 `항목 설명` 제목 다음부터 섹션 끝 쪽나눔 문단 전까지에서 스타일 2 `이벤트/처리 로직` 제목만 남기고 나머지를 새 구성으로 바꾼다. 스타일 1, 2 제목 문단과 쪽나눔 문단은 그대로 둔다.
   - 복제 원본: 항목 표, 이벤트 표, 데이터 행, 스타일 3 제목, `*속성` 문단, 빈 문단은 템플릿 PM10101S에서, 스타일 4 제목은 PM10301S에서 가져온다. 표는 헤더 행을 두고 데이터 행을 복제한다. 데이터 행 원본은 셀마다 문단이 하나인 행을 쓰고, 셀 안 여러 문단은 그 셀의 문단을 복제한다.
   - 텍스트 교체 시 첫 `w:r`의 `w:rPr`를 유지하고 나머지 run은 지운다. `w:t`에는 `xml:space="preserve"`를 단다.
   - 복제한 요소의 `w14:paraId`, `w14:textId` 속성은 지운다(중복 ID 방지).
   - 저장은 `xml_declaration=True, encoding='UTF-8', standalone=True`.
   - 작성 전 확인: 대상 섹션들의 항목 표, 이벤트 표 열 너비(`w:tblGrid`)가 템플릿과 같은지 본다. 다르면 대상 섹션 자신의 표를 복제 원본으로 쓰고 §7에 적는다.
   - 같은 초안을 다시 반영해도 결과가 같아야 한다(수정 요청 후 재반영).
   - 초안에 "·"가 있으면 반영하지 않고 멈춘다(작업 원칙 5).
   - 들여쓰기 일괄 조정(§4.6)은 `python -I -X utf8 docs/plans/uiux-spec/tools/uiux_spec.py <결과.docx> --fix-indent`처럼 섹션 반영과 따로 실행하는 옵션으로 둔다. 다시 실행해도 결과가 같아야 한다.
3. 2단계부터는 `uiux_spec.py`를 그대로 쓰고 부족한 기능만 추가한다. 고치면 §7에 적는다.

### 5.4 검증

- 결과 docx를 다시 덤프해 대상 섹션이 초안과 일치하는지 비교한다.
- 대상 외 범위(대상 섹션 밖의 덤프 줄)가 반영 전 덤프와 같은지 `diff`로 확인한다.
- 결과 docx 덤프의 대상 섹션에 "·"가 없는지 확인한다.
- 스타일 3 문단에 직접 왼쪽 들여쓰기가 다시 생기지 않았는지 확인한다(§4.6 확인 항목).
- `document.xml` 외 zip 항목이 반영 전과 바이트 단위로 같은지(들여쓰기 조정을 한 1단계 사전 작업에서는 `numbering.xml`도 예외), `lxml` 파싱, zip 무결성, `paraId` 중복 없음, `_Toc` 책갈피 수가 반영 전과 같은지 확인한다.
- 렌더링 도구가 없으므로 서식 확인은 사용자가 Word로 연다. 반영 보고에 이 점을 적는다.
- 커밋은 사용자가 요청할 때만 한다. 문서, 도구 변경이므로 검사는 diff와 공백 오류 확인만 한다.

---

## 6. 단계별 작업

모든 단계 공통 참조: [React 화면 구현](../implementation/frontend.md)의 "화면과 라우트", `react/src/api/pm/endpoints.ts`(API 경로), `react/src/api/pm/services/*.service.ts`, `react/src/types/api.types.ts`(영문명), `java/cast/controller/*.java`(API → 서비스 메서드).

### 6.1 1단계 — PM10107S, PM10109S, PM10110S (관리자 기능)

**사전 작업** (초안 작성 전에 끝낸다):
1. 결과 docx를 원본에서 복사해 만든다.
2. `docs/plans/uiux-spec/tools/uiux_spec.py`를 작성한다(§5.3).
3. 결과 docx에 영역 제목 들여쓰기 일괄 조정(§4.6)을 실행하고 확인한다. 바뀌는 zip 항목은 `numbering.xml`, `document.xml`뿐이고 덤프 텍스트는 같아야 한다. 결과를 §7에 적고, 사용자에게 Word에서 아무 영역 제목(예: PM10102S `조회조건`)의 왼쪽 공백을 확인해 달라고 초안 확인 요청과 함께 알린다.

#### PM10107S 시설물 매핑 관리 — 이미지 image8

| 구분 | 내용 |
|---|---|
| React 화면 | `/rui/pm/fclt-map` → `react/src/modules/pm/pages/facilityMap/` (`FacilityMap.tsx`, `components/*`, `view.ts`, `types.ts`, `hooks/useFacilityMapData.ts`) |
| API | `fcltMap.service.ts` → `CastFcltController` → `CastFcltServiceImpl.retrieveFcltMapList`, `saveFcltMapList` |
| 현재 본문 | 조회조건(기준일자, 터미널), 리스트영역(시뮬레이션 그룹, 위치좌표, 삭제 버튼 등), 이벤트(검색, 저장, 추가, 삭제, 엑셀) — 옛 화면 기준 |
| 예상 변경 | 기준일자 조회조건과 행 추가, 삭제가 현행 화면에 있는지 확인한다. 현행 화면의 상태 요약 카드(전체, 정상, 미매핑, 미사용), 시설 배치 도식, 시설그룹 필터 칩, 시설명/코드 검색, 매핑 상세 패널, CAST 시뮬레이션명 인라인 편집, 되돌리기, 저장을 반영한다 |

**참조 문서**: [Cast 설정](../implementation/cast-config.md)의 시설 매핑 관련 절이 있으면 함께 본다. 클래스컴포넌트설계서 1단계 추가 초안 `docs/plans/class-spec/stage1b-draft.md`(7번 PM-010107-01C)의 오퍼레이션 설명과 표현을 맞춘다.

#### PM10109S 시뮬레이션 실행 관리 — 이미지 image10, image11

| 구분 | 내용 |
|---|---|
| React 화면 | `/rui/pm/smlt-monitoring` → `react/src/modules/pm/pages/monitoring/` (`Monitoring.tsx`, `components/StatCards.tsx`, `HistoryTable.tsx`, `MonitoringGnb.tsx`, `options.ts`, `view.ts`, `hooks/useMonitoringData.ts`) |
| API | `monitoring.service.ts` → `CastMntrController` → `CastMntrServiceImpl.retrieveSmltExecSmry`, `retrieveSmltExecList`, `retrieveSmltExecDetail`, `cancelUserSmlt` |
| 현재 본문 | 조회조건(기준일자, 터미널), 시뮬레이션 실행관리 리스트, 기초파라미터 세트 목록, 수정(+ 이벤트 표 3개) |
| 예상 변경 | 기초파라미터 세트 목록, 수정 영역과 이벤트 표를 지운다(§2). 조회조건은 시작일시~종료일시, 자동 조회 주기, 요약 카드(전체 수행, 완료, 대기/진행중, 평균 수행시간), 일일 시뮬레이션 이력(펼치기/접기), 사용자 시뮬레이션 이력(조건 보기, 결과 보기, 취소)으로 다시 쓴다. 조건 보기, 결과 보기가 팝업인지 화면 이동인지 코드로 확인한다 |

**참조 문서**: [CAST 연계](../implementation/cast-integration.md)의 모니터링 상태 절, [사용자 시뮬레이션](../implementation/user-simulation.md)의 취소, 상태 절. 클래스컴포넌트설계서 `docs/plans/class-spec/stage1-draft.md`의 `CastMntrController` 오퍼레이션 설명과 맞춘다.

#### PM10110S CAST 설정 — 이미지 image12~image15

| 구분 | 내용 |
|---|---|
| React 화면 | `/rui/pm/cast-config` → `react/src/modules/pm/pages/castConfig/` (`CastConfig.tsx`, `components/FlowDiagram.tsx`, `CategoryBar.tsx`, `DataConfigModal.tsx`, `DatasetTabs.tsx`, `DataGrid.tsx`, `GridToolbar.tsx`, `GridCellEditor.tsx`, `CumulativeChart.tsx`, `CategoryRegisterModal.tsx`, `PreProcessHistoryModal.tsx`, `hooks/*`, `view.ts`) |
| API | `castConfig.service.ts` → `CastConfigController` → `CastConfigServiceImpl.retrieveGroupList`, `retrieveDataset`, `retrieveCategoryList`, `cloneCategory`, `saveCategorySet`, `retrieveCategorySet`, `applyCategorySet`, `retrieveApplySetHistory`, `revertApplySet` |
| 현재 본문 | 항목 표, 이벤트 표가 빈 행만 있다. 새로 작성한다 |
| 예상 구성 | 카테고리 선택, 복제, 저장, 운영 반영, 엑셀저장, 반영 이력 바, 터미널별 여객 동선 도식(체크인, 출국장, 시큐리티, 출입국심사, 게이트), 데이터 설정 팝업(데이터셋 탭, 그리드 편집, 누적 차트), 카테고리 등록 팝업, 반영 이력 팝업. 이미지 image13~15가 어느 팝업인지 확인해 영역 순서를 맞춘다 |

**참조 문서**: [Cast 설정](../implementation/cast-config.md)

**완료 기준**: 세 섹션이 초안과 일치하고 대상 외 덤프가 반영 전과 같다. `uiux_spec.py`가 커밋 가능한 상태로 남아 있다. §7에 1단계에서 정한 이벤트 ID와 표기를 적는다.

### 6.2 2단계 — 일일 시뮬레이션 결과 8개 화면

**참조 문서**: [요약보기](../implementation/dashboard.md), [공용 Queue, 혼잡등급, 슬롯](../implementation/congestion.md), [혼잡해소 시나리오](../implementation/queue-clearance.md)

**공통**: 네 React 화면 모두 일일 경로(`/rui/pm/daily-smlt/*`)를 기준으로 쓴다. API는 모두 `CastSmryController` → `CastSmryServiceImpl`이다. 상단 헤더(기준일자, 터미널, 화면 이동)와 시간 조회 바는 섹션마다 다시 적는다(§2 공유 화면). 화면 이동 버튼은 LNB/헤더에서 실제로 보이는 것만 적는다.

| 화면ID | React 화면 | 해당 영역 | API (서비스 메서드) | 이미지 |
|---|---|---|---|---|
| PM10301S 결과 조회 | `castSmry/dashboard/` (`Dashboard.tsx`, `Topbar`, `HeaderSummary`, `TerminalSummary`, `TerminalChart`, `FcltCard`, `FcltQueueScenarioModal`, `SmltExcnRptModal`) | 요약보기 전체 + 혼잡해소 시나리오 팝업 + 실행 리포트 팝업 | `retrieveDailySmltBaseInfo`, `retrieveDailySmltHeader`, `retrieveDailySmltTmnlSmry`, `retrieveDailySmltTmnlRsltByTime`, `retrieveDailySmltFcltCard`, `retrieveFcltQueueScenario`, `retrieveSmltExcnRpt` | image18 |
| PM10302S 맵형태 조회 | `castSmry/terminalMap/` (`MapStage`, `OperCards`, `SalesPanel`, `IslandModal`, `DptgtModal`, `CongestionNotice`) | 맵 + 운영 카드 + 아일랜드, 출국장 팝업 | `retrieveSmltMap` | image19, image20 |
| PM10303S 체크인카운터 혼잡도 조회 | `castSmry/checkinCounter/` (`Header`, `SummaryBar`, `IslandStatusList`, `ViewSwitch`) | 화면 공통(헤더, 요약 바, 아일랜드 상태 목록, 보기 전환) | `retrieveChknCounter` | image21 |
| PM10304S 체크인카운터 혼잡도 상세 조회 | 같은 화면, 표 보기(`IslandTable`) | 표 보기 | `retrieveChknCounter` | image22 |
| PM10305S 체크인카운터 혼잡도 차트 조회 | 같은 화면, 차트 보기(`QueueChart`, 기본 보기) | 차트 보기 | `retrieveChknCounter` | image21(PM10303S와 같은 이미지) |
| PM10309S 출국장 혼잡도 조회 | `castSmry/departureHall/` (`Header`, `DepMapView`, `DepGateCardBox`, `CongestionNotice`, `ViewSwitch`) | 화면 공통 + 맵 보기(기본 보기) | `retrieveDepHall` | image23 |
| PM10310S 출국장 혼잡도 상세 조회 | 같은 화면, 표 보기(`DepTableView`) | 표 보기 | `retrieveDepHall` | image24 |
| PM10311S 출국장 혼잡도 차트 조회 | 같은 화면, 차트 보기(`DepChartView`) | 차트 보기 | `retrieveDepHall` | image25 |

**초안에서 사용자에게 확인할 것**:
- 체크인카운터 화면에는 맵 보기가 없고 차트, 표 보기만 있다(`ViewSwitch`, 기본 `chart`). PM10303S를 위 표처럼 "화면 공통 영역"으로 둘지 확인한다. PM10303S, PM10305S가 같은 이미지(image21)를 쓰는 것도 함께 알린다(이미지는 바꾸지 않는다).
- 맵형태 화면의 매출 패널(`SalesPanel`)은 `cmrcSales.service.ts`가 목업 데이터만 쓴다. 기재 여부와 관련 클래스 표기를 확인한다.

**읽을 소스**: 위 표의 컴포넌트와 각 폴더의 `view.ts`, `types.ts`, `hooks/*`, `react/src/modules/pm/hooks/useSmltScope*`, `react/src/api/pm/services/{dashboard,map,chknCounter,depHall}.service.ts`, `java/cast/controller/CastSmryController.java`

**작성 규칙**: 4단계에서 재사용하므로 일일, 사용자 공통 문장과 일일 전용 문장(기준일자 선택, LNB 이동 등)을 구분해 쓴다. 공통 영역 표, 이벤트는 8개 섹션에서 같은 문장, 같은 ID를 쓴다.

**완료 기준**: 8개 섹션이 초안과 일치하고, 1단계 반영분과 대상 외 덤프가 반영 전과 같다.

### 6.3 3단계 — 사용자 시뮬레이션 조건 설정 4개 화면

**참조 문서**: [사용자 시뮬레이션](../implementation/user-simulation.md)

**공통**: 네 화면 모두 `/rui/pm/user-smlt/config` → `react/src/modules/pm/pages/userSmlt/` 한 화면이다. 처음에는 기준일자, 터미널 선택 화면(`TerminalIntro`)이 나오고, 시작하면 단계 탭(`SmltTabs`: 운항, 여객 / 체크인카운터 / 출국장)과 상단 바(`SmltGnb`)가 나온다. API는 `userSmlt.service.ts` → `CastUserSmltController` → `CastUserSmltServiceImpl`이다.

| 화면ID | 해당 영역 | 주요 소스 | API (서비스 메서드) | 이미지 |
|---|---|---|---|---|
| PM10401S 기준일자/터미널 관리 | 기준일자, 터미널 선택 화면, 상단 바(저장, 실행 등 공통 조작) | `UserSmltConfig.tsx`, `TerminalIntro`, `TerminalPanel`, `SmltGnb`, `hooks/useSmltInfo.ts`, `hooks/useTerminalData.ts`, `save.ts` | `retrieveUserSmltInfo`, `retrieveFcltMap`, `executeUserSmlt` 등 | image26 |
| PM10402S 운항 정보 변경 관리 | 운항, 여객 탭 | `tabs/flightPax/*` (`FlightPaxTab`, `FlightEditor`, `FlightPaxChart`), `components/BlockChart`, `CountStepper`, `TimeBar`, `DetailDrawer` | `retrieveFltPsgInfo`, `saveFltPsgInfo` | image27 |
| PM10403S 체크인카운터 정보 변경 관리 | 체크인카운터 탭 | `tabs/checkinCounter/*` (`CheckinCounterTab`, `BoothGrid`, `BoothMatrix`, `BoothMatrixModal`, `BoothTimeline`, `AirlinePalette`, `CheckinCounterEditDock`) | `retrieveChknCounterInfo`, `saveChknCounterInfo` | image28 |
| PM10404S 출국장 정보 변경 관리 | 출국장 탭 | `tabs/departure/*` (`DepartureTab`, `DepartureEditDock`) | `retrieveDepInfo`, `saveDepInfo` | image29 |

- 실제 API 호출 위치(어느 이벤트가 어느 API를 부르는지)는 `UserSmltConfig.tsx`와 각 탭에서 확인해 위 표를 바로잡는다.
- PM10404S는 현재 본문이 작성 안내 문구(`조회 결과, 리스트 영역, 화면ID의 세부 내용들을 추가로 작성`, `화면ID에 해당하는 이벤트/처리 로직을 작성`)만 있다. 안내 문구 영역을 지우고 새로 작성한다.
- 상단 바의 저장, 실행, 탭 이동은 네 섹션에 다시 적는다(§2 공유 화면). 같은 문장, 같은 ID를 쓴다.

**완료 기준**: 4개 섹션이 초안과 일치하고, 이전 단계 반영분과 대상 외 덤프가 반영 전과 같다.

### 6.4 4단계 — 사용자 시뮬레이션 결과 8개 화면

**선행 조건**: 2단계 반영 완료. `stage2-draft.md`를 바탕으로 작성한다.

**참조 문서**: [사용자 시뮬레이션](../implementation/user-simulation.md), 2단계 참조 문서

| 화면ID | 2단계 대응 | 이미지 |
|---|---|---|
| PM10501S 결과 조회 | PM10301S | image30 |
| PM10502S 맵형태 조회 | PM10302S | image31 |
| PM10503S 체크인카운터 혼잡도 조회 | PM10303S | image32 |
| PM10504S 체크인카운터 혼잡도 상세 조회 | PM10304S | image33 |
| PM10505S 체크인카운터 혼잡도 차트 조회 | PM10305S | image34 |
| PM10509S 출국장 혼잡도 조회 | PM10309S | image35 |
| PM10510S 출국장 혼잡도 상세 조회 | PM10310S | image36 |
| PM10511S 출국장 혼잡도 차트 조회 | PM10311S | image37 |

**읽을 소스**: `react/src/App.tsx`의 `/rui/pm/user-smlt/*` 라우트(`key="user"`), `react/src/modules/pm/hooks/useSmltScope*`, 사용자 결과에서 달라지는 부분(헤더 보기 탭 `SmltViewTabs`, `smltId` 쿼리, 사용자 기준정보 `retrieveUserSmltBaseInfo`, 사용자 결과에서 숨기거나 바뀌는 영역). 각 화면 컴포넌트에서 `useSmltScope` 분기를 찾아 차이를 확인한다.

**작성 규칙**: 2단계 초안 문장을 "사용자 시뮬레이션 결과" 기준으로 바꾸고, 기준일자 선택 대신 `smltId`로 조회하는 점, 보기 탭 이동, 사용자 결과에서만 있거나 없는 영역, 이벤트를 반영한다. 2단계 [확인필요] 처리 결과를 그대로 따른다.

**완료 기준**: 8개 섹션이 초안과 일치하고, 이전 단계 반영분과 대상 외 덤프가 반영 전과 같다. 최종 결과 docx를 사용자가 Word로 확인한다.

---

## 7. 진행 기록

단계가 끝날 때마다 아래에 날짜, 결과, 다음 단계로 넘길 내용(정한 이벤트 ID, 표기, `[확인필요]` 처리 결과, `uiux_spec.py` 변경점)을 적는다.

- 2026-12-11: 계획 수립. 결정 사항 §2 확정(이벤트 ID는 기존 접두어 관례로 새로 짓기, 1)사용자 행 유지, 개요 표만 수정, 원본 보존 + `UIUX설계서_현행화.docx` 누적). 원본 확인 결과 화면 이미지(image1~37)는 이미 현행 React 화면 캡처라 교체 대상에서 뺐다. 원본 `UIUX설계서.docx`는 아직 git에 올리지 않았다.
- 2026-12-11: 사용자 요청으로 작업 원칙 3~6 추가(표의 틀과 이미지는 고정하고 텍스트만 갱신, 기존 서식만 사용, "·" 사용 금지, 영역 제목 왼쪽 공백 일괄 조정). 들여쓰기 원인은 번호 정의 `abstractNum 9 ilvl 2`의 `left 1701`과 스타일 3 문단의 제각각인 직접 들여쓰기로 확인했다(§4.6). 조정은 1단계 사전 작업에서 한다. 계획 문서 안의 "·"도 쉼표로 바꿨다.
- 2026-12-11: 1단계 사전 작업 완료. `UIUX설계서_현행화.docx`를 원본에서 복사해 만들고 `uiux_spec.py`(섹션 반영, `--fix-indent`)를 작성했다. `--fix-indent` 결과: `abstractNum 9 ilvl 2` left 1701 → 0, 스타일 3 문단 31개의 직접 왼쪽 들여쓰기 삭제(그중 `w:ind` 요소 자체 삭제 10개). 바뀐 zip 항목은 `document.xml`, `numbering.xml`뿐이고 덤프 텍스트, `_Toc` 책갈피 수(863)는 같다. 재실행해도 변화가 없다.
  - 표 복제 원본: 세 대상 섹션의 이벤트 표 열 너비가 템플릿 PM10101S(`1560/1417/3440/2835`)와 달라(PM10107S, PM10109S `1560/1417/3298/2977`, PM10110S `1739/1238/3440/2835`) 각 섹션 자신의 이벤트 표를 쓴다. 항목 표는 PM10107S만 템플릿과 달라 자신의 표를 쓰고, PM10109S, PM10110S는 템플릿 표를 쓴다. 템플릿 항목 표는 `조회조건`용(첫 표)과 그 외 영역용(마지막 표)의 열 너비가 달라 영역 이름으로 골라 쓴다. 도구가 열 너비를 비교해 자동으로 고른다.
  - 원본 확인 결과 스타일 3 문단 71개에 `_Toc` 책갈피 89개가 있다(대상 세 섹션의 지울 범위에는 없다). 도구는 지울 범위에 책갈피가 있으면 멈추고, 복제한 요소의 책갈피는 지운다.
- 2026-12-11: 1단계 반영 완료(PM10107S, PM10109S, PM10110S). 사용자가 초안을 제안대로 확인했다.
  - 검증: 세 섹션이 초안과 항목 단위로 일치(개요, 화면 설명, 영역 제목, 항목 표, 이벤트 표). 대상 외 81개 섹션은 표 번호를 빼고 반영 전과 같다. 바뀐 zip 항목은 `document.xml`뿐이고 zip 무결성, xml 파싱, `paraId` 중복 0, `_Toc` 863개, 스타일 3 직접 왼쪽 들여쓰기 0개, "·" 0개를 확인했다. 같은 초안을 두 번 반영해도 `document.xml`이 같다. 서식은 사용자가 Word로 확인한다.
  - `[확인필요]` 처리: 텍스트 입력 접두어 `txt` 신규 사용, 자동 조회 이벤트 방식 `onTimer`, 그리드 셀 입력 `grdCell`을 확정했다. 화면 제목 차이(PM10109S 화면은 `시뮬레이션 모니터링`)와 PM10110S 팝업 이미지 부재는 알림으로 끝냈다.
  - 다음 단계에서 재사용할 이벤트 ID: `btnLoad`, `btnSearch`, `btnPrint`(엑셀저장), `btnSave`, `btnDetail`(결과보기), `rdoTerSe`(터미널 라디오), `btnSttsSmry`(상태 요약 카드 필터), `imgFcltMarker`(도면 마커), `btnFcltGrp`(시설그룹 칩), `txtKeyword`(목록 검색어), `grdFcltMap`(시설 목록 행 선택), `txtSmltFcltNm`, `btnRevert`(미저장 변경 되돌리기), `btnBgnDt`/`btnEndDt`(시작/종료일자 달력), `cboHm`(시, 분 선택), `cboRfrsh`(자동 조회 주기), `tmrRfrsh`(자동 조회, `onTimer`), `btnFold`(펼치기/접기), `btnCndtn`(조건보기), `btnReqCncl`(요청취소), `cboCtgr`, `btnCopy`, `btnAply`, `btnAplyHist`, `imgFcltGrp`, `tabSheet`, `grdCell`, `btnPreview`, `btnReset`(시트 초기화), `btnAplyRevert`.
  - 표기: 단순 실행 버튼은 항목 표에 넣지 않고 이벤트 표에만 적는다(템플릿 PM10101S 방식). 목록의 행 버튼과 필터 칩은 항목에 넣는다. 화면 라벨에 가운뎃점이 있으면 `/`로 적는다(`대기/진행중`). 팝업이 여러 개인 화면은 이벤트 표를 영역별로 나누고 스타일 3 제목을 단다.
  - 시각화 행의 항목포맷: 도면은 `맵 이미지`, 흐름 도식과 차트는 `차트`, 편집 그리드는 `그래프 표`, 탭은 `Button`으로 적었다.
- 2026-12-11: 2단계 반영 완료(PM10301S~PM10305S, PM10309S~PM10311S). 사용자가 초안을 제안대로 확인했다. `uiux_spec.py`는 고치지 않고 그대로 썼다.
  - 검증: 8개 섹션이 초안과 줄 단위로 일치(개요, 3)설명, 4)특이사항, 영역 제목, 항목 표, 이벤트 표). 대상 외 덤프(1단계 반영분 포함)는 표 번호를 빼고 반영 전과 같다. 바뀐 zip 항목은 `document.xml`뿐이고 zip 무결성, xml 파싱, `paraId` 중복 0, `_Toc` 863개, 스타일 3 직접 왼쪽 들여쓰기 0개, "·" 0개를 확인했다. 같은 초안을 두 번 반영해도 `document.xml`이 같다. 서식은 사용자가 Word로 확인한다.
  - 표 복제 원본(도구 자동 선택): PM10301S는 항목, 이벤트 표 모두 자기 표, PM10302S, PM10303S, PM10305S는 이벤트 표만 자기 표, PM10309S, PM10310S는 조회조건 표만 자기 표, 나머지는 템플릿 표.
  - `[확인필요]` 처리: 체크인카운터 3화면은 PM10303S = 공통(조회조건, 요약 바, 혼잡 알림, 보기 전환), PM10304S = 표 보기, PM10305S = 차트 보기로 나누고 요약 바는 PM10303S에만 적었다. 출국장 3화면도 같은 방식(PM10309S = 공통 + 맵 보기). 매출 패널(`SalesPanel`, 목업만 사용)은 적지 않았다. 신규 이벤트 ID를 확정했다. image21 공유, 실행경과 카드 라벨 `출국장/보안검색대`, image18의 실행경과 버튼 부재는 알림으로 끝냈다.
  - 4단계에서 재사용할 이벤트 ID: `btnFltDt`, `tmCtrl`(재생, 이전, 다음 포함, `onDrag`), `imgIland`, `imgDg`, `btnDetail`(팝업 상세보기 → 상세 화면 이동), `btnSmry`, `btnMap`, `btnCic`, `btnDg`(LNB 이동), `btnMapView`, `btnTableView`, `btnChartView`(보기 전환), `btnPrimeTime`, `btnPrimeReset`, `imgRsltChart`, `btnTmStep`, `btnSmryDtl`, `btnTmnlMap`, `btnFcltUnit`, `btnFcltMove`, `btnRcmd`, `btnExcnRpt`, `btnTrgtStep`, `imgQueueBar`, `tabTmnl`, `grdExcnHour`.
  - 표기: 터미널선택은 바꾸면 바로 다시 조회하므로 관련 클래스에 조회 서비스를 적었다. 기준일자 영문명은 `ymd`, 터미널은 `tmnlId`, 시간 조회 바는 `hhmm`(E, Default `00:00`), 보기 전환은 `view`. 혼잡도 비고는 `여유, 보통, 혼잡, 매우혼잡, 산정 불가`. 4단계에서 바꿀 일일 전용 문장은 `stage2-draft.md`의 "4단계 재사용 구분"에 모았다.
- 2026-12-11: 사용자가 결과 docx의 1)사용자 행을 Word에서 직접 고쳤다(21개 섹션). 이후 단계도 1)사용자 행은 건드리지 않는다.
- 2026-12-11: 3단계 반영 완료(PM10401S~PM10404S). 사용자가 초안을 제안대로 확인했다(1)사용자 행은 사용자가 직접 수정).
  - 검증: 4개 섹션이 초안과 일치(128건 대조, 불일치 0). 대상 외 덤프(1, 2단계 반영분과 사용자 수정분 포함)는 표 번호를 빼고 반영 전과 같다. 바뀐 zip 항목은 `document.xml`뿐이고 zip 무결성, `paraId` 중복 0, `_Toc` 863개, 스타일 3 직접 왼쪽 들여쓰기 0개, "·" 0개를 확인했다. 같은 초안을 두 번 반영해도 `document.xml`이 같다. 서식은 사용자가 Word로 확인한다.
  - `uiux_spec.py` 변경: PM10404S처럼 작성 안내 문구 서식(빨간 기울임, `FF0000`)이 남은 섹션에서 그 서식이 새 텍스트로 이어지던 문제를 고쳤다. 텍스트 교체 시 빨간 글자의 `w:color`, `w:i`, `w:iCs`를 빼고(다른 섹션의 일반 셀 서식과 같아진다), 빨간 글자가 있는 자신의 표는 복제 원본으로 쓰지 않고 템플릿 표를 쓴다.
  - 표 복제 원본(도구 자동 선택): PM10401S는 조회조건 표, 이벤트 표가 자기 표, PM10402S, PM10403S는 조회조건 표만 자기 표, PM10404S는 모두 템플릿 표.
  - 공통 영역: 조회조건(기준일자 `ymd`), 조건 설정 단계(`activeTab`)와 상단 바 이벤트(기준일자클릭, 검색, 단계선택, 현재상태 저장, 시뮬레이션 실행)를 네 섹션에 같은 문장으로 적었다. 터미널 편집 선택 스위치는 단계 화면 3개에 적었다. `retrieveFcltMap`은 React에서 부르지 않아 적지 않았다. 터미널 선택 화면 안내 문구(선택과 관계없이 T1/T2 전체 실행)가 현행 동작(편집 선택 터미널만 실행)과 다른 점은 알림으로 끝냈다.
  - 이번 단계에서 정한 이벤트 ID: `chkTerSe`, `btnStart`, `tabStep`, `btnTmnlEdit`, `btnHalf`, `btnAjmtAll`, `grdAjmtRt`, `btnBooth`, `imgOprHour`, `btnAln`, `btnCntStep`, `btnEditAply`(편집 영역 적용, 운영 반영 `btnAply`와 구분), `rdoOprYn`, `tmOprTime`. 재사용: `btnRun`(시뮬레이션 실행), `imgIland`, `imgDg`(시간대별 운영 차트의 블럭 선택), `btnFcltUnit`, `btnDetail`, `btnRevert`(취소).
- 2026-12-11: 4단계 반영 완료(PM10501S~PM10505S, PM10509S~PM10511S). 사용자가 초안을 제안대로 확인했다. 초안은 `stage2-draft.md` 본문을 바꿔 만들었다(영역, 항목, 이벤트 구성은 2단계와 같다).
  - 2단계 대비 차이: 기준일자는 사용자 시뮬레이션 조건의 기준일자로 고정(`R`, 기준일자클릭 삭제), 검색은 조회 중인 결과 재조회, 기준정보는 `retrieveUserSmltBaseInfo`, 화면 이동은 헤더 결과 보기 탭(문장 "조회 중인 사용자 시뮬레이션은 유지된다"), PM10501S 상단은 실행 부서, 실행자(`CastMntrServiceImpl.retrieveSmltExecDetail`)와 설정 조건 보기, 실행경과는 일자 제한 없음.
  - 검증: 8개 섹션이 초안과 일치(개요 화면설명, 3)설명, 4)특이사항, 영역 제목, 항목 표, 이벤트 표 대조, 불일치 0). 대상 외 덤프(1~3단계 반영분, 사용자 수정분 포함)는 표 번호를 빼고 반영 전과 같다. 바뀐 zip 항목은 `document.xml`뿐이고 zip 무결성, `paraId` 중복 0, `_Toc` 863개, 스타일 3 직접 왼쪽 들여쓰기 0개, "·" 0개를 확인했다. 같은 초안을 두 번 반영해도 `document.xml`이 같다. 서식은 사용자가 Word로 확인한다.
  - `uiux_spec.py` 변경: 재반영 결과가 달라지는 문제를 고쳤다. 섹션 자신의 표를 복제 원본으로 쓰면 첫 반영 뒤 견본 행(첫 데이터 행)의 빈 칸에 run이 없어, 재반영 때 그 열의 글자 서식이 문단 기본 서식(`sz 20` 추가)으로 바뀌었다(이번 단계 조회조건 첫 행 기준일자의 필수, Default 칸이 비어 드러났다). 텍스트 교체 시 빈 값이어도 rPr만 담은 빈 run을 남기도록 바꿨다. 화면에 보이는 차이는 없다. 1~3단계 반영분은 다시 반영하지 않았다.
  - 표 복제 원본(도구 자동 선택): 8개 섹션 모두 조회조건 표는 자기 표, PM10501S, PM10502S는 이벤트 표도 자기 표, PM10503S는 그 외 항목 표도 자기 표, 나머지는 템플릿 표.
  - `[확인필요]` 처리: 결과 보기 탭은 2단계 LNB 이동 ID(`btnSmry`, `btnMap`, `btnCic`, `btnDg`)를 재사용, 설정 조건 보기는 `btnCndtn` 재사용(이동 화면은 사용자 시뮬레이션 기준일자/터미널 관리)으로 확정했다. 신규 이벤트 ID는 없다. 실행경과 팝업의 사용자 결과 전용 제외 사유(`실행 후 원천 변경`)는 적지 않고 알림으로 끝냈다.
  - 4단계까지 모든 단계를 반영했다. 최종 결과 docx는 사용자가 Word로 확인한다.

# Cast 설정과 전처리

Cast 설정 백엔드는 `CastConfigController` · `CastConfigServiceImpl` · `CastConfigMapper.xml` 에 있다.
데이터 모델은 `java/ddl/cast-ddl.sql` 의 `TN_PM_SMLT_FIX_ATRB_GROUP`(속성그룹=화면의 '카테고리')과
`TN_PM_SMLT_{PSG,SHOW_UP,SRVC}_ATRB` 를 따른다 — 이 세 테이블은 `FIX_ATRB_GROUP_ID` 가 PK 선두라
**카테고리가 데이터의 1차 축**이고, '기준정보'와 '테스트정보'는 서로 다른 그룹 ID 일 뿐이다.

**속성그룹 ID 중 `001` · `999` 는 예약값이고, `002~998` 은 사용자 실행 PropertySet 과 공유한다.**

| ID | 뜻 | 누가 쓰나 |
|---|---|---|
| `001` | 기준정보. CAST 가 `PS001` 로 읽어 가는 **일일 시뮬레이션의 실제 입력** | 화면에서 셀 직접 편집 불가. 운영 반영으로만 바뀐다 |
| `999` | 전처리 결과. `data-processing/data-processing/run_pipeline.py` 가 주단위로 전량 교체 | 읽기전용. 화면은 비교·반영에만 쓴다 |
| `002~998` | 번호 자체에는 뜻이 없다. 그룹 행이 있으면 카테고리, 그룹 행 없이 USER_MSTR에만 있으면 사용자 실행 PropertySet이다 ([CAST 리소스 연계](cast-integration.md#리소스-번호와-propertyset)) | 카테고리 채번(`retrieveAvailableCategoryId`)은 그룹 · USER_MSTR · STNG 에 없는 가장 작은 번호를 쓴다 |

- 체크인유형도 `TN_PM_SMLT_CKNCT_TYPE_ATRB` 하나에서 관리한다. `CKNCT_TYPE_ATRB_ID` 가 카테고리
  축이며 전처리 결과는 `999`, 운영 기준정보는 `001` 이다. `_PRC` 별도 테이블은 사용하지 않는다.
- `TN_PM_SMLT_STNG.PRPT_STNG_RSRC_ID` 는 CAST 가 결과에 실어 보내는 값을 서버가 **기록만** 하는 칸이다
  (`CastApiMapper.xml#insertSimSet`). 앱에서 일일 시뮬레이션이 쓸 PropertySet 을 바꿔 지정할 수 없고,
  **`001` 의 내용을 바꾸는 길뿐이다.**
- 반영 대상 행은 카탈로그 `TN_PM_SMLT_PSG_FIX_PARA_CD.BFHD_PRCS_YN = 'Y'` 로 가른다.
  파이프라인의 속성코드(`step5_mapping.UPLOAD_TASKS`)를 바꾸면 카탈로그의 `BFHD_PRCS_YN` 도 맞춘다.
  `java/ddl/2026-09-02-atrb-pre-process.sql` (2) 는 옛 컬럼명(`PRE_PRCS_YN`)과 옛 게이트 코드(`14100000`)를 쓰는
  이관 기록이라 그대로 다시 실행하지 않는다.
- 반영은 `TN_PM_SMLT_ATRB_APLCN(_DTL)` 에 **적용 직전 값을 먼저 스냅샷**한 뒤 복사한다.
  되돌리기는 그 스냅샷을 `updateAtrbValue` 로 되쓴다. 스냅샷을 복사 뒤에 찍으면 되돌릴 값이 이미 덮인다.
  이력 일련번호(`APLCN_SN` · `APLCN_STNG_SN`)는 시퀀스 없이 `MAX + 1` 이다 (2026-10-28). 채번 전에 `001` 그룹 행을
  `retrieveCategoryForUpdate` 로 잠가야 동시 반영이 같은 번호를 받지 않는다.
  이력의 `TMNL_ID` 는 `P01`(T1) · `P03`(T2)로 저장하고 터미널 구분이 없는 시트는 비운다. 이력 조회 응답의 `tmnlId` 는
  `T1` · `T2` 로 되돌려 준다 (2026-12-27). 기존 이력은 개발 단계라 변환하지 않고
  `java/ddl/2026-12-27-tmnl-id-domain.sql` 로 `_DTL` · `_STNG` 와 함께 비운다.
- **운영 반영(카테고리→001)이 001 을 갱신하는 유일한 화면 경로다.** 카테고리 바 오른쪽 버튼 하나가
  **T1/T2 전체 설정을 한 번에** 밀고, 반영 세트 아래 시트마다 이력 1건을 남긴다. `999` 를 고르면 구 '전처리 반영'과
  같은 동작이라 그 버튼은 없애고 이쪽으로 흡수했다 (2026-09-04 결정).
  **소스가 `999` 일 때만 값 컬럼을 전처리 산출 컬럼으로 좁힌다** — 사용자 카테고리는 편집 가능한 전
  컬럼을 밀지만, `999` 는 파이프라인이 산출 컬럼만 채워 NULL 이 기준정보를 비운다.
- 카테고리 복제는 `insertFromGroup`, 운영 반영과 전처리 값 덮어쓰기는 `copyFromGroup` 을 쓴다.
  `copyFromGroup` 은 UPDATE 만 하므로 001 에 없는 행은 반영되지 않고 조용히 빠진다 —
  반영 전에 행 키를 대조해 걸러 낸다.
- 엑셀 업로드, 디폴트 속성 적용, 별도 전처리 반영, 그리드 행 선택은 제거됐다.
- 개별 카테고리 생성·저장·운영 반영·이력 조회·되돌리기 API는 제거했다. 카테고리 생성은 복제로,
  저장·반영·이력·되돌리기는 세트 단위로 처리한다. 전용 DTO·Mapper SQL·React 구현도 제거했으며,
  `CastConfigSaveItemDto` · `CastConfigAplyHstryDto` 등 Java 세트 API의 공용 참조는 유지한다.
- **터미널은 그룹이 아니라 속성코드가 가른다.** 전처리 결과가 `999` 하나에 모이므로 T1/T2 가 같은
  `PSG_ATRB_CD` 를 쓰면 뒤엣것이 앞엣것을 지운다. `step5_save.assert_unique_keys` 가 이걸 막는다.

## 전처리 파이프라인

`data-processing/` 아래에 독립 실행하는 모듈 두 개가 있다. 배포 설정(`config.py` · JDBC jar)과 보안 점검 대응은
[data-processing/README.md](../../data-processing/README.md)를 따른다.

| 모듈 | 실행 | 적재 테이블 |
|---|---|---|
| `data-processing/data-processing/` | `python run_pipeline.py --start YYYYMMDD --end YYYYMMDD --prior YYMMDD-YYMMDD` (주 1회) | 속성그룹 `999`, `TN_PM_DATA_PRCS_MSTR` · `TN_PM_DATA_PRCS_RSLT` |
| `data-processing/bdpsg-cnt-recommendation/` | `python run-pipeline.py YYYYMMDD` | `TN_PM_EST_BDPSG_CNT` |

`data/` 가 상대경로라 각 모듈 폴더에서 실행한다.

### 시계열 분포와 출현속성 (2026-12-28 반영)

- `step4-*-rate.csv` 의 `TIME_BASIS` 가 분포의 기준 시각이다. GEN 은 보정 CK − 발생시각, CK 는 같은 승객
  (`FLTSH_ID` + `CHKN_SN`)의 DG − 보정 CK, DG · BG 는 출발예정시각(`STD`)까지의 시간이다.
- 사전확률의 `TIME_BASIS` 가 다르면 `init-data` 로 대체하고, `init-data` 까지 다르면 중단한다. 컬럼이 없는 이전
  산출물은 `STD` 로 읽으므로 이전 GEN · CK 결과는 사전확률로 쓰이지 않는다.
- 출현속성은 누적 비율을 `INPT_VL` 에, 체크포인트 시각을 `USER_DEF_1_VL` 에 `HHMMSS`(120분 = `020000`)로 적재한다.
  누적 비율의 첫 값은 `0`, 마지막 값은 `100` 으로 고정한다.

| 속성 | 코드 | 체크포인트(분) |
|---|---|---|
| 발생시각 | `05010000`~`05100000` | 120 · 90 · 60 · 50 · 40 · 30 · 20 · 10 |
| 체크인 리포팅 | `13010000`~`13040000` | 120 · 90 · 60 · 50 · 40 · 30 · 20 · 10 |
| 게이트 리포팅 국제선 | T1 `14010000` · T2 `14030000` (같은 분포) | 60 · 45 · 30 · 20 · 10 |
| 게이트 리포팅 국내선 | T1 `14020000` · T2 `14040000` (고정값 0 · 80 · 100) | 30 · 20 · 10 |
| 보안 리포팅 | `15010000`~`15050000` · `15070000`~`15110000` | 270 · 210 · 180 · 150 · 120 · 90 · 60 · 40 |

**운영 반영 전에 확인할 것**

- **출현속성의 `INPT_VL`(비율)과 `USER_DEF_1_VL`(시각)은 한 쌍으로 옮긴다** (2026-12-28). CAST 가 시각을 `value2` 로
  함께 읽으므로 비율만 옮기면 새 비율이 옛 시각에 붙는다. 시각은 화면에 없어 `CastConfigSheet.hiddenValueColumnList` 에
  두고 복제 · 운영 반영 · 되돌리기가 함께 다룬다.
- 원본의 시각이 비어 있으면 대상의 시각을 유지한다(`CastConfigMapper.xml#cfgValueColB`). 이 수정 전에 복제한 카테고리와
  이전 파이프라인이 만든 `999` 가 해당한다. 이런 원본은 비율과 `001` 의 시각이 어긋날 수 있으므로 카테고리는 새로
  복제하고 `999` 는 파이프라인을 다시 실행한 뒤 반영한다.
- 게이트 리포팅 코드가 `14100000` 에서 위 네 코드로 바뀌었다. 카탈로그에 네 코드와 상세코드가 있고 상세코드의
  `BFHD_PRCS_YN` 이 `Y` 이며, 속성코드 이름으로 터미널을 구분할 수 있고(`retrievePsgAtrbList` 의 터미널 조건),
  `001` 에도 같은 행이 있어야 반영된다. 하나라도 어긋나면 오류 없이 빠진다. `001` 에 행을 넣을 때는 시각도 채운다.

### 예상 탑승객 수

`bdpsg-cnt-recommendation` 은 대상일 운항편의 예상 탑승객 수를 `TN_PM_EST_BDPSG_CNT` 에 `FLTSH_ID` 단위로 삭제 후 적재한다.
현재 이 저장소의 Java · React 에는 이 테이블을 읽는 코드가 없다.

- 같은 편명의 최근 4주 동요일과 작년 동월 동요일 탑승률을 가중 평균해 좌석수를 곱한다. 가중치는 합성 분산이 가장 작은 값이다.
- 편명 표본이 없거나 결과가 0명이면 작년 표본을 시간대 · 기종 · 노선(L1)부터 도착/출발 구분(L4)까지 넓혀 찾고,
  그래도 없으면 탑승률 0.85 를 쓴다.
- 좌석수가 없으면 같은 편명, 같은 기종, 전체의 과거 중앙값 순으로 대체한다. 끝까지 구하지 못한 편은 적재하지 않는다.

## 제거된 구조

전처리 비교 API의 CastConfigPreProcessDiffDto와 CastConfigPreProcessRowDto는 운영 반영으로 통합하면서 제거했다. 세트 이력 상세의 CastConfigAplySetDetailDto.groupId와 이력 테이블(현 TN_PM_SMLT_ATRB_APLCN)의 GROUP_ID도 제거됐다.

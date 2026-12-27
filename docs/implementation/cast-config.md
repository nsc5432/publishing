# Cast 설정과 전처리

Cast 설정 백엔드는 `CastConfigController` · `CastConfigServiceImpl` · `CastConfigMapper.xml` 에 있다.
데이터 모델은 `java/ddl/cast-ddl.sql` 의 `TN_PM_SMLT_FIX_ATRB_GROUP`(속성그룹=화면의 '카테고리')과
`TN_PM_SMLT_{PSG,SHOW_UP,SRVC}_ATRB` 를 따른다 — 이 세 테이블은 `FIX_ATRB_GROUP_ID` 가 PK 선두라
**카테고리가 데이터의 1차 축**이고, '기준정보'와 '테스트정보'는 서로 다른 그룹 ID 일 뿐이다.

**속성그룹 ID 중 `001` · `999` 는 예약값이고, `002~998` 은 사용자 실행 PropertySet 과 공유한다.**

| ID | 뜻 | 누가 쓰나 |
|---|---|---|
| `001` | 기준정보. CAST 가 `PS001` 로 읽어 가는 **일일 시뮬레이션의 실제 입력** | 화면에서 셀 직접 편집 불가. 운영 반영으로만 바뀐다 |
| `999` | 전처리 결과. `data-processing/run_pipeline.py` 가 주단위로 전량 교체 | 읽기전용. 화면은 비교·반영에만 쓴다 |
| `002~998` | 번호 자체에는 뜻이 없다. 그룹 행이 있으면 카테고리, 그룹 행 없이 USER_MSTR에만 있으면 사용자 실행 PropertySet이다 ([CAST 리소스 연계](cast-integration.md#리소스-번호와-propertyset)) | 카테고리 채번(`retrieveAvailableCategoryId`)은 그룹 · USER_MSTR · STNG 에 없는 가장 작은 번호를 쓴다 |

- 체크인유형도 `TN_PM_SMLT_CKNCT_TYPE_ATRB` 하나에서 관리한다. `CKNCT_TYPE_ATRB_ID` 가 카테고리
  축이며 전처리 결과는 `999`, 운영 기준정보는 `001` 이다. `_PRC` 별도 테이블은 사용하지 않는다.
- `TN_PM_SMLT_STNG.PRPT_STNG_RSRC_ID` 는 CAST 가 결과에 실어 보내는 값을 서버가 **기록만** 하는 칸이다
  (`CastApiMapper.xml#insertSimSet`). 앱에서 일일 시뮬레이션이 쓸 PropertySet 을 바꿔 지정할 수 없고,
  **`001` 의 내용을 바꾸는 길뿐이다.**
- 반영 대상 행은 카탈로그 `TN_PM_SMLT_PSG_FIX_PARA_CD.BFHD_PRCS_YN = 'Y'` 로 가른다.
  파이프라인에 태스크를 더하면 `java/ddl/2026-09-02-atrb-pre-process.sql` (2) 의 코드 목록도 함께 늘린다.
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

전처리 비교 API의 CastConfigPreProcessDiffDto와 CastConfigPreProcessRowDto는 운영 반영으로 통합하면서 제거했다. 세트 이력 상세의 CastConfigAplySetDetailDto.groupId와 이력 테이블(현 TN_PM_SMLT_ATRB_APLCN)의 GROUP_ID도 제거됐다.

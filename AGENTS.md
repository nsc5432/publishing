# AGENTS.md — PM 예측관리

인천국제공항 통합정보시스템의 여객 혼잡도 시뮬레이션 화면이다. `react/`는 Vite·React·TypeScript 빌드 대상이다. `java/`는 백엔드 참조 사본이며 전체 빌드·실DB·CAST 연계 검증은 실제 백엔드 환경에서 한다. `svgFromDesigner/`에는 디자이너 원본 SVG가 있다.

## 응답 언어 (필수)

- **사용자에게 보내는 모든 답변은 반드시 한국어로 작성한다. 영어로 답변하지 않는다.**
- 최종 답변뿐 아니라 작업 중 진행 메시지, 보고, 질문(선택지 포함), 요약에도 똑같이 적용한다.
- 사용자의 질문 언어, 참조한 코드·문서·도구 출력·시스템 메시지의 언어와 관계없이 항상 한국어로 답한다.
- 코드 식별자·파일명·제품명·명령어·오류 메시지 원문만 그대로 둔다.

## 작업 전 참조 문서

변경 전에 아래 표에서 작업 범위에 해당하는 문서의 관련 절을 읽는다. 여러 화면이나 계층에 영향을 주면 해당 행을 함께 적용한다. 큰 파일은 `rg`로 위치를 찾고 필요한 범위만 읽는다. 상세 계약이 바뀌면 해당 구현 문서도 갱신한다.

| 작업 범위 | 읽을 문서 |
|---|---|
| React 화면·라우트·권한·API 연결·공용 유틸 | [React 화면 구현](docs/implementation/frontend.md) |
| 요약보기·Prime Time·시설 카드·반응형 | [요약보기](docs/implementation/dashboard.md) |
| 맵·체크인카운터·출국장·혼잡등급 | [공용 Queue·혼잡등급·슬롯](docs/implementation/congestion.md) |
| 시설 추천 수량·혼잡해소 팝업 | [혼잡해소 시나리오](docs/implementation/queue-clearance.md) |
| 시설 대기 결과 적재·집계·조회 | [10분 대기 결과](docs/implementation/wait-results.md) |
| 사용자 시뮬레이션 조건·저장·실행·공개 조회 | [사용자 시뮬레이션](docs/implementation/user-simulation.md) |
| CAST 외부 API·발행·결과 수신·모니터링 상태 | [CAST 연계](docs/implementation/cast-integration.md) |
| 운항·체크인 배정 원천·FS/CA/SBD SQL | [CAST 운항·체크인 원천](docs/implementation/cast-source-data.md) |
| Cast 설정·카테고리·운영 반영·전처리 | [Cast 설정](docs/implementation/cast-config.md) |
| Java·MyBatis XML 수정 | [Java·MyBatis 보안](docs/implementation/java-security.md) |
| 실행 명령·검증 범위 선택 | [실행 및 검증](docs/implementation/verification.md) |

과거 계획에서 `AGENTS.md §번호`를 인용하면 [이전 절의 위치](docs/implementation/README.md)를 참고한다.

## 공통 규칙

- 리팩토링에서는 `react/src/types/api.types.ts`의 DTO 필드명, enum 문자열 값, 표준 도메인 약어를 유지한다. 기존 `className`, CSS 커스텀 프로퍼티, DOM ID, CSS와 결합된 뷰모델 값, 차트 옵션 키와 비교용 문자열도 유지한다.
- React의 DTO 변환과 날짜·숫자 표기는 `view.ts`에 모으고 기존 공용 유틸을 우선 사용한다.
- 기존 코드 주석은 사용자가 명시적으로 요청한 경우에만 삭제하거나 정리한다. 새 주석은 코드만으로 드러나지 않는 제약을 설명할 때만 짧게 쓴다.
- Playwright MCP 등 브라우저 도구로 화면을 띄워 확인하는 검증은 사용자가 화면 확인을 명시적으로 요청한 경우에만 한다.
- 검증은 아래 기준으로 변경 영향을 판단한 뒤 필요한 것만 실행한다. 상세 명령과 범위는 [실행 및 검증](docs/implementation/verification.md)을 따른다.

## 검증 선택 기준

- **파일 확장자만으로 타입 검사와 lint를 자동 실행하지 않는다.** 먼저 diff를 확인하고 타입 검사와 lint의 필요성을 각각 판단한다.
- **문서·주석·표시 문구·색상·여백 등 단순 표시 값만 바꾸면 diff와 공백 오류만 확인한다.** `.ts`·`.tsx` 안의 인라인 스타일이나 차트 색상(선·점·영역·그림자·범례 포함) 변경도 같다. 타입 검사·lint·빌드·도메인 회귀검사는 생략한다. 단, 비교용 문자열·enum·객체 키·분기 조건 등 동작이나 계약에 쓰이는 값 변경은 이 예외에 포함하지 않는다.
- **타입 검사는 타입 관계나 코드 구조가 바뀔 때 실행한다.** 타입·인터페이스·props·DTO 매핑·함수 시그니처·import/export·컴포넌트 구조 변경과 리팩토링 등이 해당한다.
- **lint는 lint 규칙에 영향을 줄 수 있는 코드 변경이 있을 때 변경 파일에만 실행한다.** 훅과 의존성 배열·변수와 함수·제어 흐름·import/export·구문 구조 변경 등이 해당한다. 타입 검사와 반드시 묶어서 실행하지 않는다.
- 도메인 동작을 바꾸면 직접 관련된 회귀검사를 추가한다. 빌드와 전체 lint는 번들링·설정·광범위한 영향 또는 사용자의 통합 검증 요청이 있을 때만 범위에 맞춰 선택한다.
- 생략한 검사가 있으면 최종 보고에 생략 이유를 짧게 적는다. 단순 표시 값 변경의 검사 생략을 위해 사용자에게 확인을 요청하지 않는다.

## Git

- 커밋 제목과 본문은 한글로 작성한다. 코드 식별자·파일명·제품명과 `feat`·`fix` 같은 유형 접두어는 원문을 유지할 수 있다.
- 사용자가 커밋·푸시를 요청하면 요청 범위의 변경을 `https://github.com/nsc5432/publishing.git`의 `main`에 일반 푸시할 수 있다. 푸시 전에 `origin` URL을 확인한다. 승인 범위는 이 목적지에 대한 일반 푸시이며 앱의 승인 정책도 적용된다.

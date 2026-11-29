# 실행 및 검증

```bash
cd react
npm run dev        # 개발 서버
npx tsc -b         # 타입체크 (빌드 산출물 없이)
npx eslint .       # lint
npm run verify:user-smlt # 목업 저장 분리·자동 저장·불변 실행 시나리오
npm run build      # tsc -b + vite build (dev 모드)
npm run build:prd  # 운영 빌드
```

- **테스트 러너 없음.** 검증은 `tsc -b` + `eslint` + 화면 육안 확인
- `tsc` 설정이 `strict` + `noUnusedLocals` + `noUnusedParameters` + `verbatimModuleSyntax` 라
  **리네임 실수는 대부분 `npx tsc -b` 가 잡아 준다.** React TypeScript 리팩토링 후 실행한다.
- 목업 토글: `.env` 의 `VITE_ENABLE_MOCK` (`true` = 목업, `false` = 실통신)
- dev 프록시: `/pm` → `http://localhost:8080` (`vite.config.ts`)
- 경로 별칭: `@/` → `react/src/` (vite.config.ts + tsconfig.app.json 양쪽에 선언)

## 변경 범위별 검증 기준

사용자가 검증 범위를 지정했다면 그 지시를 우선한다. 기본 검사와 확대 범위는 아래 표에서 고른다.

| 변경 범위 | 기본 검증 |
|---|---|
| 문서만 변경 | diff · 공백 오류 확인. 타입 검사 · lint · 빌드 · 회귀검사는 실행하지 않는다 |
| React TypeScript 코드 변경 · 리팩토링 | `npx tsc -b` + 변경한 `.ts` · `.tsx` 파일만 lint |
| CSS · SVG 등 화면 자산만 변경 | 영향받은 화면 육안 확인. TypeScript 변경이 없으면 타입 검사 · 도메인 회귀검사는 생략 |
| 도메인 동작 변경 | 해당 파일의 기본 검증 + 직접 관련된 도메인 회귀검사 |
| 공용 코드의 광범위한 변경 · 의존성 · 빌드/lint 설정 변경 | 영향 범위에 맞춰 전체 lint · 빌드 · 관련 회귀검사로 확대 |
| 최종 통합 검증 요청 | 전체 lint · 빌드 · 준비된 환경에서 실행 가능한 전체 회귀검사 |

- **lint 기본값은 변경 파일이다.** `react/`에서 `npx eslint src/경로/파일A.ts src/경로/파일B.tsx`처럼
  실제 변경한 대상 파일을 명시한다. 전체 lint(`npx eslint .` · `npm run lint`)를 매번 실행하지 않는다.
  공용 파일 하나를 고쳤다는 이유만으로 전체 검증하지 말고, 호출부와 동작 영향 범위를 먼저 판단한다.
- **빌드는 산출물 · 번들링 · 설정 확인이 필요할 때 실행한다.** 일반 코드 수정은 타입 검사를 기본으로 하고,
  `npm run build` · `build:dev` · `build:prd`를 실행할 때는 포함된 `tsc -b`로 타입 검사를 대신한다.
  빌드 전에 별도 타입 검사를 반복하거나, 같은 목적의 여러 빌드 모드를 연이어 실행하지 않는다.
- **통과한 검사는 관련 코드 · 설정 · 의존성이 바뀌지 않았다면 반복하지 않는다.** 검사 후 수정했다면
  그 수정이 영향을 주는 검사만 다시 실행한다. 서로 독립적인 검사는 병렬 실행할 수 있다.
- **실패는 이번 변경과의 관련성을 먼저 확인한다.** 이번 변경이 만든 실패는 해결하고 재검증한다.
  무관한 기존 실패는 검사명 · 실패 내용 · 관련성 판단을 보고하며, 요청 범위 밖의 수정을 임의로 진행하지 않는다.
  권한 · 도구 · 의존성 문제로 실행하지 못한 검사는 통과로 간주하지 않고 실행 불가 사유를 보고한다.

## 도메인 회귀검사 선택

| 영향받은 동작 | 실행할 검사 (`react/` 기준) |
|---|---|
| 사용자 시뮬레이션 조건 · 저장 · 실행 | `npm run verify:user-smlt` |
| 모니터링 조회 · 집계 · 상태 표시 | `npm run verify:monitoring` |
| 대시보드 요약 · 피크 · 시설 비교 | `npm run verify:dsbd` |
| 맵 · 출국장 혼잡 비교 표시 | `npm run verify:cgn` |

- 여러 도메인에 영향을 주면 관련 검사들을 함께 선택하되, 단순 문구 · 스타일 변경만으로 회귀검사를 전부 실행하지 않는다.
  검증 스크립트 자체를 변경했다면 해당 스크립트를 실행한다.
- `java/verify`는 관련 Java 계산 · 변환 로직이나 SQL을 변경했을 때만 해당 검사를 선택한다.
  실행 조건과 범위는 [java/verify/README.md](../../java/verify/README.md)를 따른다. 필요한 컴파일 클래스 · Lombok 등 환경이 없으면
  실행 불가 사유와 실제 백엔드 환경에서 필요한 확인을 보고하고, 임의의 대역 클래스로 빌드 환경을 재구성하지 않는다.
  이 검사는 저장소 전체 Java 빌드 · Oracle · CAST 통합 검증을 대신하지 않는다.

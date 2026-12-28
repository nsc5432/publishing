# Python 3.14.7 파이프라인 배포

`data-processing`과 `bdpsg-cnt-recommendation`은 DB에 연결할 때 각 모듈의 `config.py`를 읽습니다. 배포자는 서버에서 [config.py.example](config.py.example)을 실행할 모듈 폴더에 `config.py`로 복사한 뒤 아래 값을 직접 입력합니다.

| 설정 이름 | 설정값 |
| --- | --- |
| `DB_HOST` | Tibero 호스트 이름 또는 IP 주소 |
| `DB_PORT` | Tibero 접속 포트 (정수) |
| `DB_NAME` | Tibero 데이터베이스 이름 |
| `DB_USER` | 파이프라인 실행용 DB 계정 |
| `DB_PASSWORD` | DB 계정 비밀번호 |

각 모듈의 `config.py`는 Git 제외 대상입니다. 파일에는 실행 계정과 승인된 운영자만 접근할 수 있게 설정합니다. Java 래퍼로 실행해도 같은 모듈의 `config.py`를 사용합니다. 설정 파일이나 필수값이 빠지면 DB 접속 단계가 종료되며, CSV 계산 단계와 `step5_save.py --mode csv`는 DB 설정 없이 실행할 수 있습니다. JDBC 드라이버는 실행할 모듈의 `jar/tibero-jdbc-18.jar`에 배치합니다.

기존에 커밋된 값이 실제 접속에 쓰였다면 DB 비밀번호를 교체하고 새 값으로 배포 설정을 갱신합니다. 기존 값은 Git 이력이나 이전 배포본에서 확인할 수 있습니다. 승객 단계의 중간 CSV에는 승객별 식별자와 시각이 포함되므로 `data/`와 로그 폴더는 실행 계정과 승인된 운영자만 접근할 수 있게 설정합니다. `--log-dir`에는 운영자가 미리 만들어 둔 디렉터리를 전달합니다. 없는 경로를 주면 실행 전에 인자 오류로 종료합니다.

## Sparrow 예상 점검 항목

| 항목 | 적용 내용 |
| --- | --- |
| DB 접속정보 하드코딩 (CWE-798) | DB 접속정보는 배포 서버에서 직접 작성하는 `config.py`에서 읽습니다. DB 적재 SQL의 `0.0.0.0`은 등록자·수정자 주소 컬럼에 기록하는 감사용 값입니다. |
| 로그의 정보 노출 (CWE-209, CWE-532) | SQL 원문, 조회 파라미터, JDBC 오류 원문을 로그에서 제거했습니다. `--debug-fltsh-id`는 승객별 기록 대신 집계값을 출력합니다. 사전확률·입력 파일은 절대경로 대신 `폴더/파일명`으로 기록합니다. |
| 로그 줄 삽입 (CWE-117) | 콘솔과 파일에 기록하기 전에 CR과 LF를 이스케이프합니다. |
| 경로 조작 (CWE-22) | 날짜를 실제 `YYYYMMDD`로 검증합니다. `--prior`는 `YYMMDD-YYMMDD` 또는 `init-data`를 받으며, 최종 CSV 경로가 `data/` 하위인지 확인합니다. `--log-dir`은 실제 경로로 정규화한 뒤 이미 존재하는 디렉터리만 받습니다. |
| 입력값 검증 (CWE-20) | `--auto-yn`은 `Y`/`N`만 받습니다. 다른 값은 `N`으로 바꾸지 않고 인자 오류로 종료합니다. |
| 오류 상황 대응 부재 (CWE-390, CWE-396) | 서비스시간 분포 적합은 적합 실패 예외(`ValueError`, `RuntimeError`, `ArithmeticError`)만 후보 제외로 처리하고, 그 밖의 예외는 그대로 전파합니다. |
| 동적 SQL (CWE-89) | Step 5 적재문은 코드에서 지정한 테이블과 컬럼으로 구성합니다. CSV 값은 바인딩하며, `IN` 절은 입력 개수로 만든 `?`를 사용합니다. |
| DB 트랜잭션 및 리소스 정리 | 쓰기 작업 전에 JDBC 자동 커밋을 끕니다. 실패 시 롤백하고, 실행이 끝나면 커서와 연결을 닫습니다. |

### 점검 결과 설명이 필요할 수 있는 항목

| 항목 | 설명 |
| --- | --- |
| 난수 사용 (CWE-330) | `step4_calc_timeseries.py`의 `np.random.default_rng(42)`는 DG 도착시간 합성용 통계 표본이며 보안 용도가 아닙니다. 재현성을 위해 시드를 고정합니다. |
| SQL 문자열 조립 | f-string에 들어가는 테이블·컬럼 이름은 모두 모듈 상수이며, 외부 값은 `?` 바인딩으로만 전달합니다. |
| 처리되지 않은 예외의 스택 트레이스 | 진입점에서 예외를 잡지 않으므로 실패 시 stderr에 스택 트레이스가 남습니다. DB 오류는 일반 메시지로 바뀌어 접속정보가 포함되지 않습니다. cron 출력은 로그 폴더와 같은 권한으로 관리합니다. |
| `step5_save_ance_rate.py`의 DATA_PRCS_SEQ 채번 | `MAX(DATA_PRCS_SEQ) + 1` 방식이라 같은 시각에 두 번 실행하면 키가 겹칠 수 있습니다. 주 1회 단일 cron 실행을 전제로 하며, 동시 실행이 필요해지면 DB 시퀀스나 테이블 잠금으로 바꿉니다. |

Tibero 전송 암호화는 서버와 JDBC 드라이버의 배포 설정에서 확인합니다. [Tibero 연결 설정](https://docs.tibero.com/tiberostudio.en/about/database-connection/new-connection-setting-configuration)

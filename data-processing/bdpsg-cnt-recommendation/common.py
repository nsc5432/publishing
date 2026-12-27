"""파이프라인 전반에서 재사용되는 공통 유틸 함수."""

import argparse
import calendar
import os
import re
import sys
from contextlib import closing, contextmanager
from datetime import date, datetime, timezone, timedelta
from typing import Optional
import jaydebeapi
import jpype

from pipeline_config import BASE_DIR, JDBC_DRIVER_CLASS, QUERIES_DIR

# 경로는 CWD 가 아니라 이 파일 위치를 기준으로 잡는다.
MODULE_DIR = os.path.dirname(os.path.abspath(__file__))
LOGS_DIR   = os.path.join(MODULE_DIR, "logs")   # --log-dir 로 덮어쓸 수 있다 (set_log_dir)
JDBC_JAR   = os.path.join(MODULE_DIR, "jar", "tibero-jdbc-18.jar")
KST = timezone(timedelta(hours=9))


def set_log_dir(log_dir: Optional[str] = None) -> None:
    """로그 출력 폴더 지정. 미지정(None/빈 문자열)이면 기본값(스크립트 폴더의 logs/)을 유지한다.

    log() 가 호출 시점에 전역 LOGS_DIR 을 읽으므로, 진입점에서 한 번만 호출하면
    같은 프로세스 안의 모든 step 에 적용된다.
    """
    global LOGS_DIR
    if log_dir:
        LOGS_DIR = os.path.abspath(log_dir)


def _existing_log_dir(value: str) -> str:
    # 외부 입력 경로로 임의 위치에 폴더를 만들지 않도록, 운영자가 미리 만든 디렉터리만 받는다.
    path = os.path.realpath(value)
    if not os.path.isdir(path):
        raise argparse.ArgumentTypeError("로그 폴더는 이미 존재하는 디렉터리여야 합니다.")
    return path


def add_log_dir_arg(parser: argparse.ArgumentParser) -> None:
    """진입점 argparse 에 --log-dir 옵션을 추가한다."""
    parser.add_argument("--log-dir", default=None, type=_existing_log_dir,
                        help="로그 출력 폴더 (이미 존재하는 디렉터리, 미지정 시 스크립트 폴더의 logs/)")


def log(msg: str, transaction_id: str) -> None:
    now = datetime.now(KST)
    log_dir = os.path.join(LOGS_DIR, now.strftime("%Y"), now.strftime("%m"))
    os.makedirs(log_dir, exist_ok=True)
    log_line = f"[{transaction_id}] [{now.strftime('%Y-%m-%d %H:%M:%S')}] {msg}"
    log_line = log_line.replace("\r", r"\r").replace("\n", r"\n")
    sys.stdout.buffer.write((log_line + "\n").encode("utf-8"))
    sys.stdout.buffer.flush()
    with open(os.path.join(log_dir, f"{now.strftime('%Y%m%d')}.log"), "a", encoding="utf-8") as f:
        f.write(log_line + "\n")


def get_connection():
    if not os.path.isfile(os.path.join(MODULE_DIR, "config.py")):
        raise RuntimeError("모듈에 Tibero DB 접속 설정 파일 config.py를 배치하세요.")
    try:
        from config import DB_HOST, DB_NAME, DB_PASSWORD, DB_PORT, DB_USER
    except (ImportError, SyntaxError):
        raise RuntimeError("모듈의 config.py에 Tibero DB 접속 설정을 작성하세요.") from None

    if not all((DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD)):
        raise RuntimeError("config.py의 DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD를 입력하세요.")
    if not os.path.isfile(JDBC_JAR):
        raise FileNotFoundError("모듈의 jar/tibero-jdbc-18.jar에 Tibero JDBC 드라이버를 배치하세요.")

    try:
        return jaydebeapi.connect(
            JDBC_DRIVER_CLASS,
            f"jdbc:tibero:thin:@{DB_HOST}:{DB_PORT}:{DB_NAME}",
            [DB_USER, DB_PASSWORD],
            JDBC_JAR,
        )
    except Exception:
        # JDBC와 JVM 초기화 예외 메시지에 연결 정보가 포함될 수 있다.
        raise RuntimeError("Tibero DB 연결에 실패했습니다. 접속 설정과 JDBC 드라이버를 확인하세요.") from None


@contextmanager
def database_connection(*, write: bool = False):
    try:
        with closing(get_connection()) as conn:
            if write:
                conn.jconn.setAutoCommit(False)
            try:
                yield conn
                if write:
                    conn.commit()
            except BaseException:
                if write:
                    try:
                        conn.rollback()
                    except (jaydebeapi.Error, jpype.JException):
                        raise RuntimeError("Tibero DB 변경 사항을 롤백하지 못했습니다.") from None
                raise
    except (jaydebeapi.Error, jpype.JException):
        raise RuntimeError("Tibero DB 작업에 실패했습니다.") from None


def validate_date(value: str) -> str:
    message = "날짜를 유효한 YYYYMMDD 형식으로 입력하세요."
    if not re.fullmatch(r"[0-9]{8}", value):
        raise ValueError(message)
    try:
        date.fromisoformat(value)
    except ValueError:
        raise ValueError(message) from None
    return value


def load_sql_template(filename: str) -> str:
    path = os.path.join(MODULE_DIR, QUERIES_DIR, filename)
    with open(path, encoding="utf-8") as f:
        return f.read()


def get_data_dir(date_str: str) -> str:
    """YYYYMMDD → data/YYYYMMDD/ 경로"""
    return os.path.join(BASE_DIR, validate_date(date_str))


def get_recent_4w_dates(target: date) -> list:
    """target -7, -14, -21, -28일 목록 (최근 4주 동요일)"""
    return [target - timedelta(days=7 * i) for i in range(1, 5)]


def get_last_year_same_month_weekday_dates(target: date) -> list:
    """작년 동월에서 target과 동요일인 날짜 전체 목록 (4~5개)"""
    weekday = target.weekday()
    ly_year = target.year - 1
    month = target.month
    first_day = date(ly_year, month, 1)
    last_day = date(ly_year, month, calendar.monthrange(ly_year, month)[1])
    days_to_first = (weekday - first_day.weekday()) % 7
    first_occ = first_day + timedelta(days=days_to_first)
    result = []
    d = first_occ
    while d <= last_day:
        result.append(d)
        d += timedelta(days=7)
    return result

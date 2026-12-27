"""파이프라인 전반에서 재사용되는 공통 유틸 함수."""

import argparse
import os
import re
from contextlib import closing, contextmanager
from datetime import date, datetime, timezone, timedelta
from pathlib import Path
from typing import Optional

import jaydebeapi
import jpype
import numpy as np
import pandas as pd

from pipeline_config import BASE_DIR, JDBC_DRIVER_CLASS, QUERIES_DIR

# 경로는 CWD 가 아니라 이 파일 위치를 기준으로 잡는다.
MODULE_DIR = os.path.dirname(os.path.abspath(__file__))
LOGS_DIR   = os.path.join(MODULE_DIR, "logs")   # --log-dir 로 덮어쓸 수 있다 (set_log_dir)
JDBC_JAR   = os.path.join(MODULE_DIR, "jar", "tibero-jdbc-18.jar")
KST = timezone(timedelta(hours=9))  # 한국 표준시(UTC+9, DST 없음)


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
    import sys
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


def get_period_dir(start_date: str, end_date: str) -> str:
    start = validate_date(start_date)
    end = validate_date(end_date)
    if start > end:
        raise ValueError("수집 시작일은 종료일보다 늦을 수 없습니다.")
    return os.path.join(BASE_DIR, f"{start[2:]}-{end[2:]}")


def validate_prior_folder(folder: str) -> str:
    if folder != "init-data" and not re.fullmatch(r"[0-9]{6}-[0-9]{6}", folder):
        raise ValueError("사전확률 폴더는 YYMMDD-YYMMDD 또는 init-data 형식이어야 합니다.")
    return folder


def get_prior_path(folder: str, filename: str) -> Path:
    base = Path(BASE_DIR).resolve()
    path = (base / validate_prior_folder(folder) / filename).resolve()
    if not path.is_relative_to(base):
        raise ValueError("사전확률 파일은 데이터 디렉터리 안에 있어야 합니다.")
    return path


def load_sql_template(filename: str) -> str:
    path = os.path.join(MODULE_DIR, QUERIES_DIR, filename)
    with open(path, encoding="utf-8") as f:
        return f.read()


def to_timestamp(ymd: str, hm: str) -> pd.Timestamp:
    return pd.Timestamp(datetime.strptime(ymd + hm, "%Y%m%d%H%M"))


def parse_passenger_datetime(df: pd.DataFrame) -> pd.DataFrame:
    """승객 DataFrame의 YMD+HM 컬럼을 DATETIME 컬럼으로 변환 (in-place)."""
    # pandas 3에서도 결측값을 문자열로 변환해 기존 파싱 오류 동작을 유지한다.
    clean_ymd = df["YMD"].astype(object).map(str).str[:10].str.replace("-", "", regex=False)
    clean_hm = df["HM"].map(str)
    df["DATETIME"] = pd.to_datetime(clean_ymd + clean_hm, format="%Y%m%d%H%M")
    return df


def calculate_posterior(
    prior: np.ndarray,
    likelihood: np.ndarray,
    observation_weight: float,
) -> np.ndarray:
    """베이지안 업데이트: posterior = prior * (1 - weight) + likelihood * weight"""
    if len(prior) != len(likelihood):
        raise ValueError("prior와 likelihood 배열 길이가 다릅니다.")
    return prior * (1.0 - observation_weight) + likelihood * observation_weight


def round_and_normalize(dist: np.ndarray, decimals: int = 4) -> np.ndarray:
    """소수점 4자리 반올림 후 합계가 정확히 1이 되도록 최댓값 bin에 오차 보정"""
    rounded = np.round(dist, decimals)
    error   = round(1.0 - float(np.round(rounded.sum(), decimals)), decimals)
    if error != 0.0:
        max_idx = int(np.argmax(rounded))
        rounded[max_idx] = round(float(rounded[max_idx]) + error, decimals)
    return rounded


def compute_delta_bin_counts(
    delta_minutes: pd.Series,
    bin_edges: list[int],
) -> np.ndarray:
    """분 단위 시간 차이의 bin별 승객수. 구간은 [하한, 상한) 이며 NaN·하한 미만·상한 이상은 제외한다."""
    num_bins = len(bin_edges) - 1
    deltas = pd.Series(delta_minutes, dtype=float)
    valid = deltas[(deltas >= bin_edges[0]) & (deltas < bin_edges[-1])]

    if valid.empty:
        return np.zeros(num_bins)

    # np.digitize: 각 값이 몇 번째 구간에 속하는지 반환
    bin_idx = np.digitize(valid.values, bin_edges) - 1
    return np.bincount(bin_idx, minlength=num_bins).astype(float)


def compute_bin_counts(
    std_dt: pd.Timestamp,
    passenger_times: pd.Series,
    bin_edges: list[int],
) -> np.ndarray:
    """출발예정시간 기준 승객 태깅시간의 bin별 승객수"""
    if passenger_times.empty:
        return np.zeros(len(bin_edges) - 1)
    return compute_delta_bin_counts((std_dt - passenger_times).dt.total_seconds() / 60, bin_edges)


def compute_prior_counts(prior: np.ndarray, n_ref: int, ratio: float) -> np.ndarray:
    """사전확률 분포를 가상 관측 인원수로 변환."""
    return prior * (n_ref * ratio)


def aggregate_posterior_rate(entries: list[tuple]) -> np.ndarray:
    """모든 운항편의 (prior_counts + current_counts) 합산 후 정규화."""
    pooled = sum(prior_counts + current_counts for _, prior_counts, current_counts in entries)
    return round_and_normalize(pooled / pooled.sum())

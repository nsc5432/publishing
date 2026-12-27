"""
4단계: 시계열 분포 산출 (GEN / CK / DG / BG 공통 템플릿)
- 분포 기준(TIME_BASIS): GEN = CK − delta, CK = DG − delta, DG·BG = 출발예정시각(STD) − delta
  GEN·CK 는 동일 승객의 다음 시설 시각과의 차이, DG·BG 는 운항편 출발예정시각과의 차이를 집계한다.
- 테스트 실행: python step4_calc_timeseries.py --start 20260212 --end 20260218 --prior 260205-260211
- 테스트 실행: python step4_calc_timeseries.py --start 20260212 --end 20260218 --prior 260205-260211 --debug-fltsh-id 9999021600000000106127
"""
import argparse
import os
import uuid
from dataclasses import dataclass
import numpy as np
import pandas as pd
from common import (
    add_log_dir_arg, aggregate_posterior_rate, compute_bin_counts, compute_delta_bin_counts,
    compute_prior_counts, get_period_dir, get_prior_path, log, parse_passenger_datetime,
    set_log_dir, to_timestamp,
)

BIN_EDGES = list(range(0, 310, 10)) # [0, 10, ..., 300] — 31개 경계 → 30 bins
BIN_LABELS = [f"-{(i + 1) * 10}분" for i in range(30)] # "-10분" ~ "-300분"
PRIOR_PAX_RATIO = 0.8   # 실 승객 N명당 사전확률에 할당할 가상 승객 비율 (N x ratio = 가상 승객 수)
PERIODS = ["P1", "P2", "P3", "P4", "P5"]
CK_MEASUREMENT_OFFSET_SEC = 466  # CK 태깅은 체크인 완료보다 466초 앞서 기록됨
GEN_SHIFT_SEC: dict[str, int] = {  # 피크/비피크별 발생시각 추정 추가 역방향 shift
    "P1": 900,   # 비피크: 15분
    "P2": 1800,  # 피크:   30분
    "P3": 1800,
    "P4": 1800,
    "P5": 900,   # 비피크: 15분
}
# TIME_BASIS 컬럼 도입 전 산출물은 모두 출발예정시각 기준이다.
# 컬럼이 없는 구버전 GEN·CK prior 는 이 값으로 읽혀 기준 불일치로 걸러진다.
TIME_BASIS_IF_MISSING = "STD"
PASSENGER_KEY = ["FLTSH_ID", "CHKN_SN"]

@dataclass
class FacilityConfig:
    code: str # "GEN", "CK", "DG", "BG"
    label: str
    time_basis: str  # delta 의 기준 시각. 기준이 다른 prior 와는 혼합하지 않는다
    terminals: list[str] | None = None  # None → 터미널 분리 없음


FACILITIES = [
    FacilityConfig("GEN", "발생시각", time_basis="CK", terminals=["T1", "T2"]),
    FacilityConfig("CK", "체크인카운터", time_basis="DG", terminals=["T1", "T2"]),
    FacilityConfig("DG", "출국장", time_basis="STD", terminals=["T1", "T2"]),
    FacilityConfig("BG", "보딩게이트", time_basis="STD"),
]


def _time_basis_of(df: pd.DataFrame) -> str:
    if "TIME_BASIS" not in df.columns:
        return TIME_BASIS_IF_MISSING
    return "/".join(sorted(df["TIME_BASIS"].dropna().astype(str).unique()))


def _posterior_by_period(df: pd.DataFrame) -> dict[str, np.ndarray]:
    return {
        period: df.loc[df["PERIOD"] == period].sort_values("BIN_INDEX")["POSTERIOR"].to_numpy()
        for period in PERIODS
    } # {"P1": array[30], "P2": array[30], ..., "P5": array[30]}


def load_posterior_by_period(
    prior_folder: str,
    filename: str,
    time_basis: str,
    log_prefix: str,
    transaction_id: str,
) -> dict[str, np.ndarray]:
    """--prior 기간 결과를 우선 쓰고, 파일이 없거나 TIME_BASIS 가 다르면 init-data 로 대체한다."""
    path = get_prior_path(prior_folder, filename)
    if os.path.exists(path):
        df = pd.read_csv(path)
        basis = _time_basis_of(df)
        if basis == time_basis:
            return _posterior_by_period(df)
        log(f"{log_prefix} 사전확률 시간 기준 불일치(파일 기준={basis}, 산출 기준={time_basis})", transaction_id)
    else:
        log(f"{log_prefix} 사전확률 파일 없음: {prior_folder}/{filename}", transaction_id)

    fallback_path = get_prior_path("init-data", filename)
    if not os.path.exists(fallback_path):
        raise FileNotFoundError(f"초기 분포 파일 없음: init-data/{filename}")
    log(f"{log_prefix} 초기 분포 사용: init-data/{filename}", transaction_id)
    df = pd.read_csv(fallback_path)
    basis = _time_basis_of(df)
    if basis != time_basis:
        # 초기 분포까지 기준이 다르면 구 기준 분포가 섞이므로 진행하지 않는다
        raise ValueError(f"초기 분포 시간 기준 불일치: init-data/{filename} (파일 기준={basis}, 산출 기준={time_basis})")
    return _posterior_by_period(df)


def _in_bin_range(delta_min: pd.Series) -> pd.Series:
    return delta_min[(delta_min >= BIN_EDGES[0]) & (delta_min < BIN_EDGES[-1])]


def build_flight_transit_params(
    sampled: pd.DataFrame,
    ck_pax: pd.DataFrame,
    dg_pax: pd.DataFrame
) -> "dict[str, tuple[float, float] | None]":
    # 운항편(FLTSH_ID)별로 CK -> DG 이동시간의 IQR 필터(Q1 - (1.5xIQR) ~ Q3 + (1.5xIQR)) 적용 후 정규분포 파라미터(mean, std) 산출
    # 체크인카운터 ~ 출국장 사이의 이동에 대한 데이터는 대체로 평균대비 오른쪽 꼬리가 긴 형태의 데이터가 많기 때문에 IQR 방식으로 필터링이 적합하다
    flight_transits: dict[str, list[float]] = {}

    for _, row in sampled.iterrows():
        fltsh_id = row["FLTSH_ID"]

        ck_flight = ck_pax[ck_pax["FLTSH_ID"] == fltsh_id]
        dg_flight = dg_pax[dg_pax["FLTSH_ID"] == fltsh_id]

        if ck_flight.empty or dg_flight.empty:
            continue

        merged = ck_flight[["CHKN_SN", "DATETIME"]].merge(dg_flight[["CHKN_SN", "DATETIME"]], on="CHKN_SN", suffixes=("_ck", "_dg"))
        transit_min = (merged["DATETIME_dg"] - merged["DATETIME_ck"]).dt.total_seconds() / 60
        valid = transit_min[(transit_min > 0) & (transit_min < 300)]
        flight_transits.setdefault(fltsh_id, []).extend(valid.tolist())

    result: "dict[str, tuple[float, float] | None]" = {}
    for fltsh_id, transits in flight_transits.items():
        if not transits:
            result[fltsh_id] = None
            continue
        t_arr = np.array(transits)
        q1, q3 = np.percentile(t_arr, [25, 75])
        iqr = q3 - q1
        filtered = t_arr[(t_arr >= q1 - 1.5 * iqr) & (t_arr <= q3 + 1.5 * iqr)]
        if filtered.size == 0:
            filtered = t_arr
        mean = float(filtered.mean())
        std = max(float(filtered.std()), 1.0)
        result[fltsh_id] = (mean, std)
    return result


def synthesize_bin_counts_from_shift(
    std_dt: pd.Timestamp,
    source_pax: pd.DataFrame,
    transit_mean: float,
    transit_std: float
) -> np.ndarray:
    """source 시설 승객에 정규분포 이동시간 shift 적용 → 합성 도착 시간의 bin별 raw count."""
    rng = np.random.default_rng(42)
    n = len(source_pax)
    shifts = np.clip(rng.normal(transit_mean, transit_std, n), 0, 300)
    synthetic_dt = pd.to_datetime(source_pax["DATETIME"].values) + pd.to_timedelta(shifts, unit="m")
    return compute_bin_counts(std_dt, pd.Series(synthetic_dt), BIN_EDGES)



def collect_bg_pseudocount_entries(
    sampled: pd.DataFrame,
    passengers: pd.DataFrame,
    priors: dict[str, np.ndarray],
) -> "dict[str, list[tuple[str, np.ndarray, np.ndarray]]]":
    """
    BG 운항편별 pseudo-count 쌍(prior_counts, current_counts) 수집.
      - prior_counts  : prior_dist x (n_pax x PRIOR_PAX_RATIO) — 가상 관측 인원
      - current_counts: 출발예정시각 − 승객 태깅시간의 bin별 raw counts
    반환: {period: [(FLTSH_ID, prior_counts[30], current_counts[30]), ...]}
    """
    result: "dict[str, list[tuple[str, np.ndarray, np.ndarray]]]" = {p: [] for p in PERIODS}

    for _, row in sampled.iterrows():
        period = row["P_TIME_SECTION"]
        fltsh_id = row["FLTSH_ID"]

        pax_times = passengers.loc[passengers["FLTSH_ID"] == fltsh_id, "DATETIME"]
        n_pax = len(pax_times)
        if n_pax == 0:
            continue

        std_dt = to_timestamp(row["GD_SE_YMD"], row["PREDC_HM"])
        prior_counts = compute_prior_counts(priors[period], n_pax, PRIOR_PAX_RATIO)
        current_counts = compute_bin_counts(std_dt, pax_times, BIN_EDGES)

        result[period].append((fltsh_id, prior_counts, current_counts))
    return result


def collect_gen_pseudocount_entries(
    sampled: pd.DataFrame,
    ck_pax: pd.DataFrame,
    priors: dict[str, np.ndarray],
) -> "dict[str, list[tuple[str, np.ndarray, np.ndarray]]]":
    """
    발생시각 pseudo-count 쌍 수집.
      - GEN 시각 = 보정 CK 시각 − period별 GEN_SHIFT_SEC, 승객별 (보정 CK − GEN) 을 집계
      - prior 가상 인원은 bin 범위 안에 든 유효 인원 기준
      - 반환: {period: [(FLTSH_ID, prior_counts[30], current_counts[30]), ...]}
    """
    result: "dict[str, list[tuple[str, np.ndarray, np.ndarray]]]" = {p: [] for p in PERIODS}

    for _, row in sampled.iterrows():
        period = row["P_TIME_SECTION"]
        fltsh_id = row["FLTSH_ID"]

        ck_times = ck_pax.loc[ck_pax["FLTSH_ID"] == fltsh_id, "DATETIME"]
        gen_times = ck_times - pd.Timedelta(seconds=GEN_SHIFT_SEC[period])
        deltas = _in_bin_range((ck_times - gen_times).dt.total_seconds() / 60)
        n_valid = len(deltas)
        if n_valid == 0:
            continue

        prior_counts = compute_prior_counts(priors[period], n_valid, PRIOR_PAX_RATIO)
        current_counts = compute_delta_bin_counts(deltas, BIN_EDGES)

        result[period].append((fltsh_id, prior_counts, current_counts))
    return result


def build_ck_dg_deltas(ck_pax: pd.DataFrame, dg_pax: pd.DataFrame) -> pd.DataFrame:
    """
    동일 승객(FLTSH_ID + CHKN_SN)의 실제 DG − 보정 CK 시간 차이(분).
    키별로 가장 이른 태깅 1건만 남겨 다대다 결합으로 인원이 불어나지 않게 한다.
    반환 컬럼: FLTSH_ID, CHKN_SN, DELTA_MIN (음수·범위 밖 값 포함, 제외는 호출 측에서)
    """
    def first_tag(pax: pd.DataFrame) -> pd.DataFrame:
        valid = pax.dropna(subset=PASSENGER_KEY + ["DATETIME"])
        return valid.groupby(PASSENGER_KEY, as_index=False)["DATETIME"].min()

    merged = first_tag(ck_pax).merge(first_tag(dg_pax), on=PASSENGER_KEY, suffixes=("_CK", "_DG"))
    merged["DELTA_MIN"] = (merged["DATETIME_DG"] - merged["DATETIME_CK"]).dt.total_seconds() / 60
    return merged[PASSENGER_KEY + ["DELTA_MIN"]]


def collect_ck_pseudocount_entries(
    sampled: pd.DataFrame,
    deltas: pd.DataFrame,
    priors: dict[str, np.ndarray],
) -> "dict[str, list[tuple[str, np.ndarray, np.ndarray]]]":
    """
    체크인카운터 pseudo-count 쌍 수집.
      - current_counts: build_ck_dg_deltas 의 DELTA_MIN 중 bin 범위 안 값의 bin별 counts
      - prior 가상 인원은 bin 범위 안에 든 유효 매칭 인원 기준
      - 반환: {period: [(FLTSH_ID, prior_counts[30], current_counts[30]), ...]}
    """
    result: "dict[str, list[tuple[str, np.ndarray, np.ndarray]]]" = {p: [] for p in PERIODS}

    for _, row in sampled.iterrows():
        period = row["P_TIME_SECTION"]
        fltsh_id = row["FLTSH_ID"]

        flight_deltas = _in_bin_range(deltas.loc[deltas["FLTSH_ID"] == fltsh_id, "DELTA_MIN"])
        n_valid = len(flight_deltas)
        if n_valid == 0:
            continue

        prior_counts = compute_prior_counts(priors[period], n_valid, PRIOR_PAX_RATIO)
        current_counts = compute_delta_bin_counts(flight_deltas, BIN_EDGES)

        result[period].append((fltsh_id, prior_counts, current_counts))
    return result


def collect_dg_pseudocount_entries(
    sampled: pd.DataFrame,
    ck_pax: pd.DataFrame,
    dg_pax: pd.DataFrame,
    priors: dict[str, np.ndarray],
    debug_fltsh_id: str | None = None,
) -> "dict[str, list[tuple[str, np.ndarray, np.ndarray]]]":
    """
    운항편별 pseudo-count 쌍(prior_counts, current_counts) 수집.
      - prior_counts  : prior_dist x (n_ck x PRIOR_PAX_RATIO) — 가상 관측 인원
      - current_counts: CK 승객에 CK→DG 이동시간 shift 적용한 합성 DG 도착 bin counts
    반환: {period: [(FLTSH_ID, prior_counts[30], current_counts[30]), ...]}
    """
    flight_params = build_flight_transit_params(sampled, ck_pax, dg_pax)
    result: "dict[str, list[tuple[str, np.ndarray, np.ndarray]]]" = {p: [] for p in PERIODS}

    for _, row in sampled.iterrows():
        period = row["P_TIME_SECTION"]
        fltsh_id = row["FLTSH_ID"]

        ck_flight = ck_pax[ck_pax["FLTSH_ID"] == fltsh_id]
        n_ck = len(ck_flight)
        params = flight_params.get(fltsh_id)

        if n_ck == 0 or params is None:
            continue

        std_dt = to_timestamp(row["GD_SE_YMD"], row["PREDC_HM"])
        prior_counts = compute_prior_counts(priors[period], n_ck, PRIOR_PAX_RATIO)
        mean, std = params
        current_counts = synthesize_bin_counts_from_shift(std_dt, ck_flight, mean, std)

        if debug_fltsh_id and str(fltsh_id) == str(debug_fltsh_id):
            print(f"[SHIFT DEBUG] Period={period!r}, CK {n_ck}건, 평균 이동시간 {mean:.1f}분, 표준편차 {std:.1f}분")

        result[period].append((fltsh_id, prior_counts, current_counts))
    return result


def _read_passengers(period_dir: str, code: str, terminal: str | None = None) -> "pd.DataFrame | None":
    path = os.path.join(period_dir, f"step3-{code}-passengers.csv")
    if not os.path.exists(path):
        return None
    pax = parse_passenger_datetime(pd.read_csv(path, dtype=str))
    if terminal and "TMNL_ID" in pax.columns:
        pax = pax[pax["TMNL_ID"] == terminal].copy()
    return pax


def _log_ck_dg_match(ck_pax: pd.DataFrame, deltas: pd.DataFrame, log_prefix: str, transaction_id: str) -> None:
    n_ck = len(ck_pax.dropna(subset=PASSENGER_KEY).drop_duplicates(subset=PASSENGER_KEY))
    delta_min = deltas["DELTA_MIN"]
    n_negative = int((delta_min < BIN_EDGES[0]).sum())
    n_over = int((delta_min >= BIN_EDGES[-1]).sum())
    log(
        f"{log_prefix} CK 승객 {n_ck}명 중 DG 매칭 {len(deltas)}명 "
        f"(미매칭 {n_ck - len(deltas)}명 / 음수 제외 {n_negative}명 / {BIN_EDGES[-1]}분 이상 제외 {n_over}명)",
        transaction_id,
    )


def process_facility(
    facility: FacilityConfig,
    period_dir: str,
    sampled: pd.DataFrame,
    prior_folder: str,
    transaction_id: str,
    terminal: str | None = None,
    debug_fltsh_id: str | None = None,
) -> None:
    """시설물 하나의 Rate 산출 템플릿. GEN / CK / DG / BG 모두 이 함수로 처리."""
    log(f"사전확률 가상 승객 비율(PRIOR_PAX_RATIO): {PRIOR_PAX_RATIO:.2f}", transaction_id)
    code = facility.code.lower()
    terminal_suffix = f"-{terminal.lower()}" if terminal else ""
    log_prefix = f"[4단계 / {facility.label}({facility.code}){terminal_suffix}]"
    prior_file = f"step4-{code}{terminal_suffix}-rate.csv"
    prior_by_period = load_posterior_by_period(prior_folder, prior_file, facility.time_basis, log_prefix, transaction_id)

    if facility.code == "DG":
        # DG 합성은 원본 CK 시각 기준이다. GEN·CK 경로의 466초 보정 CK 를 넘기면 DG 결과가 바뀐다
        ck_raw = _read_passengers(period_dir, "ck", terminal)
        dg_raw = _read_passengers(period_dir, "dg")
        if ck_raw is None or dg_raw is None:
            log(f"{log_prefix} step3-ck/dg-passengers.csv 없음 - 스킵", transaction_id)
            return
        prior_current_counts = collect_dg_pseudocount_entries(sampled, ck_raw, dg_raw, prior_by_period, debug_fltsh_id)
    elif facility.code in ("GEN", "CK"):
        ck_pax = _read_passengers(period_dir, "ck", terminal)
        if ck_pax is None:
            log(f"{log_prefix} CK 파일 없음 - 스킵", transaction_id)
            return
        ck_pax["DATETIME"] -= pd.Timedelta(seconds=CK_MEASUREMENT_OFFSET_SEC)
        if facility.code == "GEN":
            prior_current_counts = collect_gen_pseudocount_entries(sampled, ck_pax, prior_by_period)
        else:
            dg_pax = _read_passengers(period_dir, "dg")
            if dg_pax is None:
                log(f"{log_prefix} step3-dg-passengers.csv 없음 - 스킵", transaction_id)
                return
            deltas = build_ck_dg_deltas(ck_pax, dg_pax)
            _log_ck_dg_match(ck_pax, deltas, log_prefix, transaction_id)
            prior_current_counts = collect_ck_pseudocount_entries(sampled, deltas, prior_by_period)
    else:  # BG
        bg_pax = _read_passengers(period_dir, code, terminal)
        if bg_pax is None:
            log(f"{log_prefix} step3 파일 없음 - 스킵: step3-{code}-passengers.csv", transaction_id)
            return
        prior_current_counts = collect_bg_pseudocount_entries(sampled, bg_pax, prior_by_period)

    log(f"{log_prefix} Rate 산출 시작 / {len(sampled)}편 대상", transaction_id)
    records = []
    for period in PERIODS:
        prior = prior_by_period[period]
        entries = prior_current_counts[period]
        posterior_rate = aggregate_posterior_rate(entries) if entries else prior
        log(f"[{period}] 기여 운항편: {len(entries)}개", transaction_id)
        for i, label in enumerate(BIN_LABELS):
            records.append({
                "PERIOD":     period,
                "BIN_INDEX":  i,
                "BIN_LABEL":  label,
                "PRIOR":      round(float(prior[i]), 4),
                "POSTERIOR":  float(posterior_rate[i]),
                "TIME_BASIS": facility.time_basis,
            })

    output_path = os.path.join(period_dir, f"step4-{code}{terminal_suffix}-rate.csv")
    pd.DataFrame(records).to_csv(output_path, index=False, encoding="utf-8-sig")
    log(f"완료: {output_path}", transaction_id)


def run(output_dir: str, prior_folder: str, transaction_id: str, debug_fltsh_id: str | None = None) -> None:
    sampled = pd.read_csv(os.path.join(output_dir, "step2-flights-sampled.csv"), dtype=str)

    for facility in FACILITIES:
        if facility.terminals:
            for terminal in facility.terminals:
                process_facility(facility, output_dir, sampled, prior_folder, transaction_id, terminal, debug_fltsh_id)
        else:
            process_facility(facility, output_dir, sampled, prior_folder, transaction_id, debug_fltsh_id=debug_fltsh_id)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--start", required=True, help="수집 시작일 (YYYYMMDD)")
    parser.add_argument("--end", required=True, help="수집 종료일 (YYYYMMDD)")
    parser.add_argument("--prior", required=True, help="사전확률 폴더명 (YYMMDD-YYMMDD)")
    parser.add_argument("--debug-fltsh-id", default=None, help="DG shift 디버그 출력할 FLTSH_ID")
    add_log_dir_arg(parser)
    args = parser.parse_args()
    set_log_dir(args.log_dir)

    transaction_id = str(uuid.uuid4())[:8]
    output_dir = get_period_dir(args.start, args.end)
    run(output_dir, args.prior, transaction_id, args.debug_fltsh_id)

if __name__ == "__main__":
    main()

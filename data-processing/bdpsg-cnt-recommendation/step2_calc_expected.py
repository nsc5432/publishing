"""
Step 2: 예상 탑승객 수(EST_BDPSG_CNT) 산출
"""
import os
import pandas as pd
import numpy as np
from common import log, get_data_dir
import statistics
from scipy import stats

KEY_COLS = ["ARR_DEP_SE_CD", "DDLN_FLTNM"]
CONFIDENCE = 0.95

# 편명 매칭 실패 시 사용할 폴백 그룹 키 (좁은 조건 → 넓은 조건 순, 첫 매칭 단계 채택)
FALLBACK_LEVELS = [
    ("L1", ["ARR_DEP_SE_CD", "TMNL_SE_CD", "P_TIME", "ARCFT_TYPE_CD", "CON_SE_CD"]),  # 시간대+등급+노선
    ("L2", ["ARR_DEP_SE_CD", "TMNL_SE_CD", "P_TIME", "ARCFT_TYPE_CD"]),               # 시간대+등급
    ("L3", ["ARR_DEP_SE_CD", "TMNL_SE_CD", "P_TIME"]),                                # 시간대
    ("L4", ["ARR_DEP_SE_CD"]),                                                        # 최종 안전망 (P_TIME 결측 대비)
]
FALLBACK_KEY_COLS = ["ARR_DEP_SE_CD", "TMNL_SE_CD", "P_TIME", "ARCFT_TYPE_CD", "CON_SE_CD"]

# 좌석수(ARCFT_STGCP) 결측 시 과거 데이터에서 대체값을 찾을 그룹 키 (좁은 조건 → 넓은 조건)
SEAT_FALLBACK_LEVELS = [
    ("FLTNM", ["ARR_DEP_SE_CD", "DDLN_FLTNM"]),  # 동일 편명은 통상 동일 기재로 운항
    ("TYPE", ["ARCFT_TYPE_CD"]),                 # 좌석수는 기종의 물리적 속성
]

# 폴백 사다리까지 유효 표본을 못 찾았을 때 쓰는 최종 안전망 탑승률.
# 운항한 여객기의 탑승객 0명은 실적이 아니라 미집계로 보고 표본에서 제외하는데,
# 그 결과 표본이 하나도 안 남는 편이 생길 수 있어 산출 자체가 끊기는 것을 막는다.
DEFAULT_LOAD_FACTOR = 0.85

def _combined_variance(w, var_ly: float, var_rw: float):
    return w ** 2 * var_ly + (1 - w) ** 2 * var_rw

def _find_optimal_w(var_rw: float, var_ly: float) -> float:
    if var_rw == 0 or var_ly == 0:
        return 0.5
    w_vals = np.linspace(0, 1, 100)
    variances = _combined_variance(w_vals, var_ly, var_rw)
    return float(w_vals[np.argmin(variances)])

def _calculate_t_critical(df: int):
    return float(stats.t.ppf((1 + CONFIDENCE) / 2, df=df))

def _calc_est(rw_vals: list, ly_vals: list, arcft_stgcp: int) -> tuple[float, float, float, float, float] | None:
    # (est_rate, std, w, se, df) 반환. std는 표준편차, w는 LAST YEAR 최적 가중치
    n_rw = len(rw_vals)
    n_ly = len(ly_vals)
    n = n_rw + n_ly
    df = n - 1 # 자유도
    t_critical = 1 if df == 0 else _calculate_t_critical(df)

    if n_rw == 0 and n_ly == 0:
        return None

    if n_rw > 0 and n_ly == 0:
        std = float(np.std(rw_vals))
        return float(np.mean(rw_vals)), std, 0.0, t_critical, n

    if n_ly > 0 and n_rw == 0:
        std = float(np.std(ly_vals))
        return float(np.mean(ly_vals)), std, 1.0, t_critical, n

    mean_rw = np.mean(rw_vals)

    if len(rw_vals) < 2:
        var_rw = 0
    else:
        var_rw = statistics.variance(rw_vals) # 표본분산으로 구하는게 맞음 (모분산 X)

    mean_ly = np.mean(ly_vals)

    if len(ly_vals) < 2:
        var_ly = 0
    else:
        var_ly = statistics.variance(ly_vals) # 표본분산으로 구하는게 맞음 (모분산 X)

    # 합성 분산을 최소화하는 w 계산
    w = _find_optimal_w(float(var_rw), float(var_ly))

    # 가중 평균: LAST_YEAR 비중 w, RECENT_4W 비중 (1-w)
    est_rate = w * mean_ly + (1 - w) * mean_rw
    std = float(np.sqrt(_combined_variance(w, var_ly, var_rw)))

    return est_rate, std, w, t_critical, n


def _build_seat_lookups(hist_df: pd.DataFrame):
    # (레벨, 키컬럼, {키: 좌석수}) 목록과 전체 중앙값을 반환.
    # 평균이 아닌 중앙값을 쓰는 이유: 같은 편명·기종에도 기재 변경(equipment swap)이 섞이는데
    # 중앙값은 소수의 이형 기재에 대표값이 끌려가지 않는다.
    valid = hist_df[hist_df["ARCFT_STGCP"] > 0]
    if len(valid) == 0:
        return [(level, cols, {}) for level, cols in SEAT_FALLBACK_LEVELS], None

    lookups = [
        (level, cols, valid.groupby(cols)["ARCFT_STGCP"].median().to_dict())
        for level, cols in SEAT_FALLBACK_LEVELS
    ]
    return lookups, float(valid["ARCFT_STGCP"].median())


def _resolve_seats(row, seat_lookups: list, overall_seats) -> pd.Series:
    seats = pd.to_numeric(row["ARCFT_STGCP"], errors="coerce")
    if pd.notna(seats) and seats > 0:
        return pd.Series({"ARCFT_STGCP_USED": float(seats), "SEAT_MTHD_CD": "GD"})

    for level, cols, lookup in seat_lookups:
        key = tuple(row[c] for c in cols)
        # run() 이 폴백 키 결측을 ""로 채우므로 조회표에도 "" 그룹이 실재한다.
        # 가드가 없으면 "기종 미상 편들의 좌석수 중앙값"이 조용히 채택된다.
        if any(pd.isna(k) or k == "" for k in key):
            continue
        key = key[0] if len(cols) == 1 else key  # groupby 단일 키는 스칼라로 인덱싱됨
        value = lookup.get(key)
        if value is not None and pd.notna(value) and value > 0:
            return pd.Series({"ARCFT_STGCP_USED": float(value), "SEAT_MTHD_CD": level})

    if overall_seats:
        return pd.Series({"ARCFT_STGCP_USED": overall_seats, "SEAT_MTHD_CD": "ALL"})

    return pd.Series({"ARCFT_STGCP_USED": np.nan, "SEAT_MTHD_CD": None})


def _est_for_row(row, rw_grouped, ly_grouped) -> pd.Series:
    # groupby 키와 자료형을 맞추기 위해 튜플로 변환 Ex. ("D", "KE001")
    key = tuple(row[c] for c in KEY_COLS)
    target_arcft = row["ARCFT_STGCP_USED"]

    null_result = pd.Series({"EST_LOAD_FACTOR": None, "EST_BRDG_RT_STDVT_VL": None, "EST_WGVL_VL": None, "EST_BDPSG_CNT": None, "EST_CRTV": None, "BSS_DATA_CNT": None})
    if pd.isna(target_arcft) or target_arcft == 0:
        return null_result

    rw_pairs = rw_grouped.get(key, [])
    ly_pairs = ly_grouped.get(key, [])
    rw_rates = [
        bdpsg / arcft for bdpsg, arcft in rw_pairs
        if pd.notna(arcft) and arcft > 0 and pd.notna(bdpsg)
    ]
    ly_rates = [
        bdpsg / arcft for bdpsg, arcft in ly_pairs
        if pd.notna(arcft) and arcft > 0 and pd.notna(bdpsg)
    ]

    result = _calc_est(rw_rates, ly_rates, target_arcft)
    if result is None:
        return null_result

    est_rate, std, w, t_critical, n = result
    est_rate = float(np.clip(est_rate, 0.0, 1.0))

    return pd.Series({
        "EST_LOAD_FACTOR": est_rate,
        "EST_BRDG_RT_STDVT_VL": std,
        "EST_WGVL_VL": w,
        "EST_BDPSG_CNT": round(est_rate * target_arcft),
        "EST_CRTV": t_critical,
        "BSS_DATA_CNT": n
    })


def _calc_fallback(rates: list, arcft_stgcp: float) -> pd.Series:
    # 작년 동월 동요일 그룹 평균 탑승률 기반 추정.
    # _calc_est 의 "LAST_YEAR 단독" 분기와 동일한 통계식을 사용한다.
    n = len(rates)
    dof = n - 1
    t_critical = 1 if dof == 0 else _calculate_t_critical(dof)

    est_rate = float(np.clip(np.mean(rates), 0.0, 1.0))
    std = float(np.std(rates))
    std_cnt = round(std * arcft_stgcp)

    return pd.Series({
        "EST_LOAD_FACTOR": est_rate,
        "EST_BRDG_RT_STDVT_VL": std,
        "EST_WGVL_VL": 1.0,  # LAST_YEAR 100% 사용
        "EST_BDPSG_CNT": round(est_rate * arcft_stgcp),
        "EST_CRTV": t_critical,
        "BSS_DATA_CNT": n,
    })


def _fallback_for_row(row, level_grouped: dict) -> pd.Series:
    # 좁은 조건부터 순서대로 탐색해 표본이 1건이라도 있는 첫 단계를 채택
    target_arcft = row["ARCFT_STGCP_USED"]
    # EST_MTHD_CD 를 빼면 이 분기만 반환됐을 때 apply 결과가 6컬럼이 되어
    # 7컬럼을 기대하는 호출부 대입이 TypeError 로 죽는다. 키 구성을 아래 반환들과 맞춘다.
    null_result = pd.Series({
        "EST_LOAD_FACTOR": None, "EST_BRDG_RT_STDVT_VL": None,
        "EST_WGVL_VL": None, "EST_BDPSG_CNT": None, "EST_CRTV": None, "BSS_DATA_CNT": None,
        "EST_MTHD_CD": None
    })
    if pd.isna(target_arcft) or target_arcft == 0:
        return null_result

    for level, cols in FALLBACK_LEVELS:
        grouped = level_grouped[level]
        key = tuple(row[c] for c in cols)
        key = key[0] if len(cols) == 1 else key  # groupby 단일 키는 스칼라로 인덱싱됨
        pairs = grouped.get(key, [])
        rates = [b / a for b, a in pairs if pd.notna(a) and a > 0 and pd.notna(b) and b > 0]
        if not rates:
            continue
        result = _calc_fallback(rates, target_arcft)
        result["EST_MTHD_CD"] = level
        return result

    # 어느 단계에서도 유효 표본을 못 찾은 편. 산출을 포기하는 대신 기본 탑승률로 채우되,
    # 표본 없이 나온 값임이 드러나도록 편차·가중치는 0 이 아닌 NULL 로 남긴다.
    return pd.Series({
        "EST_LOAD_FACTOR": DEFAULT_LOAD_FACTOR,
        "EST_BRDG_RT_STDVT_VL": None,
        "EST_WGVL_VL": None,
        "EST_BDPSG_CNT": round(DEFAULT_LOAD_FACTOR * target_arcft),
        "EST_CRTV": None,
        "BSS_DATA_CNT": 0,
        "EST_MTHD_CD": "DFLT",
    })


def run(date_str: str, transaction_id: str) -> None:
    data_dir = get_data_dir(date_str)
    in_path = os.path.join(data_dir, "step1-flights.csv")
    df = pd.read_csv(in_path, dtype=str)

    target_df = df[df["DATE_TYPE"] == "TARGET"].copy()
    rw_df = df[df["DATE_TYPE"] == "RECENT_4W"].copy()
    ly_df = df[df["DATE_TYPE"] == "LAST_YEAR"].copy()

    rw_df["BDPSG_CNT"]  = pd.to_numeric(rw_df["BDPSG_CNT"], errors="coerce")
    ly_df["BDPSG_CNT"]  = pd.to_numeric(ly_df["BDPSG_CNT"], errors="coerce")
    rw_df["ARCFT_STGCP"] = pd.to_numeric(rw_df["ARCFT_STGCP"], errors="coerce")
    ly_df["ARCFT_STGCP"] = pd.to_numeric(ly_df["ARCFT_STGCP"], errors="coerce")

    # 폴백 그룹 키는 문자열 비교로 매칭하므로 결측을 빈 문자열로 통일
    for col in FALLBACK_KEY_COLS:
        target_df[col] = target_df[col].fillna("")
        ly_df[col] = ly_df[col].fillna("")

    # 좌석수는 탑승률 산출에는 쓰이지 않고 EST_BDPSG_CNT = 탑승률 x 좌석수 의 곱셈 인자로만 쓰인다.
    # 따라서 좌석수만 과거 데이터로 대체하면 통계 로직을 그대로 두고 결측 편을 살릴 수 있다.
    seat_lookups, overall_seats = _build_seat_lookups(pd.concat([rw_df, ly_df], ignore_index=True))
    target_df[["ARCFT_STGCP_USED", "SEAT_MTHD_CD"]] = target_df.apply(
        _resolve_seats, axis=1, args=(seat_lookups, overall_seats)
    )

    rw_grouped = rw_df.groupby(KEY_COLS).apply(lambda x: list(zip(x["BDPSG_CNT"].tolist(), x["ARCFT_STGCP"].tolist())))
    ly_grouped = ly_df.groupby(KEY_COLS).apply(lambda x: list(zip(x["BDPSG_CNT"].tolist(), x["ARCFT_STGCP"].tolist())))

    est = target_df.apply(_est_for_row, axis=1, args=(rw_grouped, ly_grouped))
    est_cols = ["EST_LOAD_FACTOR", "EST_BRDG_RT_STDVT_VL", "EST_WGVL_VL", "EST_BDPSG_CNT", "EST_CRTV", "BSS_DATA_CNT"]
    target_df[est_cols] = est
    target_df["EST_MTHD_CD"] = np.where(target_df["EST_BDPSG_CNT"].notna(), "FLTNM", None)

    # 편명 매칭에 실패한 편은 작년 동월 동요일의 동일 시간대/기종등급/노선 평균으로 보정.
    # 0 명도 결측과 함께 대상에 넣는다 — 운항하는 여객기의 예상 탑승객이 0 명일 수는 없고,
    # 표본이 극소수만 남아 반올림으로 0 이 된 편은 NaN 이 아니라서 마스크를 빠져나간다.
    missing_mask = target_df["EST_BDPSG_CNT"].isna() | (target_df["EST_BDPSG_CNT"] == 0)
    matched_cnt = int((~missing_mask).sum())
    if missing_mask.any():
        level_grouped = {
            level: ly_df.groupby(cols).apply(
                lambda x: list(zip(x["BDPSG_CNT"].tolist(), x["ARCFT_STGCP"].tolist()))
            ).to_dict()
            for level, cols in FALLBACK_LEVELS
        }
        fb = target_df[missing_mask].apply(_fallback_for_row, axis=1, args=(level_grouped,))
        # pandas 3에서는 숫자 컬럼에 대입하기 전에 폴백 결과의 None을 NaN으로 변환해야 한다.
        fb[est_cols] = fb[est_cols].apply(pd.to_numeric)
        target_df.loc[missing_mask, est_cols + ["EST_MTHD_CD"]] = fb

    result = target_df[target_df["EST_BDPSG_CNT"].notna()].copy()
    result["EST_BDPSG_CNT"] = result["EST_BDPSG_CNT"].astype(int)

    dropped = target_df[target_df["EST_BDPSG_CNT"].isna()]
    lv_cnt = result["EST_MTHD_CD"].value_counts()
    lv_names = [lv for lv, _ in FALLBACK_LEVELS] + ["DFLT"]
    lv_detail = ", ".join(f"{lv} {int(lv_cnt.get(lv, 0))}건" for lv in lv_names)
    seat_cnt = result["SEAT_MTHD_CD"].value_counts()
    seat_detail = ", ".join(f"{lv} {int(seat_cnt.get(lv, 0))}건" for lv in ["FLTNM", "TYPE", "ALL"])
    log(
        f"[Step2] 예상값 산출 {len(result)}건 (편명매칭 {matched_cnt}건, "
        f"폴백보정 {len(result) - matched_cnt}건 [{lv_detail}]), "
        f"좌석수 대체 {int(seat_cnt.drop('GD', errors='ignore').sum())}건 [{seat_detail}], "
        f"좌석수 미확보 제외 {len(dropped)}건",
        transaction_id,
    )
    dflt_cnt = int(lv_cnt.get("DFLT", 0))
    if dflt_cnt:
        log(
            f"[Step2] 경고: 유효 표본이 없어 기본 탑승률 {DEFAULT_LOAD_FACTOR} 로 산출한 편 {dflt_cnt}건 "
            f"(과거 탑승객 실적 미집계 의심)",
            transaction_id,
        )

    out_cols = (
        ["FLTSH_ID", "GD_SE_YMD", "ARR_DEP_SE_CD", "DDLN_FLTNM", "BDPSG_CNT", "ARCFT_STGCP", "DATE_TYPE"]
        + ["PREDC_HM", "TMNL_SE_CD", "P_TIME", "ARCFT_TYPE_CD", "CON_SE_CD"]
        + ["ARCFT_STGCP_USED", "SEAT_MTHD_CD"]
        + est_cols + ["EST_MTHD_CD"]
    )
    out_path = os.path.join(data_dir, "step2-expected.csv")
    out_df = result[out_cols].copy()
    for col in ["EST_LOAD_FACTOR", "EST_BRDG_RT_STDVT_VL", "EST_WGVL_VL", "EST_CRTV"]:
        out_df[col] = pd.to_numeric(out_df[col], errors="coerce").round(4)
    out_df.to_csv(out_path, index=False, encoding="utf-8-sig")
    log(f"[Step2] 완료 -> {out_path}", transaction_id)

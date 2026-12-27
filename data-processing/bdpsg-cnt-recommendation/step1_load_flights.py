"""Step 1: 3개 날짜(당일/전주/작년)의 운항편 데이터를 DB에서 적재."""

import os
from contextlib import closing
from datetime import date
import pandas as pd

from common import (
    log, database_connection, load_sql_template, get_data_dir,
    get_recent_4w_dates, get_last_year_same_month_weekday_dates,
)


def _query_flights(cursor, sql: str, target_date: date) -> pd.DataFrame:
    date_str = target_date.strftime("%Y%m%d")
    cursor.execute(sql, [date_str])
    cols = [d[0] for d in cursor.description]
    rows = cursor.fetchall()
    return pd.DataFrame(rows, columns=cols)


def run(date_str: str, transaction_id: str) -> None:
    data_dir = get_data_dir(date_str)
    target = date.fromisoformat(date_str)
    recent_4w_dates = get_recent_4w_dates(target)
    last_year_dates = get_last_year_same_month_weekday_dates(target)

    log(
        f"[Step1] 대상날짜={date_str}, "
        f"최근4주={[d.strftime('%Y%m%d') for d in recent_4w_dates]}, "
        f"작년동월={[d.strftime('%Y%m%d') for d in last_year_dates]}",
        transaction_id,
    )

    sql = load_sql_template("flights.sql")

    with database_connection() as conn, closing(conn.cursor()) as cursor:
        df_target = _query_flights(cursor, sql, target)
        df_target["DATE_TYPE"] = "TARGET"
        log(f"[Step1] TARGET {len(df_target)}건 조회", transaction_id)

        frames = [df_target]

        for d in recent_4w_dates:
            df_rw = _query_flights(cursor, sql, d)
            df_rw["DATE_TYPE"] = "RECENT_4W"
            frames.append(df_rw)
        log(f"[Step1] RECENT_4W {sum(len(f) for f in frames[1:1+len(recent_4w_dates)])}건 조회 ({len(recent_4w_dates)}일)", transaction_id)

        for d in last_year_dates:
            df_ly = _query_flights(cursor, sql, d)
            df_ly["DATE_TYPE"] = "LAST_YEAR"
            frames.append(df_ly)
        log(f"[Step1] LAST_YEAR {sum(len(f) for f in frames[1+len(recent_4w_dates):])}건 조회 ({len(last_year_dates)}일)", transaction_id)

    df = pd.concat(frames, ignore_index=True)

    bdpsg = pd.to_numeric(df["BDPSG_CNT"], errors="coerce")
    arcft = pd.to_numeric(df["ARCFT_STGCP"], errors="coerce")
    # 좌석수 0 을 그대로 나누면 inf → clip 이 만석(1.0)으로 둔갑시키므로 결측으로 남긴다
    df["LOAD_FACTOR"] = (bdpsg / arcft.where(arcft > 0)).clip(lower=0, upper=1)

    os.makedirs(data_dir, exist_ok=True)
    out_path = os.path.join(data_dir, "step1-flights.csv")
    df.to_csv(out_path, index=False, encoding="utf-8-sig")
    log(f"[Step1] 완료 → {out_path} ({len(df)}건)", transaction_id)

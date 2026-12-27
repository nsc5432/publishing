"""Step 3: step2 결과를 PMOWN.TN_PM_EST_BDPSG_CNT 테이블에 DELETE 후 INSERT."""

import os
from contextlib import closing

import pandas as pd

from common import log, database_connection, get_data_dir

TABLE = "PMOWN.TN_PM_EST_BDPSG_CNT"


def run(date_str: str, transaction_id: str) -> None:
    data_dir = get_data_dir(date_str)
    in_path = os.path.join(data_dir, "step2-expected.csv")

    df = pd.read_csv(in_path, dtype=str)
    fltsh_ids = df["FLTSH_ID"].tolist()

    if not fltsh_ids:
        log("[Step3] 처리할 데이터 없음", transaction_id)
        return

    insert_df = df[df["EST_BDPSG_CNT"].notna()].copy()
    insert_df["EST_BDPSG_CNT"] = pd.to_numeric(insert_df["EST_BDPSG_CNT"])
    insert_df["EST_BRDG_RT_STDVT_VL"] = pd.to_numeric(insert_df["EST_BRDG_RT_STDVT_VL"], errors="coerce")
    insert_df["EST_WGVL_VL"] = pd.to_numeric(insert_df["EST_WGVL_VL"], errors="coerce")
    insert_df["BSS_DATA_CNT"] = pd.to_numeric(insert_df["BSS_DATA_CNT"], errors="coerce")
    insert_df["EST_CRTV"] = pd.to_numeric(insert_df["EST_CRTV"], errors="coerce")

    with database_connection(write=True) as conn, closing(conn.cursor()) as cursor:
        placeholders = ", ".join(["?"] * len(fltsh_ids))
        cursor.execute(
            f"DELETE FROM {TABLE} WHERE FLTSH_ID IN ({placeholders})",
            fltsh_ids,
        )
        deleted = cursor.rowcount
        log(f"[Step3] DELETE {deleted}건", transaction_id)

        insert_rows = [
            (
                row["FLTSH_ID"],
                int(row["EST_BDPSG_CNT"]),
                None if pd.isna(row["EST_BRDG_RT_STDVT_VL"]) else float(row["EST_BRDG_RT_STDVT_VL"]),
                None if pd.isna(row["EST_WGVL_VL"]) else float(row["EST_WGVL_VL"]),
                None if pd.isna(row["BSS_DATA_CNT"]) else float(row["BSS_DATA_CNT"]),
                None if pd.isna(row["EST_CRTV"]) else float(row["EST_CRTV"]),
            )
            for _, row in insert_df.iterrows()
        ]
        insert_sql = f"INSERT INTO {TABLE} (FLTSH_ID, EST_BDPSG_CNT, EST_BRDG_RT_STDVT_VL, EST_WGVL_VL, BSS_DATA_CNT, EST_CRTV, FRST_RGTR_ID, FRST_RGTR_IP_ADDR, FRST_REG_DT) VALUES (?, ?, ?, ?, ?, ?, 'System', '0.0.0.0', CURRENT_TIMESTAMP)"
        cursor.executemany(insert_sql, insert_rows)
        log(f"[Step3] INSERT {len(insert_rows)}건", transaction_id)

    log(f"[Step3] 완료", transaction_id)

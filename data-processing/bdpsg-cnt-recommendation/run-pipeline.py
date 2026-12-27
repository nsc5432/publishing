"""예상 탑승객 수 파이프라인 진입점.

실행: python run-pipeline.py 20260212

검증쿼리
SELECT FLTSH_ID, ALN_CD, DDLN_FLN, PFR_BRDG_TNOPE, EST_BDPSG_CNT, ERR_RATE || '%' AS ERR_RATE
FROM (
	SELECT
	    GD.FLTSH_ID, GD.ALN_CD, GD.DDLN_FLN, GD.PFR_BRDG_TNOPE, EST.EST_BDPSG_CNT, ROUND(ABS(GD.PFR_BRDG_TNOPE - EST.EST_BDPSG_CNT) / GD.PFR_BRDG_TNOPE * 100) ERR_RATE
	FROM GOOWN.TN_GO_GD_DATA GD
		LEFT JOIN PMOWN.TN_PM_EST_BDPSG_CNT EST
		ON GD.FLTSH_ID = EST.FLTSH_ID
	WHERE GD_SE_YMD = '20260212'
	AND CSHR_STTS_CD != 'SL'
	AND PSG_CGO_SE_CD = 'Y'
	AND ARCFT_USE_SE_CD IN ('0', '1')
	AND GD_FLT_PRPS_CD IN ('00', '05')
	AND FRY_YN NOT IN ('Y')
	AND DOM_INTL_SE_CD NOT IN ('D')
	AND DLY_RSN_CD NOT IN ('2', '3')
	AND GD.PFR_BRDG_TNOPE > 0
	AND EST.EST_BDPSG_CNT > 0
	ORDER BY ERR_RATE DESC
);

SELECT
    GD_SE_YMD, ALN_CD,  DDLN_FLN, PFR_BRDG_TNOPE
FROM GOOWN.TN_GO_GD_DATA GD
WHERE GD_SE_YMD IN ('20260212','20260205', '20260129', '20260122', '20260115', '20250206', '20250213', '20250220', '20250227')
AND CSHR_STTS_CD != 'SL'
AND PSG_CGO_SE_CD = 'Y'
AND ARCFT_USE_SE_CD IN ('0', '1')
AND GD_FLT_PRPS_CD IN ('00', '05')
AND FRY_YN NOT IN ('Y')
AND DOM_INTL_SE_CD NOT IN ('D')
AND DLY_RSN_CD NOT IN ('2', '3')
AND GD.PFR_BRDG_TNOPE > 0
AND EXISTS (
	SELECT 1
	FROM TN_GO_GD_DATA
	WHERE 1 = 1
	AND ALN_CD = GD.ALN_CD
	AND DDLN_FLN = GD.DDLN_FLN
	AND FLTSH_ID ='9999021200000000095978'
)
ORDER BY GD_SE_YMD DESC;
"""

import argparse
import uuid

import step1_load_flights
import step2_calc_expected
import step3_upsert_db
from common import log, add_log_dir_arg, set_log_dir, validate_date


def parse_args():
    parser = argparse.ArgumentParser(description="예상 탑승객 수 파이프라인")
    parser.add_argument("date", help="처리 날짜 (YYYYMMDD)")
    add_log_dir_arg(parser)
    args = parser.parse_args()
    try:
        validate_date(args.date)
    except ValueError as error:
        parser.error(str(error))
    return args


def main():
    args = parse_args()
    set_log_dir(args.log_dir)
    date_str = args.date

    transaction_id = str(uuid.uuid4())[:8]
    log(f"파이프라인 시작 date={date_str}", transaction_id)

    step1_load_flights.run(date_str, transaction_id)
    step2_calc_expected.run(date_str, transaction_id)
    step3_upsert_db.run(date_str, transaction_id)

    log("파이프라인 완료", transaction_id)


if __name__ == "__main__":
    main()

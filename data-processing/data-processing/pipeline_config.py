# 파이프라인 기본 설정과 Tibero JDBC 드라이버
# pip install jaydebeapi
# jar 경로는 common.py 가 스크립트 폴더의 jar/tibero-jdbc-18.jar 로 고정한다.
JDBC_DRIVER_CLASS = "com.tmax.tibero.jdbc.TbDriver"

# ── 국적사 코드 ───────────────────────────────────────────────────────────────
DOMESTIC_CARRIERS = {"KE", "OZ", "7C", "ZE", "TW", "RS", "YP", "LJ", "BX"}

# ── 경로 ─────────────────────────────────────────────────────────────────────
BASE_DIR    = "data"
QUERIES_DIR = "queries"

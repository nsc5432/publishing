-- 일일 CAST 리소스 응답 기록 제거 (2026-11-30). 2026-11-29-daly-rsrc-snap.sql 로 만든 테이블 4개와 시퀀스를 지운다.
-- 실행경과 팝업이 일일 실행도 운영 원천을 실행 일자로 다시 읽도록 바뀌어 기록을 쓰거나 읽는 곳이 없다.
-- 기록은 리소스별 마지막 응답 1건뿐이라 백업하지 않는다.
-- 기록을 쓰는 서버(2026-11-29 배포본)를 새 서버로 바꾼 뒤 적용한다. 순서가 바뀌어도 그 사이 CAST 응답은 나가고 기록만 실패한다.
-- 객체가 없으면 건너뛰므로 2026-11-29 스크립트를 적용하지 않은 DB 에서 실행해도 된다.
SET SERVEROUTPUT ON
WHENEVER SQLERROR EXIT SQL.SQLCODE

DECLARE
    PROCEDURE drop_once(obj_type VARCHAR2, obj_name VARCHAR2) IS n NUMBER;
    BEGIN
        SELECT COUNT(*) INTO n FROM ALL_OBJECTS WHERE OWNER = 'PMOWN' AND OBJECT_TYPE = obj_type AND OBJECT_NAME = obj_name;
        IF n = 0 THEN RETURN; END IF;
        EXECUTE IMMEDIATE 'DROP ' || obj_type || ' PMOWN.' || obj_name;
        DBMS_OUTPUT.PUT_LINE('DROP ' || obj_type || ' PMOWN.' || obj_name);
    END;
BEGIN
    -- 자식 테이블(FK ... ON DELETE CASCADE)을 먼저 지운다
    drop_once('TABLE', 'TN_PM_SMLT_DALY_FLT_SNAP');
    drop_once('TABLE', 'TN_PM_SMLT_DALY_FLT_EXCL');
    drop_once('TABLE', 'TN_PM_SMLT_DALY_ALOT_SNAP');
    drop_once('TABLE', 'TN_PM_SMLT_DALY_RSRC_SNAP');
    drop_once('SEQUENCE', 'SQ1_TN_PM_SMLT_DALY_RSRC_SNAP');
END;
/

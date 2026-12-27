SET SERVEROUTPUT ON
WHENEVER SQLERROR EXIT SQL.SQLCODE ROLLBACK

-- TMNL_ID 를 화면용 값(T1 / T2)에서 터미널아이디 도메인(P01 / P03)으로 바꾼다.
-- 개발 단계라 기존 행은 변환하지 않고 비운다. 비운 데이터는 복구할 수 없다.
--   TN_PM_SMLT_FCLTY_WTNG_RSLT(10분 대기 결과): 비운 실행의 대기 결과는 다시 만들어지지 않는다.
--   TN_PM_SMLT_ATRB_APLCN(Cast 설정 반영 이력): 상세(_DTL) · 세트(_STNG)도 함께 비운다. 지난 운영 반영은 되돌릴 수 없고, 현재 설정값은 그대로다.
-- 결과 수신 · 조회 · Cast 설정 반영을 중지한 상태에서 실행한 뒤 P01 / P03 기준 코드를 배포한다.
-- 표준화(docs/plans/pm-db-std/alter-std.sql)로 테이블명이 바뀐 DB 기준이다.
-- T1 / T2 행이 남아 있을 때만 비우므로 전환 뒤 다시 실행해도 새로 쌓인 데이터는 지우지 않는다.
DECLARE
    aplcn_count NUMBER;
    wtng_count NUMBER;
BEGIN
    IF SYS_CONTEXT('USERENV', 'SESSION_USER') != 'PMOWN'
        OR SYS_CONTEXT('USERENV', 'CURRENT_SCHEMA') != 'PMOWN' THEN
        RAISE_APPLICATION_ERROR(-20001, 'PMOWN 계정과 스키마에서 실행해주세요.');
    END IF;

    SELECT COUNT(*) INTO aplcn_count
    FROM PMOWN.TN_PM_SMLT_ATRB_APLCN
    WHERE TMNL_ID IN ('T1', 'T2');

    -- FK 로 참조되는 테이블은 자식이 비어 있어도 TRUNCATE 할 수 없어(ORA-02266) 자식부터 DELETE 한다
    IF aplcn_count > 0 THEN
        DELETE FROM PMOWN.TN_PM_SMLT_ATRB_APLCN_DTL;
        DELETE FROM PMOWN.TN_PM_SMLT_ATRB_APLCN;
        DELETE FROM PMOWN.TN_PM_SMLT_ATRB_APLCN_STNG;
        COMMIT;
    END IF;

    SELECT COUNT(*) INTO wtng_count
    FROM PMOWN.TN_PM_SMLT_FCLTY_WTNG_RSLT
    WHERE TMNL_ID IN ('T1', 'T2');

    IF wtng_count > 0 THEN
        EXECUTE IMMEDIATE 'TRUNCATE TABLE PMOWN.TN_PM_SMLT_FCLTY_WTNG_RSLT';
    END IF;

    FOR c IN (
        SELECT CONSTRAINT_NAME
        FROM USER_CONSTRAINTS
        WHERE TABLE_NAME = 'TN_PM_SMLT_FCLTY_WTNG_RSLT'
            AND CONSTRAINT_NAME = 'CK_WTNG_RSLT_TMNL'
    ) LOOP
        EXECUTE IMMEDIATE 'ALTER TABLE PMOWN.TN_PM_SMLT_FCLTY_WTNG_RSLT DROP CONSTRAINT ' || c.CONSTRAINT_NAME;
    END LOOP;

    -- 탑승동(P02)은 시설 결과가 없다
    EXECUTE IMMEDIATE 'ALTER TABLE PMOWN.TN_PM_SMLT_FCLTY_WTNG_RSLT '
        || 'ADD CONSTRAINT CK_WTNG_RSLT_TMNL CHECK (TMNL_ID IN (''P01'', ''P03''))';

    DBMS_OUTPUT.PUT_LINE('TMNL_ID 도메인 전환 완료. 전환 전 T1 / T2 행 수: 반영 이력 ' || aplcn_count || ', 대기 결과 ' || wtng_count);
END;
/

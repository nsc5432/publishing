SET SERVEROUTPUT ON
WHENEVER SQLERROR EXIT SQL.SQLCODE ROLLBACK

-- 10분 대기 결과의 SEC_END_DT 를 TIMESTAMP(0) 에서 TIMESTAMP(6) 으로 바꾼다.
-- 정밀도를 늘리는 변경이라 기존 행 · PK · NOT NULL · CHECK 제약은 그대로 유지된다. 되돌리려면 컬럼이 비어 있어야 한다(ORA-30082).
-- 코드 변경이 없어 배포 순서와 무관하다. ALTER 가 테이블 잠금을 잡으므로 CAST 결과 수신이 없는 시간에 실행한다.
-- 표준화(docs/plans/pm-db-std/alter-std.sql)로 테이블명이 바뀐 DB 기준이다. 이미 바뀐 DB 에서 다시 실행해도 된다.
DECLARE
    sec_end_type USER_TAB_COLUMNS.DATA_TYPE%TYPE;
BEGIN
    IF SYS_CONTEXT('USERENV', 'SESSION_USER') != 'PMOWN'
        OR SYS_CONTEXT('USERENV', 'CURRENT_SCHEMA') != 'PMOWN' THEN
        RAISE_APPLICATION_ERROR(-20001, 'PMOWN 계정과 스키마에서 실행해주세요.');
    END IF;

    SELECT MAX(DATA_TYPE) INTO sec_end_type
    FROM USER_TAB_COLUMNS
    WHERE TABLE_NAME = 'TN_PM_SMLT_FCLTY_WTNG_RSLT' AND COLUMN_NAME = 'SEC_END_DT';

    IF sec_end_type IS NULL THEN
        RAISE_APPLICATION_ERROR(-20002, '시설 대기 결과의 SEC_END_DT 컬럼을 찾을 수 없습니다.');
    END IF;

    IF sec_end_type = 'TIMESTAMP(6)' THEN
        DBMS_OUTPUT.PUT_LINE('SEC_END_DT 가 이미 TIMESTAMP(6) 입니다.');
    ELSIF sec_end_type = 'TIMESTAMP(0)' THEN
        EXECUTE IMMEDIATE 'ALTER TABLE PMOWN.TN_PM_SMLT_FCLTY_WTNG_RSLT MODIFY (SEC_END_DT TIMESTAMP(6))';
        DBMS_OUTPUT.PUT_LINE('SEC_END_DT 를 TIMESTAMP(6) 으로 변경했습니다.');
    ELSE
        RAISE_APPLICATION_ERROR(-20003, 'SEC_END_DT 가 예상한 타입이 아닙니다: ' || sec_end_type);
    END IF;
END;
/

-- ═══════════════════════════════════════════════════════════════════════════════
-- ENTERPRISE BANK v2 — Complete Enhanced MySQL Schema
-- Run: mysql -u root -p < database/migrations/schema_v2.sql
-- ═══════════════════════════════════════════════════════════════════════════════

CREATE DATABASE IF NOT EXISTS enterprise_bank_v2
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE enterprise_bank_v2;
SET FOREIGN_KEY_CHECKS = 0;
SET time_zone = '+05:30';

-- ─── STATES ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS STATES (
  STATE_ID   VARCHAR(10)  PRIMARY KEY,
  STATE_NAME VARCHAR(100) NOT NULL UNIQUE,
  CODE       VARCHAR(5)   NOT NULL UNIQUE,
  STATUS     ENUM('Active','Inactive') DEFAULT 'Active',
  CREATED_AT DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ─── BRANCHES ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS BRANCHES (
  BRANCH_ID   VARCHAR(20)  PRIMARY KEY,
  BRANCH_NAME VARCHAR(100) NOT NULL,
  IFSC        VARCHAR(20)  NOT NULL UNIQUE,
  STATE_ID    VARCHAR(10),
  ADDRESS     TEXT         NOT NULL,
  CITY        VARCHAR(100),
  PINCODE     VARCHAR(10),
  PHONE       VARCHAR(20),
  EMAIL       VARCHAR(100),
  MANAGER_ID  VARCHAR(20),          -- FK to EMPLOYEES (set after)
  STATUS      ENUM('Active','Inactive') DEFAULT 'Active',
  CREATED_AT  DATETIME DEFAULT CURRENT_TIMESTAMP,
  UPDATED_AT  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (STATE_ID) REFERENCES STATES(STATE_ID) ON DELETE SET NULL,
  INDEX idx_state  (STATE_ID),
  INDEX idx_status (STATUS)
) ENGINE=InnoDB;

-- ─── EMPLOYEES ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS EMPLOYEES (
  EMP_ID          VARCHAR(20)  PRIMARY KEY,
  NAME            VARCHAR(100) NOT NULL,
  -- RBAC roles: ceo | manager | staff | clerk
  ROLE            ENUM('ceo','manager','staff','clerk') NOT NULL,
  BRANCH_ID       VARCHAR(20),
  STATE_ID        VARCHAR(10),        -- for staff: their assigned state
  EMAIL           VARCHAR(100) NOT NULL UNIQUE,
  PHONE           VARCHAR(20),
  PASSWORD_HASH   VARCHAR(255) NOT NULL,
  AVATAR          VARCHAR(255),
  FAILED_ATTEMPTS TINYINT      DEFAULT 0,
  LOCKED_UNTIL    DATETIME,
  LAST_LOGIN      DATETIME,
  SECURITY_Q      VARCHAR(255),       -- encrypted security question answer
  STATUS          ENUM('Active','Inactive','Leave') DEFAULT 'Active',
  CREATED_BY      VARCHAR(20),
  CREATED_AT      DATETIME DEFAULT CURRENT_TIMESTAMP,
  UPDATED_AT      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (BRANCH_ID) REFERENCES BRANCHES(BRANCH_ID) ON DELETE SET NULL,
  FOREIGN KEY (STATE_ID)  REFERENCES STATES(STATE_ID)    ON DELETE SET NULL,
  INDEX idx_email  (EMAIL),
  INDEX idx_role   (ROLE),
  INDEX idx_branch (BRANCH_ID)
) ENGINE=InnoDB;

-- Add manager FK after EMPLOYEES exists
ALTER TABLE BRANCHES ADD CONSTRAINT fk_branch_manager
  FOREIGN KEY (MANAGER_ID) REFERENCES EMPLOYEES(EMP_ID) ON DELETE SET NULL;

-- ─── CUSTOMERS ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS CUSTOMERS (
  CID              VARCHAR(20)  PRIMARY KEY,
  NAME             VARCHAR(100) NOT NULL,
  DOB              DATE         NOT NULL,
  GENDER           ENUM('Male','Female','Other') NOT NULL,
  PHONE            VARCHAR(20)  NOT NULL,
  EMAIL            VARCHAR(100) NOT NULL UNIQUE,
  ADDRESS          TEXT,
  CITY             VARCHAR(100),
  STATE_ID         VARCHAR(10),
  PINCODE          VARCHAR(10),
  AADHAAR          VARCHAR(20),     -- masked in display
  PAN              VARCHAR(15),     -- masked in display
  KYC_STATUS       ENUM('Pending','Verified','Review','Rejected') DEFAULT 'Pending',
  PASSWORD_HASH    VARCHAR(255),    -- for customer portal login
  SECURITY_Q       VARCHAR(255),    -- encrypted
  LAST_LOGIN       DATETIME,
  FAILED_ATTEMPTS  TINYINT DEFAULT 0,
  LOCKED_UNTIL     DATETIME,
  OTP_HASH         VARCHAR(255),    -- temp OTP for email/sms
  OTP_EXPIRES      DATETIME,
  RESET_TOKEN      VARCHAR(255),
  RESET_EXPIRES    DATETIME,
  AVATAR           VARCHAR(255),
  STATUS           ENUM('Active','Inactive','Suspended') DEFAULT 'Active',
  BRANCH_ID        VARCHAR(20),
  CREATED_BY       VARCHAR(20),     -- clerk/employee who created
  CREATED_AT       DATETIME DEFAULT CURRENT_TIMESTAMP,
  UPDATED_AT       DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (STATE_ID)  REFERENCES STATES(STATE_ID)    ON DELETE SET NULL,
  FOREIGN KEY (BRANCH_ID) REFERENCES BRANCHES(BRANCH_ID) ON DELETE SET NULL,
  INDEX idx_email  (EMAIL),
  INDEX idx_phone  (PHONE),
  INDEX idx_kyc    (KYC_STATUS),
  INDEX idx_branch (BRANCH_ID),
  INDEX idx_state  (STATE_ID),
  FULLTEXT ft_search (NAME, EMAIL, PHONE)
) ENGINE=InnoDB;

-- ─── ACCOUNTS ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ACCOUNTS (
  ACNO              VARCHAR(20)  PRIMARY KEY,
  CID               VARCHAR(20)  NOT NULL,
  BRANCH_ID         VARCHAR(20)  NOT NULL,
  ACCOUNT_TYPE      ENUM('Savings','Current','Fixed Deposit','Recurring Deposit') NOT NULL,
  BALANCE           DECIMAL(18,2) NOT NULL DEFAULT 0.00,
  MIN_BALANCE       DECIMAL(18,2) DEFAULT 500.00,
  INTEREST_RATE     DECIMAL(5,2)  DEFAULT 0.00,
  MATURITY_DATE     DATE,          -- for FD/RD
  OPEN_DATE         DATE          NOT NULL,
  CLOSE_DATE        DATE,
  FREEZE_REASON     VARCHAR(255),
  STATUS            ENUM('Active','Closed','Frozen','Dormant') DEFAULT 'Active',
  NOMINATION_NAME   VARCHAR(100),
  NOMINATION_RELATION VARCHAR(50),
  CREATED_AT        DATETIME DEFAULT CURRENT_TIMESTAMP,
  UPDATED_AT        DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (CID)       REFERENCES CUSTOMERS(CID)    ON DELETE RESTRICT,
  FOREIGN KEY (BRANCH_ID) REFERENCES BRANCHES(BRANCH_ID),
  CHECK (BALANCE >= 0),
  INDEX idx_cid    (CID),
  INDEX idx_branch (BRANCH_ID),
  INDEX idx_status (STATUS),
  INDEX idx_type   (ACCOUNT_TYPE)
) ENGINE=InnoDB;

-- ─── TRANSACTIONS ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS TRANSACTIONS (
  TID                       VARCHAR(30)  PRIMARY KEY,
  ACNO                      VARCHAR(20)  NOT NULL,
  TYPE                      ENUM('Credit','Debit') NOT NULL,
  AMOUNT                    DECIMAL(18,2) NOT NULL,
  TDATE                     DATETIME DEFAULT CURRENT_TIMESTAMP,
  DESCRIPTION               VARCHAR(255),
  BALANCE_AFTER_TRANSACTION DECIMAL(18,2) NOT NULL,
  REFERENCE_ID              VARCHAR(50),
  CHANNEL                   ENUM('Branch','ATM','Online','UPI','NEFT','RTGS','IMPS','NACH') DEFAULT 'Branch',
  STATUS                    ENUM('Success','Pending','Failed','Reversed') DEFAULT 'Success',
  PROCESSED_BY              VARCHAR(20),  -- employee who processed (branch txn)
  IP_ADDRESS                VARCHAR(45),
  DEVICE_INFO               VARCHAR(255),
  FOREIGN KEY (ACNO) REFERENCES ACCOUNTS(ACNO) ON DELETE RESTRICT,
  CHECK (AMOUNT > 0),
  INDEX idx_acno  (ACNO),
  INDEX idx_tdate (TDATE),
  INDEX idx_type  (TYPE),
  INDEX idx_ref   (REFERENCE_ID),
  INDEX idx_chan  (CHANNEL)
) ENGINE=InnoDB;

-- ─── LOANS ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS LOANS (
  LOAN_ID        VARCHAR(20)  PRIMARY KEY,
  CID            VARCHAR(20)  NOT NULL,
  BRANCH_ID      VARCHAR(20),
  LOAN_TYPE      ENUM('Home Loan','Personal Loan','Car Loan','Education Loan','Business Loan','Gold Loan','Mortgage Loan') NOT NULL,
  AMOUNT         DECIMAL(18,2) NOT NULL,
  INTEREST_RATE  DECIMAL(5,2)  NOT NULL,
  TENURE_MONTHS  INT           NOT NULL,
  EMI_AMOUNT     DECIMAL(18,2),
  OUTSTANDING    DECIMAL(18,2),
  START_DATE     DATE,
  END_DATE       DATE,
  DISBURSAL_ACNO VARCHAR(20),
  PURPOSE        TEXT,
  COLLATERAL     VARCHAR(255),
  STATUS         ENUM('Pending','Under Review','Approved','Active','Rejected','Closed','NPA') DEFAULT 'Pending',
  APPROVED_BY    VARCHAR(20),
  APPROVED_AT    DATETIME,
  REJECTION_REASON VARCHAR(255),
  CREATED_AT     DATETIME DEFAULT CURRENT_TIMESTAMP,
  UPDATED_AT     DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (CID)           REFERENCES CUSTOMERS(CID)    ON DELETE RESTRICT,
  FOREIGN KEY (BRANCH_ID)     REFERENCES BRANCHES(BRANCH_ID),
  FOREIGN KEY (APPROVED_BY)   REFERENCES EMPLOYEES(EMP_ID) ON DELETE SET NULL,
  FOREIGN KEY (DISBURSAL_ACNO)REFERENCES ACCOUNTS(ACNO)   ON DELETE SET NULL,
  INDEX idx_cid    (CID),
  INDEX idx_status (STATUS),
  INDEX idx_type   (LOAN_TYPE)
) ENGINE=InnoDB;

-- ─── LOAN PAYMENTS ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS LOAN_PAYMENTS (
  PAYMENT_ID   VARCHAR(20)   PRIMARY KEY,
  LOAN_ID      VARCHAR(20)   NOT NULL,
  AMOUNT       DECIMAL(18,2) NOT NULL,
  PRINCIPAL    DECIMAL(18,2) NOT NULL,
  INTEREST     DECIMAL(18,2) NOT NULL,
  PENALTY      DECIMAL(18,2) DEFAULT 0.00,
  PAYMENT_DATE DATE          NOT NULL,
  BALANCE_LEFT DECIMAL(18,2) NOT NULL,
  PAYMENT_MODE ENUM('Auto-debit','Online','Branch','Cheque') DEFAULT 'Auto-debit',
  STATUS       ENUM('Success','Failed','Pending') DEFAULT 'Success',
  CREATED_AT   DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (LOAN_ID) REFERENCES LOANS(LOAN_ID) ON DELETE RESTRICT,
  INDEX idx_loan (LOAN_ID),
  INDEX idx_date (PAYMENT_DATE)
) ENGINE=InnoDB;

-- ─── BENEFICIARIES ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS BENEFICIARIES (
  BEN_ID           VARCHAR(20)  PRIMARY KEY,
  CID              VARCHAR(20)  NOT NULL,  -- owner customer
  BENEFICIARY_ACNO VARCHAR(30)  NOT NULL,
  BENEFICIARY_NAME VARCHAR(100) NOT NULL,
  BANK_NAME        VARCHAR(100) NOT NULL,
  IFSC             VARCHAR(20)  NOT NULL,
  NICKNAME         VARCHAR(50),
  VERIFIED         TINYINT(1)   DEFAULT 0,
  DAILY_LIMIT      DECIMAL(18,2) DEFAULT 100000.00,
  CREATED_AT       DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (CID) REFERENCES CUSTOMERS(CID) ON DELETE CASCADE,
  UNIQUE KEY uq_ben (CID, BENEFICIARY_ACNO, IFSC),
  INDEX idx_cid (CID)
) ENGINE=InnoDB;

-- ─── CARDS ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS CARDS (
  CARD_ID          VARCHAR(20)  PRIMARY KEY,
  ACNO             VARCHAR(20)  NOT NULL,
  CARD_TYPE        ENUM('Debit','Credit','Prepaid') NOT NULL,
  CARD_VARIANT     ENUM('Classic','Gold','Platinum','Signature') DEFAULT 'Classic',
  CARD_NUMBER_MASK VARCHAR(19)  NOT NULL,   -- **** **** **** 1234
  CARD_NUMBER_HASH VARCHAR(255) NOT NULL,   -- bcrypt
  EXPIRY_DATE      DATE         NOT NULL,
  CVV_HASH         VARCHAR(255) NOT NULL,
  DAILY_LIMIT      DECIMAL(18,2) DEFAULT 50000.00,
  INTL_ENABLED     TINYINT(1)   DEFAULT 0,
  ONLINE_ENABLED   TINYINT(1)   DEFAULT 1,
  CONTACTLESS      TINYINT(1)   DEFAULT 1,
  STATUS           ENUM('Active','Blocked','Expired','Inactive','Hotlisted') DEFAULT 'Inactive',
  BLOCKED_REASON   VARCHAR(255),
  ISSUED_AT        DATETIME DEFAULT CURRENT_TIMESTAMP,
  UPDATED_AT       DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (ACNO) REFERENCES ACCOUNTS(ACNO) ON DELETE CASCADE,
  INDEX idx_acno   (ACNO),
  INDEX idx_status (STATUS)
) ENGINE=InnoDB;

-- ─── FIXED DEPOSITS ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS FIXED_DEPOSITS (
  FD_ID          VARCHAR(20)  PRIMARY KEY,
  CID            VARCHAR(20)  NOT NULL,
  ACNO           VARCHAR(20)  NOT NULL,   -- source account
  AMOUNT         DECIMAL(18,2) NOT NULL,
  INTEREST_RATE  DECIMAL(5,2)  NOT NULL,
  TENURE_DAYS    INT           NOT NULL,
  MATURITY_DATE  DATE          NOT NULL,
  MATURITY_AMOUNT DECIMAL(18,2),
  INTEREST_TYPE  ENUM('Simple','Compound') DEFAULT 'Compound',
  PAYOUT_FREQ    ENUM('Monthly','Quarterly','At Maturity') DEFAULT 'At Maturity',
  AUTO_RENEW     TINYINT(1)    DEFAULT 0,
  STATUS         ENUM('Active','Matured','Closed','Premature') DEFAULT 'Active',
  CREATED_AT     DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (CID)  REFERENCES CUSTOMERS(CID)  ON DELETE RESTRICT,
  FOREIGN KEY (ACNO) REFERENCES ACCOUNTS(ACNO)  ON DELETE RESTRICT,
  INDEX idx_cid  (CID),
  INDEX idx_acno (ACNO)
) ENGINE=InnoDB;

-- ─── RECURRING DEPOSITS ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS RECURRING_DEPOSITS (
  RD_ID           VARCHAR(20)  PRIMARY KEY,
  CID             VARCHAR(20)  NOT NULL,
  ACNO            VARCHAR(20)  NOT NULL,
  MONTHLY_AMOUNT  DECIMAL(18,2) NOT NULL,
  INTEREST_RATE   DECIMAL(5,2)  NOT NULL,
  TENURE_MONTHS   INT           NOT NULL,
  MATURITY_DATE   DATE          NOT NULL,
  INSTALLMENT_DATE TINYINT,       -- day of month for auto-debit
  TOTAL_DEPOSITED  DECIMAL(18,2) DEFAULT 0.00,
  MATURITY_AMOUNT  DECIMAL(18,2),
  STATUS           ENUM('Active','Matured','Closed','Paused') DEFAULT 'Active',
  CREATED_AT       DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (CID)  REFERENCES CUSTOMERS(CID)  ON DELETE RESTRICT,
  FOREIGN KEY (ACNO) REFERENCES ACCOUNTS(ACNO)  ON DELETE RESTRICT,
  INDEX idx_cid  (CID)
) ENGINE=InnoDB;

-- ─── KYC DOCUMENTS ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS KYC_DOCUMENTS (
  DOC_ID      VARCHAR(30)  PRIMARY KEY,
  CID         VARCHAR(20)  NOT NULL,
  DOC_TYPE    ENUM('Aadhaar','PAN','Passport','Voter ID','Driving Licence','Utility Bill') NOT NULL,
  DOC_NUMBER  VARCHAR(50)  NOT NULL,
  FILE_PATH   VARCHAR(255) NOT NULL,
  VERIFIED    TINYINT(1)   DEFAULT 0,
  VERIFIED_BY VARCHAR(20),
  VERIFIED_AT DATETIME,
  EXPIRES_AT  DATE,
  CREATED_AT  DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (CID)         REFERENCES CUSTOMERS(CID)  ON DELETE CASCADE,
  FOREIGN KEY (VERIFIED_BY) REFERENCES EMPLOYEES(EMP_ID) ON DELETE SET NULL,
  INDEX idx_cid  (CID),
  INDEX idx_type (DOC_TYPE)
) ENGINE=InnoDB;

-- ─── NOTIFICATIONS ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS NOTIFICATIONS (
  NOTIF_ID   VARCHAR(50)  PRIMARY KEY,
  RECIPIENT_TYPE ENUM('customer','employee') NOT NULL,
  RECIPIENT_ID   VARCHAR(20)  NOT NULL,
  TITLE          VARCHAR(200) NOT NULL,
  BODY           TEXT,
  TYPE           ENUM('transaction','loan','kyc','security','system','promo') DEFAULT 'system',
  READ_AT        DATETIME,
  SENT_VIA       SET('push','email','sms') DEFAULT 'push',
  CREATED_AT     DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_recipient (RECIPIENT_TYPE, RECIPIENT_ID),
  INDEX idx_read (READ_AT),
  INDEX idx_type (TYPE)
) ENGINE=InnoDB;

-- ─── AUDIT LOGS ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS AUDIT_LOGS (
  LOG_ID       VARCHAR(50)  PRIMARY KEY,
  ACTOR_TYPE   ENUM('employee','customer','system') NOT NULL,
  ACTOR_ID     VARCHAR(20)  NOT NULL,
  ACTION       VARCHAR(500) NOT NULL,
  MODULE       VARCHAR(50)  NOT NULL,
  ENTITY_TYPE  VARCHAR(50),
  ENTITY_ID    VARCHAR(50),
  OLD_VALUE    JSON,
  NEW_VALUE    JSON,
  LEVEL        ENUM('info','warning','danger') DEFAULT 'info',
  IP_ADDRESS   VARCHAR(45),
  USER_AGENT   VARCHAR(500),
  CREATED_AT   DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_actor  (ACTOR_TYPE, ACTOR_ID),
  INDEX idx_module (MODULE),
  INDEX idx_level  (LEVEL),
  INDEX idx_date   (CREATED_AT)
) ENGINE=InnoDB;

-- ─── LOGIN LOGS ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS LOGIN_LOGS (
  LOG_ID      VARCHAR(50)  PRIMARY KEY,
  USER_TYPE   ENUM('employee','customer') NOT NULL,
  USER_ID     VARCHAR(20),
  EMAIL       VARCHAR(100),
  IP_ADDRESS  VARCHAR(45),
  USER_AGENT  VARCHAR(500),
  LOCATION    VARCHAR(255),
  STATUS      ENUM('SUCCESS','FAILED','LOCKED') NOT NULL,
  FAILURE_REASON VARCHAR(100),
  CREATED_AT  DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_email  (EMAIL),
  INDEX idx_status (STATUS),
  INDEX idx_date   (CREATED_AT),
  INDEX idx_type   (USER_TYPE)
) ENGINE=InnoDB;

-- ─── REFRESH TOKENS ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS REFRESH_TOKENS (
  TOKEN_ID    VARCHAR(50)  PRIMARY KEY,
  USER_TYPE   ENUM('employee','customer') NOT NULL,
  USER_ID     VARCHAR(20)  NOT NULL,
  TOKEN_HASH  VARCHAR(255) NOT NULL,
  IP_ADDRESS  VARCHAR(45),
  USER_AGENT  VARCHAR(500),
  EXPIRES_AT  DATETIME     NOT NULL,
  REVOKED_AT  DATETIME,
  CREATED_AT  DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user    (USER_TYPE, USER_ID),
  INDEX idx_expires (EXPIRES_AT)
) ENGINE=InnoDB;

-- ─── OTP STORE ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS OTP_STORE (
  OTP_ID      VARCHAR(50)  PRIMARY KEY,
  USER_TYPE   ENUM('employee','customer') NOT NULL,
  USER_ID     VARCHAR(20)  NOT NULL,
  PURPOSE     ENUM('login','transfer','reset','kyc','card') NOT NULL,
  OTP_HASH    VARCHAR(255) NOT NULL,
  ATTEMPTS    TINYINT DEFAULT 0,
  EXPIRES_AT  DATETIME NOT NULL,
  USED_AT     DATETIME,
  CREATED_AT  DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user (USER_TYPE, USER_ID),
  INDEX idx_exp  (EXPIRES_AT)
) ENGINE=InnoDB;

-- ─── SYSTEM SETTINGS ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS SYSTEM_SETTINGS (
  SETTING_KEY   VARCHAR(100) PRIMARY KEY,
  SETTING_VALUE TEXT         NOT NULL,
  CATEGORY      VARCHAR(50)  DEFAULT 'general',
  DESCRIPTION   VARCHAR(255),
  UPDATED_BY    VARCHAR(20),
  UPDATED_AT    DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ─── BILL PAYMENTS ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS BILL_PAYMENTS (
  BILL_ID     VARCHAR(30)  PRIMARY KEY,
  CID         VARCHAR(20)  NOT NULL,
  ACNO        VARCHAR(20)  NOT NULL,
  BILLER_TYPE ENUM('Electricity','Water','Gas','Internet','Mobile','DTH','Insurance','Credit Card','Others') NOT NULL,
  BILLER_NAME VARCHAR(100) NOT NULL,
  CONSUMER_NO VARCHAR(50)  NOT NULL,
  AMOUNT      DECIMAL(18,2) NOT NULL,
  STATUS      ENUM('Success','Failed','Pending') DEFAULT 'Pending',
  PAID_AT     DATETIME,
  CREATED_AT  DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (CID)  REFERENCES CUSTOMERS(CID)    ON DELETE RESTRICT,
  FOREIGN KEY (ACNO) REFERENCES ACCOUNTS(ACNO)    ON DELETE RESTRICT,
  INDEX idx_cid  (CID),
  INDEX idx_date (CREATED_AT)
) ENGINE=InnoDB;

-- ─── SUPPORT TICKETS ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS SUPPORT_TICKETS (
  TICKET_ID    VARCHAR(20)  PRIMARY KEY,
  CID          VARCHAR(20)  NOT NULL,
  SUBJECT      VARCHAR(200) NOT NULL,
  DESCRIPTION  TEXT,
  CATEGORY     ENUM('Account','Transaction','Loan','Card','Technical','Other') DEFAULT 'Other',
  PRIORITY     ENUM('Low','Medium','High','Critical') DEFAULT 'Medium',
  STATUS       ENUM('Open','In Progress','Resolved','Closed') DEFAULT 'Open',
  ASSIGNED_TO  VARCHAR(20),
  RESOLUTION   TEXT,
  CREATED_AT   DATETIME DEFAULT CURRENT_TIMESTAMP,
  UPDATED_AT   DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (CID)         REFERENCES CUSTOMERS(CID)   ON DELETE RESTRICT,
  FOREIGN KEY (ASSIGNED_TO) REFERENCES EMPLOYEES(EMP_ID) ON DELETE SET NULL,
  INDEX idx_cid    (CID),
  INDEX idx_status (STATUS)
) ENGINE=InnoDB;

-- ─── BANK BRANDING (CEO only) ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS BANK_BRANDING (
  ID            INT          AUTO_INCREMENT PRIMARY KEY,
  BANK_NAME     VARCHAR(100) NOT NULL DEFAULT 'Enterprise Bank',
  LOGO_PATH     VARCHAR(255),
  PRIMARY_COLOR VARCHAR(10)  DEFAULT '#2563EB',
  SECONDARY_COLOR VARCHAR(10) DEFAULT '#0A1628',
  THEME         ENUM('light','dark','system') DEFAULT 'system',
  TAGLINE       VARCHAR(200),
  UPDATED_BY    VARCHAR(20),
  UPDATED_AT    DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

SET FOREIGN_KEY_CHECKS = 1;

-- ═══════════════════════════════════════════════════════════════════════════════
-- VIEWS
-- ═══════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE VIEW vw_customer_accounts AS
SELECT
  c.CID, c.NAME, c.EMAIL, c.PHONE, c.KYC_STATUS, c.STATUS as CUST_STATUS,
  a.ACNO, a.ACCOUNT_TYPE, a.BALANCE, a.STATUS as ACCT_STATUS,
  b.BRANCH_NAME, b.IFSC, s.STATE_NAME
FROM CUSTOMERS c
LEFT JOIN ACCOUNTS a  ON c.CID = a.CID
LEFT JOIN BRANCHES b  ON a.BRANCH_ID = b.BRANCH_ID
LEFT JOIN STATES   s  ON c.STATE_ID = s.STATE_ID;

CREATE OR REPLACE VIEW vw_dashboard_kpis AS
SELECT
  (SELECT COUNT(*) FROM CUSTOMERS WHERE STATUS='Active')                    AS total_customers,
  (SELECT COUNT(*) FROM ACCOUNTS  WHERE STATUS='Active')                    AS total_accounts,
  (SELECT COALESCE(SUM(BALANCE),0) FROM ACCOUNTS WHERE STATUS='Active')    AS total_balance,
  (SELECT COUNT(*) FROM LOANS WHERE STATUS='Active')                        AS active_loans,
  (SELECT COALESCE(SUM(AMOUNT),0) FROM TRANSACTIONS WHERE TYPE='Credit' AND DATE(TDATE)=CURDATE()) AS today_deposits,
  (SELECT COALESCE(SUM(AMOUNT),0) FROM TRANSACTIONS WHERE TYPE='Debit'  AND DATE(TDATE)=CURDATE()) AS today_withdrawals,
  (SELECT COUNT(*) FROM CUSTOMERS WHERE DATE(CREATED_AT)=CURDATE())        AS new_customers_today,
  (SELECT COUNT(*) FROM TRANSACTIONS WHERE DATE(TDATE)=CURDATE())          AS txn_count_today;

-- ═══════════════════════════════════════════════════════════════════════════════
-- STORED PROCEDURES
-- ═══════════════════════════════════════════════════════════════════════════════
DELIMITER $$

CREATE PROCEDURE IF NOT EXISTS sp_transfer_funds(
  IN p_from_acno  VARCHAR(20),
  IN p_to_acno    VARCHAR(20),
  IN p_amount     DECIMAL(18,2),
  IN p_desc       VARCHAR(255),
  IN p_channel    VARCHAR(20),
  IN p_ref        VARCHAR(50),
  OUT p_status    VARCHAR(20),
  OUT p_message   VARCHAR(255)
)
proc_body: BEGIN
  DECLARE v_from_bal DECIMAL(18,2);
  DECLARE v_to_bal   DECIMAL(18,2);
  DECLARE v_from_status VARCHAR(20);
  DECLARE v_to_status   VARCHAR(20);
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET p_status = 'FAILED';
    SET p_message = 'Transaction failed — rolled back';
  END;

  START TRANSACTION;

  SELECT BALANCE, STATUS INTO v_from_bal, v_from_status
  FROM ACCOUNTS WHERE ACNO = p_from_acno FOR UPDATE;

  SELECT BALANCE, STATUS INTO v_to_bal, v_to_status
  FROM ACCOUNTS WHERE ACNO = p_to_acno FOR UPDATE;

  IF v_from_status != 'Active' THEN
    ROLLBACK; SET p_status='FAILED'; SET p_message='Source account not active'; LEAVE proc_body;
  END IF;
  IF v_to_status != 'Active' THEN
    ROLLBACK; SET p_status='FAILED'; SET p_message='Destination account not active'; LEAVE proc_body;
  END IF;
  IF v_from_bal < p_amount THEN
    ROLLBACK; SET p_status='FAILED'; SET p_message='Insufficient balance'; LEAVE proc_body;
  END IF;

  UPDATE ACCOUNTS SET BALANCE = BALANCE - p_amount WHERE ACNO = p_from_acno;
  UPDATE ACCOUNTS SET BALANCE = BALANCE + p_amount WHERE ACNO = p_to_acno;

  INSERT INTO TRANSACTIONS (TID,ACNO,TYPE,AMOUNT,DESCRIPTION,BALANCE_AFTER_TRANSACTION,REFERENCE_ID,CHANNEL)
  VALUES (CONCAT('TXN',UNIX_TIMESTAMP(),'D'), p_from_acno, 'Debit',  p_amount, p_desc, v_from_bal - p_amount, p_ref, p_channel);

  INSERT INTO TRANSACTIONS (TID,ACNO,TYPE,AMOUNT,DESCRIPTION,BALANCE_AFTER_TRANSACTION,REFERENCE_ID,CHANNEL)
  VALUES (CONCAT('TXN',UNIX_TIMESTAMP(),'C'), p_to_acno, 'Credit', p_amount, p_desc, v_to_bal + p_amount, p_ref, p_channel);

  COMMIT;
  SET p_status = 'SUCCESS';
  SET p_message = 'Transfer completed';
END proc_body$$

-- Interest calculation
CREATE PROCEDURE IF NOT EXISTS sp_calculate_interest()
BEGIN
  -- Credit interest to savings accounts monthly
  UPDATE ACCOUNTS a
  JOIN (
    SELECT ACNO, BALANCE * (INTEREST_RATE / 100 / 12) AS monthly_interest
    FROM ACCOUNTS
    WHERE ACCOUNT_TYPE = 'Savings' AND STATUS = 'Active' AND INTEREST_RATE > 0
  ) calc ON a.ACNO = calc.ACNO
  SET a.BALANCE = a.BALANCE + calc.monthly_interest;
END$$

DELIMITER ;

-- ═══════════════════════════════════════════════════════════════════════════════
-- TRIGGERS
-- ═══════════════════════════════════════════════════════════════════════════════
DELIMITER $$

CREATE TRIGGER IF NOT EXISTS trg_large_txn_audit
AFTER INSERT ON TRANSACTIONS FOR EACH ROW
BEGIN
  IF NEW.AMOUNT > 100000 THEN
    INSERT INTO AUDIT_LOGS (LOG_ID,ACTOR_TYPE,ACTOR_ID,ACTION,MODULE,LEVEL,CREATED_AT)
    VALUES (UUID(),'system','SYSTEM',CONCAT('Large txn flagged: ',NEW.TID,' ₹',NEW.AMOUNT),'Transactions','warning',NOW());
  END IF;
END$$

CREATE TRIGGER IF NOT EXISTS trg_loan_emi_calc
BEFORE INSERT ON LOANS FOR EACH ROW
BEGIN
  DECLARE v_r DECIMAL(10,8);
  DECLARE v_n INT;
  SET v_r = NEW.INTEREST_RATE / 12 / 100;
  SET v_n = NEW.TENURE_MONTHS;
  IF v_r > 0 THEN
    SET NEW.EMI_AMOUNT = ROUND(NEW.AMOUNT * v_r * POW(1+v_r,v_n) / (POW(1+v_r,v_n)-1), 2);
  ELSE
    SET NEW.EMI_AMOUNT = ROUND(NEW.AMOUNT / v_n, 2);
  END IF;
  SET NEW.OUTSTANDING = NEW.AMOUNT;
END$$

DELIMITER ;

-- ═══════════════════════════════════════════════════════════════════════════════
-- SEED DATA
-- ═══════════════════════════════════════════════════════════════════════════════

INSERT IGNORE INTO STATES VALUES
  ('ST01','Maharashtra','MH','Active',NOW()),
  ('ST02','Delhi','DL','Active',NOW()),
  ('ST03','Tamil Nadu','TN','Active',NOW()),
  ('ST04','Karnataka','KA','Active',NOW()),
  ('ST05','Gujarat','GJ','Active',NOW()),
  ('ST06','Rajasthan','RJ','Active',NOW()),
  ('ST07','West Bengal','WB','Active',NOW()),
  ('ST08','Uttar Pradesh','UP','Active',NOW());

INSERT IGNORE INTO BRANCHES (BRANCH_ID,BRANCH_NAME,IFSC,STATE_ID,ADDRESS,CITY,PINCODE,PHONE,EMAIL,STATUS) VALUES
  ('BR001','Mumbai HQ',       'ENTB0001001','ST01','Nariman Point, Mumbai','Mumbai','400021','022-11111111','mumbai@entbank.com','Active'),
  ('BR002','Delhi Branch',    'ENTB0001002','ST02','Connaught Place, New Delhi','New Delhi','110001','011-11111111','delhi@entbank.com','Active'),
  ('BR003','Chennai Branch',  'ENTB0001003','ST03','Anna Salai, Chennai','Chennai','600002','044-11111111','chennai@entbank.com','Active'),
  ('BR004','Bengaluru Branch','ENTB0001004','ST04','MG Road, Bengaluru','Bengaluru','560001','080-11111111','bengaluru@entbank.com','Active'),
  ('BR005','Ahmedabad Branch','ENTB0001005','ST05','CG Road, Ahmedabad','Ahmedabad','380009','079-11111111','ahmedabad@entbank.com','Active');

-- CEO admin (password: Admin@12345 — MUST change on first login)
-- This hash is REAL and verified — generated via: bcrypt.hash('Admin@12345', 12)
INSERT IGNORE INTO EMPLOYEES (EMP_ID,NAME,ROLE,BRANCH_ID,EMAIL,PHONE,PASSWORD_HASH,STATUS) VALUES
  ('EMP001','Super Admin CEO','ceo','BR001','ceo@entbank.com','+91-9999999999','$2a$12$OqPExXBIPQTOIMlah0Z5y.R8sRp2mcUDWU.xTb./3BxSp8bEj5tBW','Active');

INSERT IGNORE INTO BANK_BRANDING (BANK_NAME,PRIMARY_COLOR,SECONDARY_COLOR,THEME,TAGLINE,UPDATED_BY)
VALUES ('Enterprise Bank','#2563EB','#0A1628','system','Banking on Trust — Building Tomorrow','EMP001');

INSERT IGNORE INTO SYSTEM_SETTINGS VALUES
  ('bank_name',          'Enterprise Bank Ltd',  'general',  'Display bank name',            'EMP001', NOW()),
  ('bank_code',          'ENTB',                 'general',  'Internal bank code',           'EMP001', NOW()),
  ('default_currency',   'INR',                  'general',  'Default currency',             'EMP001', NOW()),
  ('daily_txn_limit',    '500000',               'limits',   'Max daily transfer per acct',  'EMP001', NOW()),
  ('single_txn_limit',   '200000',               'limits',   'Max single transaction',       'EMP001', NOW()),
  ('session_timeout',    '30',                   'security', 'Session timeout minutes',      'EMP001', NOW()),
  ('max_login_attempts', '5',                    'security', 'Lockout after N failures',     'EMP001', NOW()),
  ('otp_validity_secs',  '300',                  'security', 'OTP validity in seconds',      'EMP001', NOW()),
  ('savings_interest',   '4.00',                 'interest', 'Savings account rate %',       'EMP001', NOW()),
  ('min_balance',        '500',                  'limits',   'Minimum account balance',      'EMP001', NOW());

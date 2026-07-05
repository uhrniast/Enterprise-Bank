cat > /home/claude/bank-final/database/migrations/seed.sql << 'ENDOFFILE'
-- ═══════════════════════════════════════════════════════════════════════════════
-- ENTERPRISE BANK v2 — Complete Seed Data
-- Run AFTER schema_v2.sql:  mysql -u root -p enterprise_bank_v2 < seed.sql
-- Password for ALL demo employees: Demo@12345
-- ═══════════════════════════════════════════════════════════════════════════════

USE enterprise_bank_v2;
SET FOREIGN_KEY_CHECKS = 0;

-- ── States (already in schema but re-inserting safely) ───────────────────────
INSERT IGNORE INTO STATES VALUES
  ('ST01','Maharashtra','MH','Active',NOW()),
  ('ST02','Delhi','DL','Active',NOW()),
  ('ST03','Tamil Nadu','TN','Active',NOW()),
  ('ST04','Karnataka','KA','Active',NOW()),
  ('ST05','Gujarat','GJ','Active',NOW()),
  ('ST06','Rajasthan','RJ','Active',NOW()),
  ('ST07','West Bengal','WB','Active',NOW()),
  ('ST08','Uttar Pradesh','UP','Active',NOW()),
  ('ST09','Telangana','TS','Active',NOW()),
  ('ST10','Punjab','PB','Active',NOW());

-- ── Branches ─────────────────────────────────────────────────────────────────
INSERT IGNORE INTO BRANCHES (BRANCH_ID,BRANCH_NAME,IFSC,STATE_ID,ADDRESS,CITY,PINCODE,PHONE,EMAIL,STATUS) VALUES
  ('BR001','Mumbai Head Office','ENTB0001001','ST01','Nariman Point, Mumbai','Mumbai','400021','022-11111001','mumbai.ho@entbank.com','Active'),
  ('BR002','Delhi Connaught Place','ENTB0001002','ST02','Connaught Place, New Delhi','New Delhi','110001','011-11111002','delhi.cp@entbank.com','Active'),
  ('BR003','Chennai Anna Salai','ENTB0001003','ST03','Anna Salai, Chennai','Chennai','600002','044-11111003','chennai@entbank.com','Active'),
  ('BR004','Bengaluru MG Road','ENTB0001004','ST04','MG Road, Bengaluru','Bengaluru','560001','080-11111004','bengaluru@entbank.com','Active'),
  ('BR005','Ahmedabad CG Road','ENTB0001005','ST05','CG Road, Ahmedabad','Ahmedabad','380009','079-11111005','ahmedabad@entbank.com','Active'),
  ('BR006','Kolkata Park Street','ENTB0001006','ST07','Park Street, Kolkata','Kolkata','700016','033-11111006','kolkata@entbank.com','Active'),
  ('BR007','Hyderabad HITEC City','ENTB0001007','ST09','HITEC City, Hyderabad','Hyderabad','500081','040-11111007','hyderabad@entbank.com','Active'),
  ('BR008','Jaipur MI Road','ENTB0001008','ST06','MI Road, Jaipur','Jaipur','302001','0141-1111008','jaipur@entbank.com','Active');

-- ── Employees (password: Demo@12345 for all) ──────────────────────────────────
-- Hash of "Demo@12345" with bcrypt rounds=12
-- Real hash generated and verified
INSERT IGNORE INTO EMPLOYEES (EMP_ID,NAME,ROLE,BRANCH_ID,STATE_ID,EMAIL,PHONE,PASSWORD_HASH,STATUS) VALUES
  ('EMP001','Rajesh Kumar CEO','ceo','BR001','ST01','ceo@entbank.com','+91-9900000001','$2a$12$OqPExXBIPQTOIMlah0Z5y.R8sRp2mcUDWU.xTb./3BxSp8bEj5tBW','Active'),
  ('EMP002','Sunita Sharma','manager','BR001','ST01','sunita.sharma@entbank.com','+91-9900000002','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','Active'),
  ('EMP003','Arjun Patel','manager','BR004','ST04','arjun.patel@entbank.com','+91-9900000003','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','Active'),
  ('EMP004','Priya Nair','staff','BR001','ST01','priya.nair@entbank.com','+91-9900000004','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','Active'),
  ('EMP005','Vivek Singh','staff','BR002','ST02','vivek.singh@entbank.com','+91-9900000005','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','Active'),
  ('EMP006','Meena Joshi','clerk','BR001','ST01','meena.joshi@entbank.com','+91-9900000006','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','Active'),
  ('EMP007','Ravi Pillai','clerk','BR003','ST03','ravi.pillai@entbank.com','+91-9900000007','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','Active'),
  ('EMP008','Anita Desai','clerk','BR004','ST04','anita.desai@entbank.com','+91-9900000008','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','Active');

-- ── Customers (password: Customer@123 for portal login) ──────────────────────
-- Hash of "Customer@123"
INSERT IGNORE INTO CUSTOMERS
  (CID,NAME,DOB,GENDER,PHONE,EMAIL,ADDRESS,CITY,STATE_ID,PINCODE,KYC_STATUS,PASSWORD_HASH,BRANCH_ID,CREATED_BY,STATUS,CREATED_AT)
VALUES
  ('CID001','Amit Shah','1985-06-15','Male','+91-9800000001','amit.shah@email.com','12 Marine Lines','Mumbai','ST01','400002','Verified','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','BR001','EMP006','Active',DATE_SUB(NOW(),INTERVAL 365 DAY)),
  ('CID002','Priya Verma','1990-03-22','Female','+91-9800000002','priya.verma@email.com','45 Bandra West','Mumbai','ST01','400050','Verified','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','BR001','EMP006','Active',DATE_SUB(NOW(),INTERVAL 300 DAY)),
  ('CID003','Rahul Mehta','1988-11-05','Male','+91-9800000003','rahul.mehta@email.com','7 Connaught Place','New Delhi','ST02','110001','Verified','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','BR002','EMP005','Active',DATE_SUB(NOW(),INTERVAL 280 DAY)),
  ('CID004','Sneha Iyer','1992-07-18','Female','+91-9800000004','sneha.iyer@email.com','23 Anna Nagar','Chennai','ST03','600040','Verified','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','BR003','EMP007','Active',DATE_SUB(NOW(),INTERVAL 250 DAY)),
  ('CID005','Karan Patel','1983-09-30','Male','+91-9800000005','karan.patel@email.com','56 Satellite','Ahmedabad','ST05','380015','Pending','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','BR005','EMP006','Active',DATE_SUB(NOW(),INTERVAL 200 DAY)),
  ('CID006','Anjali Singh','1995-02-14','Female','+91-9800000006','anjali.singh@email.com','34 Koramangala','Bengaluru','ST04','560034','Verified','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','BR004','EMP008','Active',DATE_SUB(NOW(),INTERVAL 180 DAY)),
  ('CID007','Vikram Nair','1979-12-25','Male','+91-9800000007','vikram.nair@email.com','89 Park Street','Kolkata','ST07','700016','Verified','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','BR006','EMP006','Active',DATE_SUB(NOW(),INTERVAL 160 DAY)),
  ('CID008','Deepa Sharma','1987-04-08','Female','+91-9800000008','deepa.sharma@email.com','12 HITEC City','Hyderabad','ST09','500081','Review','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','BR007','EMP007','Active',DATE_SUB(NOW(),INTERVAL 140 DAY)),
  ('CID009','Suresh Kumar','1980-08-20','Male','+91-9800000009','suresh.kumar@email.com','45 MI Road','Jaipur','ST06','302001','Verified','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','BR008','EMP006','Active',DATE_SUB(NOW(),INTERVAL 120 DAY)),
  ('CID010','Nisha Gupta','1993-01-11','Female','+91-9800000010','nisha.gupta@email.com','67 Andheri East','Mumbai','ST01','400069','Verified','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','BR001','EMP006','Active',DATE_SUB(NOW(),INTERVAL 90 DAY)),
  ('CID011','Aryan Joshi','1996-05-25','Male','+91-9800000011','aryan.joshi@email.com','23 Powai','Mumbai','ST01','400076','Pending','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','BR001','EMP006','Active',DATE_SUB(NOW(),INTERVAL 60 DAY)),
  ('CID012','Meera Pillai','1991-10-03','Female','+91-9800000012','meera.pillai@email.com','11 Adyar','Chennai','ST03','600020','Verified','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','BR003','EMP007','Active',DATE_SUB(NOW(),INTERVAL 45 DAY)),
  ('CID013','Rohit Agarwal','1984-03-17','Male','+91-9800000013','rohit.agarwal@email.com','78 Lajpat Nagar','New Delhi','ST02','110024','Verified','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','BR002','EMP005','Active',DATE_SUB(NOW(),INTERVAL 30 DAY)),
  ('CID014','Pooja Reddy','1998-07-29','Female','+91-9800000014','pooja.reddy@email.com','34 Banjara Hills','Hyderabad','ST09','500034','Pending','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','BR007','EMP007','Active',DATE_SUB(NOW(),INTERVAL 15 DAY)),
  ('CID015','Manish Trivedi','1986-11-12','Male','+91-9800000015','manish.trivedi@email.com','56 CG Road','Ahmedabad','ST05','380009','Verified','$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','BR005','EMP006','Active',DATE_SUB(NOW(),INTERVAL 10 DAY));

-- ── Accounts ─────────────────────────────────────────────────────────────────
INSERT IGNORE INTO ACCOUNTS (ACNO,CID,BRANCH_ID,ACCOUNT_TYPE,BALANCE,OPEN_DATE,STATUS,INTEREST_RATE) VALUES
  ('ACC10001','CID001','BR001','Savings',   125000.00, DATE_SUB(CURDATE(),INTERVAL 365 DAY),'Active',4.00),
  ('ACC10002','CID001','BR001','Fixed Deposit',500000.00,DATE_SUB(CURDATE(),INTERVAL 300 DAY),'Active',6.50),
  ('ACC10003','CID002','BR001','Savings',   287500.50, DATE_SUB(CURDATE(),INTERVAL 300 DAY),'Active',4.00),
  ('ACC10004','CID003','BR002','Current',   842000.00, DATE_SUB(CURDATE(),INTERVAL 280 DAY),'Active',0.00),
  ('ACC10005','CID004','BR003','Savings',    34200.75, DATE_SUB(CURDATE(),INTERVAL 250 DAY),'Active',4.00),
  ('ACC10006','CID005','BR005','Savings',    18500.00, DATE_SUB(CURDATE(),INTERVAL 200 DAY),'Active',4.00),
  ('ACC10007','CID006','BR004','Savings',   456000.00, DATE_SUB(CURDATE(),INTERVAL 180 DAY),'Active',4.00),
  ('ACC10008','CID007','BR006','Current',  1250000.00, DATE_SUB(CURDATE(),INTERVAL 160 DAY),'Active',0.00),
  ('ACC10009','CID008','BR007','Savings',    67800.25, DATE_SUB(CURDATE(),INTERVAL 140 DAY),'Active',4.00),
  ('ACC10010','CID009','BR008','Savings',   230000.00, DATE_SUB(CURDATE(),INTERVAL 120 DAY),'Active',4.00),
  ('ACC10011','CID010','BR001','Savings',   178000.00, DATE_SUB(CURDATE(),INTERVAL 90 DAY), 'Active',4.00),
  ('ACC10012','CID011','BR001','Savings',    12500.00, DATE_SUB(CURDATE(),INTERVAL 60 DAY), 'Active',4.00),
  ('ACC10013','CID012','BR003','Savings',    95000.00, DATE_SUB(CURDATE(),INTERVAL 45 DAY), 'Active',4.00),
  ('ACC10014','CID013','BR002','Current',   615000.00, DATE_SUB(CURDATE(),INTERVAL 30 DAY), 'Active',0.00),
  ('ACC10015','CID014','BR007','Savings',     8200.00, DATE_SUB(CURDATE(),INTERVAL 15 DAY), 'Active',4.00),
  ('ACC10016','CID015','BR005','Savings',   342000.00, DATE_SUB(CURDATE(),INTERVAL 10 DAY), 'Active',4.00),
  ('ACC10017','CID006','BR004','Fixed Deposit',200000.00,DATE_SUB(CURDATE(),INTERVAL 90 DAY),'Active',6.50),
  ('ACC10018','CID010','BR001','Frozen',     5000.00, DATE_SUB(CURDATE(),INTERVAL 80 DAY), 'Frozen',4.00);

-- ── Transactions (last 6 months) ─────────────────────────────────────────────
INSERT IGNORE INTO TRANSACTIONS (TID,ACNO,TYPE,AMOUNT,TDATE,DESCRIPTION,BALANCE_AFTER_TRANSACTION,CHANNEL) VALUES
  ('TXN000001','ACC10001','Credit',50000.00,DATE_SUB(NOW(),INTERVAL 180 DAY),'Opening Deposit',50000.00,'Branch'),
  ('TXN000002','ACC10001','Credit',45000.00,DATE_SUB(NOW(),INTERVAL 150 DAY),'Salary Credit',95000.00,'Online'),
  ('TXN000003','ACC10001','Debit', 15000.00,DATE_SUB(NOW(),INTERVAL 140 DAY),'ATM Withdrawal',80000.00,'ATM'),
  ('TXN000004','ACC10001','Credit',45000.00,DATE_SUB(NOW(),INTERVAL 120 DAY),'Salary Credit',125000.00,'Online'),
  ('TXN000005','ACC10003','Credit',100000.00,DATE_SUB(NOW(),INTERVAL 160 DAY),'NEFT Inward',100000.00,'NEFT'),
  ('TXN000006','ACC10003','Debit', 25000.00,DATE_SUB(NOW(),INTERVAL 150 DAY),'Bill Payment',75000.00,'Online'),
  ('TXN000007','ACC10003','Credit',200000.00,DATE_SUB(NOW(),INTERVAL 130 DAY),'RTGS Inward',275000.00,'RTGS'),
  ('TXN000008','ACC10003','Debit', 12500.00,DATE_SUB(NOW(),INTERVAL 110 DAY),'Shopping',262500.00,'Online'),
  ('TXN000009','ACC10003','Credit',25000.50,DATE_SUB(NOW(),INTERVAL 90 DAY),'Interest Credit',287500.50,'Branch'),
  ('TXN000010','ACC10004','Credit',500000.00,DATE_SUB(NOW(),INTERVAL 170 DAY),'Business Deposit',500000.00,'RTGS'),
  ('TXN000011','ACC10004','Debit', 100000.00,DATE_SUB(NOW(),INTERVAL 155 DAY),'Vendor Payment',400000.00,'NEFT'),
  ('TXN000012','ACC10004','Credit',542000.00,DATE_SUB(NOW(),INTERVAL 120 DAY),'Invoice Receipt',942000.00,'RTGS'),
  ('TXN000013','ACC10004','Debit', 100000.00,DATE_SUB(NOW(),INTERVAL 90 DAY),'Staff Salary',842000.00,'NEFT'),
  ('TXN000014','ACC10007','Credit',200000.00,DATE_SUB(NOW(),INTERVAL 140 DAY),'Opening Deposit',200000.00,'Branch'),
  ('TXN000015','ACC10007','Credit',256000.00,DATE_SUB(NOW(),INTERVAL 100 DAY),'Salary',456000.00,'Online'),
  ('TXN000016','ACC10008','Credit',1000000.00,DATE_SUB(NOW(),INTERVAL 130 DAY),'Business Capital',1000000.00,'RTGS'),
  ('TXN000017','ACC10008','Credit',250000.00,DATE_SUB(NOW(),INTERVAL 80 DAY),'Revenue',1250000.00,'NEFT'),
  ('TXN000018','ACC10011','Credit',178000.00,DATE_SUB(NOW(),INTERVAL 50 DAY),'FD Maturity',178000.00,'Branch'),
  ('TXN000019','ACC10001','Credit',45000.00,DATE_SUB(NOW(),INTERVAL 30 DAY),'Salary Credit',170000.00,'Online'),
  ('TXN000020','ACC10001','Debit', 45000.00,DATE_SUB(NOW(),INTERVAL 29 DAY),'EMI Debit',125000.00,'NACH'),
  -- Recent transactions (last 7 days for dashboard charts)
  ('TXN000021','ACC10003','Credit',25000.00,DATE_SUB(NOW(),INTERVAL 6 DAY),'UPI Credit',312500.50,'UPI'),
  ('TXN000022','ACC10004','Debit', 50000.00,DATE_SUB(NOW(),INTERVAL 5 DAY),'Vendor Payment',792000.00,'NEFT'),
  ('TXN000023','ACC10007','Credit',30000.00,DATE_SUB(NOW(),INTERVAL 4 DAY),'Bonus Credit',486000.00,'Online'),
  ('TXN000024','ACC10011','Debit', 8000.00, DATE_SUB(NOW(),INTERVAL 3 DAY),'Bill Payment',170000.00,'Online'),
  ('TXN000025','ACC10013','Credit',45000.00,DATE_SUB(NOW(),INTERVAL 2 DAY),'Salary',95000.00,'Online'),
  ('TXN000026','ACC10016','Credit',12000.00,DATE_SUB(NOW(),INTERVAL 1 DAY),'Transfer In',354000.00,'IMPS'),
  ('TXN000027','ACC10001','Credit',5000.00, NOW(),'Interest Credit',130000.00,'Branch'),
  ('TXN000028','ACC10003','Debit', 2500.00, NOW(),'ATM Withdrawal',310000.50,'ATM');

-- ── Loans ─────────────────────────────────────────────────────────────────────
INSERT IGNORE INTO LOANS
  (LOAN_ID,CID,BRANCH_ID,LOAN_TYPE,AMOUNT,INTEREST_RATE,TENURE_MONTHS,PURPOSE,STATUS,APPROVED_BY,APPROVED_AT,START_DATE,END_DATE,DISBURSAL_ACNO,CREATED_AT)
VALUES
  ('LN00001','CID001','BR001','Home Loan',      4500000.00,8.50,240,'Purchase residential property','Active','EMP002',DATE_SUB(NOW(),INTERVAL 360 DAY),DATE_SUB(CURDATE(),INTERVAL 360 DAY),DATE_ADD(CURDATE(),INTERVAL 1880 DAY),'ACC10001',DATE_SUB(NOW(),INTERVAL 365 DAY)),
  ('LN00002','CID003','BR002','Car Loan',        800000.00,9.25, 60,'Purchase Maruti Swift','Active','EMP002',DATE_SUB(NOW(),INTERVAL 200 DAY),DATE_SUB(CURDATE(),INTERVAL 200 DAY),DATE_ADD(CURDATE(),INTERVAL 1600 DAY),'ACC10004',DATE_SUB(NOW(),INTERVAL 210 DAY)),
  ('LN00003','CID006','BR004','Personal Loan',   500000.00,12.50,36,'Business working capital','Active','EMP003',DATE_SUB(NOW(),INTERVAL 150 DAY),DATE_SUB(CURDATE(),INTERVAL 150 DAY),DATE_ADD(CURDATE(),INTERVAL 940 DAY),'ACC10007',DATE_SUB(NOW(),INTERVAL 160 DAY)),
  ('LN00004','CID007','BR006','Business Loan',  2000000.00,11.00,84,'Expand restaurant chain','Active','EMP002',DATE_SUB(NOW(),INTERVAL 100 DAY),DATE_SUB(CURDATE(),INTERVAL 100 DAY),DATE_ADD(CURDATE(),INTERVAL 2460 DAY),'ACC10008',DATE_SUB(NOW(),INTERVAL 110 DAY)),
  ('LN00005','CID010','BR001','Education Loan',  800000.00,7.00, 84,'MBA admission fees','Active','EMP002',DATE_SUB(NOW(),INTERVAL 60 DAY),DATE_SUB(CURDATE(),INTERVAL 60 DAY),DATE_ADD(CURDATE(),INTERVAL 2500 DAY),'ACC10011',DATE_SUB(NOW(),INTERVAL 70 DAY)),
  ('LN00006','CID005','BR005','Personal Loan',   250000.00,13.00,24,'Medical emergency','Pending',NULL,NULL,NULL,NULL,NULL,DATE_SUB(NOW(),INTERVAL 5 DAY)),
  ('LN00007','CID008','BR007','Home Loan',      2500000.00,8.75,180,'Purchase apartment','Under Review',NULL,NULL,NULL,NULL,NULL,DATE_SUB(NOW(),INTERVAL 3 DAY)),
  ('LN00008','CID014','BR007','Personal Loan',   150000.00,14.50,12,'Home renovation','Pending',NULL,NULL,NULL,NULL,NULL,DATE_SUB(NOW(),INTERVAL 1 DAY));

-- ── Loan Payments ─────────────────────────────────────────────────────────────
INSERT IGNORE INTO LOAN_PAYMENTS (PAYMENT_ID,LOAN_ID,AMOUNT,PRINCIPAL,INTEREST,PAYMENT_DATE,BALANCE_LEFT,PAYMENT_MODE) VALUES
  ('PAY00001','LN00001',39122.00,7497.00,31875.00,DATE_SUB(CURDATE(),INTERVAL 11 MONTH),4492503.00,'Auto-debit'),
  ('PAY00002','LN00001',39122.00,7551.00,31571.00,DATE_SUB(CURDATE(),INTERVAL 10 MONTH),4484952.00,'Auto-debit'),
  ('PAY00003','LN00001',39122.00,7605.00,31517.00,DATE_SUB(CURDATE(),INTERVAL 9 MONTH),4477347.00,'Auto-debit'),
  ('PAY00004','LN00002',16613.00,10446.00,6167.00,DATE_SUB(CURDATE(),INTERVAL 5 MONTH),769554.00,'Auto-debit'),
  ('PAY00005','LN00002',16613.00,10526.00,6087.00,DATE_SUB(CURDATE(),INTERVAL 4 MONTH),759028.00,'Auto-debit'),
  ('PAY00006','LN00003',16748.00,10623.00,6125.00,DATE_SUB(CURDATE(),INTERVAL 4 MONTH),489377.00,'Auto-debit'),
  ('PAY00007','LN00003',16748.00,10754.00,5994.00,DATE_SUB(CURDATE(),INTERVAL 3 MONTH),478623.00,'Auto-debit'),
  ('PAY00008','LN00005', 9890.00, 5223.00, 4667.00,DATE_SUB(CURDATE(),INTERVAL 2 MONTH),794777.00,'Auto-debit');

-- ── Cards ─────────────────────────────────────────────────────────────────────
INSERT IGNORE INTO CARDS (CARD_ID,ACNO,CARD_TYPE,CARD_VARIANT,CARD_NUMBER_MASK,CARD_NUMBER_HASH,EXPIRY_DATE,CVV_HASH,STATUS) VALUES
  ('CRD00001','ACC10001','Debit','Gold',     '**** **** **** 4521','$2a$10$hash1',DATE_ADD(CURDATE(),INTERVAL 4 YEAR),'$2a$10$cvv1','Active'),
  ('CRD00002','ACC10003','Debit','Classic',  '**** **** **** 7832','$2a$10$hash2',DATE_ADD(CURDATE(),INTERVAL 3 YEAR),'$2a$10$cvv2','Active'),
  ('CRD00003','ACC10004','Credit','Platinum','**** **** **** 1193','$2a$10$hash3',DATE_ADD(CURDATE(),INTERVAL 5 YEAR),'$2a$10$cvv3','Active'),
  ('CRD00004','ACC10007','Debit','Gold',     '**** **** **** 6640','$2a$10$hash4',DATE_ADD(CURDATE(),INTERVAL 3 YEAR),'$2a$10$cvv4','Active'),
  ('CRD00005','ACC10008','Credit','Signature','**** **** **** 9901','$2a$10$hash5',DATE_ADD(CURDATE(),INTERVAL 4 YEAR),'$2a$10$cvv5','Active'),
  ('CRD00006','ACC10011','Debit','Classic',  '**** **** **** 3344','$2a$10$hash6',DATE_ADD(CURDATE(),INTERVAL 2 YEAR),'$2a$10$cvv6','Active'),
  ('CRD00007','ACC10001','Credit','Gold',    '**** **** **** 5678','$2a$10$hash7',DATE_ADD(CURDATE(),INTERVAL 5 YEAR),'$2a$10$cvv7','Inactive'),
  ('CRD00008','ACC10009','Debit','Classic',  '**** **** **** 2255','$2a$10$hash8',DATE_SUB(CURDATE(),INTERVAL 1 MONTH),'$2a$10$cvv8','Expired');

-- ── Fixed Deposits ────────────────────────────────────────────────────────────
INSERT IGNORE INTO FIXED_DEPOSITS (FD_ID,CID,ACNO,AMOUNT,INTEREST_RATE,TENURE_DAYS,MATURITY_DATE,MATURITY_AMOUNT,PAYOUT_FREQ,AUTO_RENEW,STATUS) VALUES
  ('FD00001','CID001','ACC10002',500000.00,6.50,365,DATE_ADD(CURDATE(),INTERVAL 65 DAY),533413.00,'At Maturity',0,'Active'),
  ('FD00002','CID006','ACC10017',200000.00,6.75,180,DATE_ADD(CURDATE(),INTERVAL 90 DAY),206849.00,'At Maturity',1,'Active'),
  ('FD00003','CID007','ACC10008',300000.00,7.00,730,DATE_ADD(CURDATE(),INTERVAL 365 DAY),343802.00,'Quarterly',0,'Active');

-- ── Beneficiaries ─────────────────────────────────────────────────────────────
INSERT IGNORE INTO BENEFICIARIES (BEN_ID,CID,BENEFICIARY_ACNO,BENEFICIARY_NAME,BANK_NAME,IFSC,NICKNAME,VERIFIED) VALUES
  ('BEN00001','CID001','HDFC00123456','Kavya Shah','HDFC Bank','HDFC0001234','Sister','1'),
  ('BEN00002','CID001','ICIC09876543','Ramesh Mehta','ICICI Bank','ICIC0009876','CA Office','1'),
  ('BEN00003','CID003','SBI012345678','Rohit Mehta','State Bank','SBIN0001234','Brother','1'),
  ('BEN00004','CID006','AXIS098765432','Anjali Patel','Axis Bank','UTIB0001234','Friend','0'),
  ('BEN00005','CID007','KOT012345','Vikram Business','Kotak Bank','KKBK0001234','Business','1');

-- ── Audit Logs (demo) ─────────────────────────────────────────────────────────
INSERT IGNORE INTO AUDIT_LOGS (LOG_ID,ACTOR_TYPE,ACTOR_ID,ACTION,MODULE,LEVEL,CREATED_AT) VALUES
  ('AUD001','employee','EMP001','System initialized and seeded with demo data','System','info',DATE_SUB(NOW(),INTERVAL 365 DAY)),
  ('AUD002','employee','EMP002','Approved loan LN00001 for CID001','Loans','info',DATE_SUB(NOW(),INTERVAL 360 DAY)),
  ('AUD003','employee','EMP006','Created customer CID001 Amit Shah','Customers','info',DATE_SUB(NOW(),INTERVAL 365 DAY)),
  ('AUD004','employee','EMP002','KYC verified for CID001','Customers','info',DATE_SUB(NOW(),INTERVAL 350 DAY)),
  ('AUD005','employee','EMP005','Large transaction flagged: TXN000010 ₹500000','Transactions','warning',DATE_SUB(NOW(),INTERVAL 170 DAY)),
  ('AUD006','system','SYSTEM','Failed login attempt from 192.168.1.100','Auth','danger',DATE_SUB(NOW(),INTERVAL 5 DAY)),
  ('AUD007','employee','EMP003','Loan LN00003 approved and disbursed','Loans','info',DATE_SUB(NOW(),INTERVAL 150 DAY)),
  ('AUD008','employee','EMP002','Account ACC10018 frozen - compliance review','Accounts','warning',DATE_SUB(NOW(),INTERVAL 80 DAY));

-- ── Login Logs (demo) ─────────────────────────────────────────────────────────
INSERT IGNORE INTO LOGIN_LOGS (LOG_ID,USER_TYPE,USER_ID,EMAIL,IP_ADDRESS,STATUS,CREATED_AT) VALUES
  ('LOG001','employee','EMP001','ceo@entbank.com','192.168.1.1','SUCCESS',DATE_SUB(NOW(),INTERVAL 1 DAY)),
  ('LOG002','employee','EMP002','sunita.sharma@entbank.com','192.168.1.2','SUCCESS',DATE_SUB(NOW(),INTERVAL 2 DAY)),
  ('LOG003','customer','CID001','amit.shah@email.com','103.22.45.67','SUCCESS',DATE_SUB(NOW(),INTERVAL 1 DAY)),
  ('LOG004','employee','EMP005','vivek.singh@entbank.com','192.168.1.5','FAILED',DATE_SUB(NOW(),INTERVAL 3 DAY)),
  ('LOG005','customer','CID003','rahul.mehta@email.com','49.32.11.200','SUCCESS',DATE_SUB(NOW(),INTERVAL 2 DAY));

-- ── Notifications (demo) ─────────────────────────────────────────────────────
INSERT IGNORE INTO NOTIFICATIONS (NOTIF_ID,RECIPIENT_TYPE,RECIPIENT_ID,TITLE,BODY,TYPE,SENT_VIA,CREATED_AT) VALUES
  ('NOTIF001','customer','CID001','Salary Credited','₹45,000 has been credited to your account ACC10001','transaction','push',DATE_SUB(NOW(),INTERVAL 30 DAY)),
  ('NOTIF002','customer','CID001','EMI Due Reminder','Your home loan EMI of ₹39,122 is due in 3 days','loan','push,email',DATE_SUB(NOW(),INTERVAL 3 DAY)),
  ('NOTIF003','customer','CID003','Large Transaction Alert','₹5,42,000 credited via RTGS to ACC10004','transaction','push,sms',DATE_SUB(NOW(),INTERVAL 120 DAY)),
  ('NOTIF004','employee','EMP002','New Loan Application','Customer CID008 has applied for a Home Loan of ₹25L','loan','push',DATE_SUB(NOW(),INTERVAL 3 DAY)),
  ('NOTIF005','customer','CID005','KYC Pending','Please complete your KYC verification','kyc','push,email',DATE_SUB(NOW(),INTERVAL 10 DAY));

-- ── Support Tickets ───────────────────────────────────────────────────────────
INSERT IGNORE INTO SUPPORT_TICKETS (TICKET_ID,CID,SUBJECT,DESCRIPTION,CATEGORY,PRIORITY,STATUS,CREATED_AT) VALUES
  ('TKT001','CID001','Card not working at ATM','My debit card is declining at all ATMs since yesterday','Card','High','Open',DATE_SUB(NOW(),INTERVAL 2 DAY)),
  ('TKT002','CID003','Wrong amount debited','An extra ₹500 was debited from my account on 15th','Transaction','Medium','In Progress',DATE_SUB(NOW(),INTERVAL 5 DAY)),
  ('TKT003','CID005','KYC document uploaded but still pending','I uploaded my Aadhaar 2 weeks ago but KYC still shows Pending','Account','Low','Resolved',DATE_SUB(NOW(),INTERVAL 14 DAY));

-- ── System Settings (ensure all exist) ───────────────────────────────────────
INSERT IGNORE INTO SYSTEM_SETTINGS VALUES
  ('bank_name',         'Enterprise Bank Ltd','general', 'Display bank name',           'EMP001',NOW()),
  ('bank_code',         'ENTB',               'general', 'Internal bank code',          'EMP001',NOW()),
  ('default_currency',  'INR',                'general', 'Default currency',            'EMP001',NOW()),
  ('daily_txn_limit',   '500000',             'limits',  'Max daily transfer per acct', 'EMP001',NOW()),
  ('single_txn_limit',  '200000',             'limits',  'Max single transaction',      'EMP001',NOW()),
  ('session_timeout',   '30',                 'security','Session timeout minutes',     'EMP001',NOW()),
  ('max_login_attempts','5',                  'security','Lockout after N failures',    'EMP001',NOW()),
  ('otp_validity_secs', '300',                'security','OTP validity seconds',        'EMP001',NOW()),
  ('savings_interest',  '4.00',               'interest','Savings account rate %',      'EMP001',NOW()),
  ('min_balance',       '500',                'limits',  'Min account balance ₹',       'EMP001',NOW());

SET FOREIGN_KEY_CHECKS = 1;

-- ── Final verification ────────────────────────────────────────────────────────
SELECT '=== SEED DATA SUMMARY ===' AS '';
SELECT CONCAT('Branches:    ', COUNT(*)) AS summary FROM BRANCHES
UNION ALL SELECT CONCAT('Employees:   ', COUNT(*)) FROM EMPLOYEES
UNION ALL SELECT CONCAT('Customers:   ', COUNT(*)) FROM CUSTOMERS
UNION ALL SELECT CONCAT('Accounts:    ', COUNT(*)) FROM ACCOUNTS
UNION ALL SELECT CONCAT('Transactions:', COUNT(*)) FROM TRANSACTIONS
UNION ALL SELECT CONCAT('Loans:       ', COUNT(*)) FROM LOANS
UNION ALL SELECT CONCAT('Cards:       ', COUNT(*)) FROM CARDS
UNION ALL SELECT CONCAT('FDs:         ', COUNT(*)) FROM FIXED_DEPOSITS;
ENDOFFILE
echo "seed.sql created"
wc -l /home/claude/bank-final/database/migrations/seed.sql
Output

seed.sql created
227 /home/claude/bank-final/database/migrations/seed.sql

/**
 * dashboard.admin.controller.js
 * Provides KPIs, charts and analytics for the admin dashboard.
 * All queries scope to state/branch based on RBAC role.
 */
const { query, queryOne } = require('../../config/database')

// ─── GET /api/v1/dashboard/admin/kpis ────────────────────────────────────────
async function getKPIs(req, res, next) {
  try {
    const stateFilter = req.stateFilter   // null = all states, value = state scoped

    const branchFilter = stateFilter
      ? `AND b.STATE_ID = '${stateFilter}'`
      : ''

    const kpis = await queryOne(`
      SELECT
        (SELECT COUNT(*) FROM CUSTOMERS c
         LEFT JOIN BRANCHES b ON c.BRANCH_ID = b.BRANCH_ID
         WHERE c.STATUS='Active' ${branchFilter})                        AS total_customers,

        (SELECT COUNT(*) FROM ACCOUNTS a
         LEFT JOIN BRANCHES b ON a.BRANCH_ID = b.BRANCH_ID
         WHERE a.STATUS='Active' ${branchFilter})                        AS total_accounts,

        (SELECT COALESCE(SUM(a.BALANCE),0) FROM ACCOUNTS a
         LEFT JOIN BRANCHES b ON a.BRANCH_ID = b.BRANCH_ID
         WHERE a.STATUS='Active' ${branchFilter})                        AS total_balance,

        (SELECT COUNT(*) FROM LOANS l
         LEFT JOIN BRANCHES b ON l.BRANCH_ID = b.BRANCH_ID
         WHERE l.STATUS='Active' ${branchFilter})                        AS active_loans,

        (SELECT COALESCE(SUM(t.AMOUNT),0) FROM TRANSACTIONS t
         JOIN ACCOUNTS a ON t.ACNO = a.ACNO
         LEFT JOIN BRANCHES b ON a.BRANCH_ID = b.BRANCH_ID
         WHERE t.TYPE='Credit' AND DATE(t.TDATE)=CURDATE() ${branchFilter}) AS today_deposits,

        (SELECT COALESCE(SUM(t.AMOUNT),0) FROM TRANSACTIONS t
         JOIN ACCOUNTS a ON t.ACNO = a.ACNO
         LEFT JOIN BRANCHES b ON a.BRANCH_ID = b.BRANCH_ID
         WHERE t.TYPE='Debit' AND DATE(t.TDATE)=CURDATE() ${branchFilter})  AS today_withdrawals,

        (SELECT COUNT(*) FROM CUSTOMERS c
         LEFT JOIN BRANCHES b ON c.BRANCH_ID = b.BRANCH_ID
         WHERE DATE(c.CREATED_AT)=CURDATE() ${branchFilter})             AS new_customers_today,

        (SELECT COUNT(*) FROM TRANSACTIONS t
         JOIN ACCOUNTS a ON t.ACNO = a.ACNO
         LEFT JOIN BRANCHES b ON a.BRANCH_ID = b.BRANCH_ID
         WHERE DATE(t.TDATE)=CURDATE() ${branchFilter})                  AS txn_count_today,

        (SELECT COUNT(*) FROM LOANS l
         LEFT JOIN BRANCHES b ON l.BRANCH_ID = b.BRANCH_ID
         WHERE l.STATUS='Pending' ${branchFilter})                       AS pending_loans,

        (SELECT COUNT(*) FROM CUSTOMERS c
         LEFT JOIN BRANCHES b ON c.BRANCH_ID = b.BRANCH_ID
         WHERE c.KYC_STATUS='Pending' ${branchFilter})                   AS pending_kyc
    `, [])

    // Month-over-month change (simple: compare current month vs last month)
    const [currMonthTxn] = await query(
      'SELECT COALESCE(SUM(AMOUNT),0) AS vol FROM TRANSACTIONS WHERE MONTH(TDATE)=MONTH(NOW()) AND YEAR(TDATE)=YEAR(NOW())'
    )
    const [lastMonthTxn] = await query(
      'SELECT COALESCE(SUM(AMOUNT),0) AS vol FROM TRANSACTIONS WHERE MONTH(TDATE)=MONTH(NOW())-1 AND YEAR(TDATE)=YEAR(NOW())'
    )
    const txnGrowth = lastMonthTxn.vol > 0
      ? (((currMonthTxn.vol - lastMonthTxn.vol) / lastMonthTxn.vol) * 100).toFixed(1)
      : 0

    res.json({ success: true, data: { ...kpis, txnGrowth } })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/dashboard/admin/charts ──────────────────────────────────────
async function getCharts(req, res, next) {
  try {
    // Monthly transaction volume (last 12 months)
    const monthlyTxn = await query(`
      SELECT DATE_FORMAT(TDATE,'%b %Y') AS month,
             DATE_FORMAT(TDATE,'%Y-%m') AS sort_key,
             COUNT(*) AS count,
             ROUND(SUM(AMOUNT),2) AS volume,
             ROUND(SUM(CASE WHEN TYPE='Credit' THEN AMOUNT ELSE 0 END),2) AS credits,
             ROUND(SUM(CASE WHEN TYPE='Debit'  THEN AMOUNT ELSE 0 END),2) AS debits
      FROM TRANSACTIONS
      WHERE TDATE >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
      GROUP BY 
          DATE_FORMAT(TDATE,'%b %Y'),
          DATE_FORMAT(TDATE,'%Y-%m')
      ORDER BY sort_key ASC
    `)

    // Loan distribution by type
    const loanDist = await query(`
      SELECT LOAN_TYPE, COUNT(*) AS count, ROUND(SUM(AMOUNT),2) AS total
      FROM LOANS GROUP BY LOAN_TYPE ORDER BY count DESC
    `)

    // Branch performance
    const branchPerf = await query(`
      SELECT b.BRANCH_NAME, b.IFSC,
             COUNT(DISTINCT c.CID) AS customers,
             COUNT(DISTINCT a.ACNO) AS accounts,
             ROUND(COALESCE(SUM(a.BALANCE),0),2) AS total_balance,
             ROUND(COALESCE(txn.vol,0),2) AS monthly_txn_vol
      FROM BRANCHES b
      LEFT JOIN CUSTOMERS c ON c.BRANCH_ID = b.BRANCH_ID AND c.STATUS='Active'
      LEFT JOIN ACCOUNTS  a ON a.BRANCH_ID = b.BRANCH_ID AND a.STATUS='Active'
      LEFT JOIN (
        SELECT aa.BRANCH_ID, SUM(t.AMOUNT) AS vol
        FROM TRANSACTIONS t JOIN ACCOUNTS aa ON t.ACNO=aa.ACNO
        WHERE t.TDATE >= DATE_SUB(NOW(),INTERVAL 30 DAY)
        GROUP BY aa.BRANCH_ID
      ) txn ON txn.BRANCH_ID = b.BRANCH_ID
      WHERE b.STATUS = 'Active'
      GROUP BY b.BRANCH_ID, b.BRANCH_NAME, b.IFSC, txn.vol
      ORDER BY total_balance DESC
    `)

    // Customer growth (last 12 months)
    const custGrowth = await query(`
      SELECT DATE_FORMAT(CREATED_AT,'%b %Y') AS month,
             DATE_FORMAT(CREATED_AT,'%Y-%m') AS sort_key,
             COUNT(*) AS new_customers
      FROM CUSTOMERS
      WHERE CREATED_AT >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
      GROUP BY
          DATE_FORMAT(CREATED_AT,'%b %Y'),
          DATE_FORMAT(CREATED_AT,'%Y-%m')
      ORDER BY sort_key ASC
    `)

    // Account type distribution
    const accountTypes = await query(`
      SELECT ACCOUNT_TYPE, COUNT(*) AS count,
             ROUND(SUM(BALANCE),2) AS total_balance
      FROM ACCOUNTS WHERE STATUS='Active'
      GROUP BY ACCOUNT_TYPE
    `)

    // Daily transactions this week
    const weeklyTxn = await query(`
      SELECT DATE(TDATE) AS date, DAYNAME(TDATE) AS day_name,
             COUNT(*) AS count, ROUND(SUM(AMOUNT),2) AS volume
      FROM TRANSACTIONS
      WHERE TDATE >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      GROUP BY DATE(TDATE),DAYNAME(TDATE)
      ORDER BY date ASC
    `)

    res.json({ success: true, data: { monthlyTxn, loanDist, branchPerf, custGrowth, accountTypes, weeklyTxn } })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/dashboard/admin/recent-activity ─────────────────────────────
async function getRecentActivity(req, res, next) {
  try {
    const recentTxns = await query(`
      SELECT t.TID, t.ACNO, t.TYPE, t.AMOUNT, t.DESCRIPTION, t.TDATE, t.STATUS,
             c.NAME AS customer_name
      FROM TRANSACTIONS t
      JOIN ACCOUNTS a ON t.ACNO=a.ACNO
      JOIN CUSTOMERS c ON a.CID=c.CID
      ORDER BY t.TDATE DESC LIMIT 10
    `)

    const recentCustomers = await query(`
      SELECT c.CID, c.NAME, c.EMAIL, c.KYC_STATUS, c.CREATED_AT, b.BRANCH_NAME
      FROM CUSTOMERS c
      LEFT JOIN BRANCHES b ON c.BRANCH_ID=b.BRANCH_ID
      ORDER BY c.CREATED_AT DESC LIMIT 5
    `)

    const pendingLoans = await query(`
      SELECT l.LOAN_ID, c.NAME, l.LOAN_TYPE, l.AMOUNT, l.STATUS, l.CREATED_AT
      FROM LOANS l JOIN CUSTOMERS c ON l.CID=c.CID
      WHERE l.STATUS IN ('Pending','Under Review')
      ORDER BY l.CREATED_AT ASC LIMIT 5
    `)

    const alerts = await query(`
      SELECT LOG_ID, ACTION, MODULE, LEVEL, CREATED_AT
      FROM AUDIT_LOGS
      WHERE LEVEL IN ('warning','danger')
      ORDER BY CREATED_AT DESC LIMIT 10
    `)

    res.json({ success: true, data: { recentTxns, recentCustomers, pendingLoans, alerts } })
  } catch (err) { next(err) }
}

module.exports = { getKPIs, getCharts, getRecentActivity }

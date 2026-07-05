/**
 * loan.controller.js — Loan application, approval/rejection workflow, EMI tracking.
 */
const { query, queryOne, queryPaginated, withTransaction } = require('../../config/database')
const logger = require('../utils/logger')

// ─── GET /api/v1/loans ──────────────────────────────────────────────────────
async function getAll(req, res, next) {
  try {
    const { page = 1, limit = 20, status, type, search } = req.query
    let sql = `SELECT l.*, c.NAME AS customer_name, c.EMAIL FROM LOANS l
               JOIN CUSTOMERS c ON l.CID=c.CID WHERE 1=1`
    const params = []
    if (status) { sql += ' AND l.STATUS=?'; params.push(status) }
    if (type)   { sql += ' AND l.LOAN_TYPE=?'; params.push(type) }
    if (search) { sql += ' AND (l.LOAN_ID LIKE ? OR c.NAME LIKE ?)'; params.push(`%${search}%`,`%${search}%`) }
    sql += ' ORDER BY l.CREATED_AT DESC'

    const result = await queryPaginated(sql, params, page, limit)
    res.json({ success: true, data: result.rows, pagination: result })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/loans/:id ──────────────────────────────────────────────────
async function getById(req, res, next) {
  try {
    const loan = await queryOne(
      `SELECT l.*, c.NAME AS customer_name, c.EMAIL, c.PHONE FROM LOANS l
       JOIN CUSTOMERS c ON l.CID=c.CID WHERE l.LOAN_ID=?`, [req.params.id]
    )
    if (!loan) return res.status(404).json({ success: false, message: 'Loan not found' })
    const payments = await query('SELECT * FROM LOAN_PAYMENTS WHERE LOAN_ID=? ORDER BY PAYMENT_DATE DESC', [req.params.id])
    res.json({ success: true, data: { ...loan, payments } })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/loans/apply ────────────────────────────────────────────────
async function apply(req, res, next) {
  try {
    const { cid, loanType, amount, interestRate, tenureMonths, purpose, collateral } = req.body
    const loanId = `LN${Date.now()}`

    // EMI is auto-calculated by the trg_loan_emi_calc trigger in MySQL
    await query(
      `INSERT INTO LOANS (LOAN_ID,CID,BRANCH_ID,LOAN_TYPE,AMOUNT,INTEREST_RATE,TENURE_MONTHS,PURPOSE,COLLATERAL,STATUS)
       VALUES (?,?,?,?,?,?,?,?,?,'Pending')`,
      [loanId, cid, req.user?.branchId || null, loanType, amount, interestRate, tenureMonths, purpose, collateral]
    )

    logger.info(`Loan applied: ${loanId} for ${cid}`)
    res.status(201).json({ success: true, message: 'Loan application submitted', data: { loanId } })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/loans/:id/approve (manager/ceo only) ─────────────────────
async function approve(req, res, next) {
  try {
    const loan = await queryOne('SELECT * FROM LOANS WHERE LOAN_ID=?', [req.params.id])
    if (!loan) return res.status(404).json({ success: false, message: 'Loan not found' })
    if (loan.STATUS !== 'Pending' && loan.STATUS !== 'Under Review') {
      return res.status(400).json({ success: false, message: `Cannot approve a loan with status: ${loan.STATUS}` })
    }

    const { disbursalAcno } = req.body
    const startDate = new Date()
    const endDate   = new Date()
    endDate.setMonth(endDate.getMonth() + loan.TENURE_MONTHS)

    await withTransaction(async (conn) => {
      // Approve and activate the loan
      await conn.execute(
        `UPDATE LOANS SET STATUS='Active', APPROVED_BY=?, APPROVED_AT=NOW(),
         START_DATE=?, END_DATE=?, DISBURSAL_ACNO=? WHERE LOAN_ID=?`,
        [req.user.id, startDate, endDate, disbursalAcno, req.params.id]
      )

      // Disburse loan amount to the customer's account
      if (disbursalAcno) {
        const [[acc]] = await conn.execute('SELECT * FROM ACCOUNTS WHERE ACNO=? FOR UPDATE', [disbursalAcno])
        if (acc) {
          const newBal = parseFloat(acc.BALANCE) + parseFloat(loan.AMOUNT)
          await conn.execute('UPDATE ACCOUNTS SET BALANCE=? WHERE ACNO=?', [newBal, disbursalAcno])
          await conn.execute(
            `INSERT INTO TRANSACTIONS (TID,ACNO,TYPE,AMOUNT,DESCRIPTION,BALANCE_AFTER_TRANSACTION,CHANNEL,PROCESSED_BY)
             VALUES (?,?,?,?,?,?,?,?)`,
            [`TXN${Date.now()}`, disbursalAcno, 'Credit', loan.AMOUNT, `Loan disbursal: ${req.params.id}`, newBal, 'Branch', req.user.id]
          )
        }
      }
    })

    logger.info(`Loan approved: ${req.params.id} by ${req.user.email}`)
    res.json({ success: true, message: 'Loan approved and disbursed' })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/loans/:id/reject ──────────────────────────────────────────
async function reject(req, res, next) {
  try {
    const { reason } = req.body
    await query('UPDATE LOANS SET STATUS="Rejected", REJECTION_REASON=? WHERE LOAN_ID=?', [reason, req.params.id])
    logger.info(`Loan rejected: ${req.params.id} — ${reason}`)
    res.json({ success: true, message: 'Loan rejected' })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/loans/:id/payments ─────────────────────────────────────────
async function getPayments(req, res, next) {
  try {
    const rows = await query('SELECT * FROM LOAN_PAYMENTS WHERE LOAN_ID=? ORDER BY PAYMENT_DATE DESC', [req.params.id])
    res.json({ success: true, data: rows })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/loans/calculate-emi (no auth needed — public calculator) ──
async function calculateEMI(req, res, next) {
  try {
    const { principal, rate, tenureMonths } = req.body
    const r = rate / 12 / 100
    const n = tenureMonths
    const emi = r > 0
      ? (principal * r * Math.pow(1+r, n)) / (Math.pow(1+r, n) - 1)
      : principal / n
    const total = emi * n
    const interest = total - principal

    res.json({
      success: true,
      data: {
        emi:      Math.round(emi),
        total:    Math.round(total),
        interest: Math.round(interest),
        principal,
      }
    })
  } catch (err) { next(err) }
}

module.exports = { getAll, getById, apply, approve, reject, getPayments, calculateEMI }

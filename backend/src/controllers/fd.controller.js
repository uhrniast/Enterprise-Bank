/**
 * fd.controller.js — Fixed Deposits and Recurring Deposits (customer portal).
 */
const { withTransaction, query, queryOne } = require('../../config/database')
const logger = require('../utils/logger')

// ─── POST /api/v1/fd/create ───────────────────────────────────────────────────
async function createFD(req, res, next) {
  try {
    const cid = req.customer.id
    const { acno, amount, tenureDays, interestRate = 6.5, payoutFreq = 'At Maturity', autoRenew = false } = req.body

    const acc = await queryOne('SELECT * FROM ACCOUNTS WHERE ACNO=? AND CID=?', [acno, cid])
    if (!acc) return res.status(403).json({ success: false, message: 'Account not found' })
    if (parseFloat(acc.BALANCE) < parseFloat(amount)) {
      return res.status(400).json({ success: false, message: 'Insufficient balance to open this FD' })
    }

    const maturityDate = new Date()
    maturityDate.setDate(maturityDate.getDate() + tenureDays)
    const maturityAmount = amount * Math.pow(1 + interestRate/100/4, (tenureDays/365)*4)  // quarterly compounding

    const fdId = `FD${Date.now()}`
    await withTransaction(async (conn) => {
      const [[a]] = await conn.execute('SELECT * FROM ACCOUNTS WHERE ACNO=? FOR UPDATE', [acno])
      const newBal = parseFloat(a.BALANCE) - parseFloat(amount)
      await conn.execute('UPDATE ACCOUNTS SET BALANCE=? WHERE ACNO=?', [newBal, acno])

      await conn.execute(
        `INSERT INTO FIXED_DEPOSITS (FD_ID,CID,ACNO,AMOUNT,INTEREST_RATE,TENURE_DAYS,MATURITY_DATE,MATURITY_AMOUNT,PAYOUT_FREQ,AUTO_RENEW,STATUS)
         VALUES (?,?,?,?,?,?,?,?,?,?,'Active')`,
        [fdId, cid, acno, amount, interestRate, tenureDays, maturityDate, maturityAmount.toFixed(2), payoutFreq, autoRenew ? 1 : 0]
      )
      await conn.execute(
        `INSERT INTO TRANSACTIONS (TID,ACNO,TYPE,AMOUNT,DESCRIPTION,BALANCE_AFTER_TRANSACTION,CHANNEL)
         VALUES (?,?,?,?,?,?,?)`,
        [`TXN${Date.now()}`, acno, 'Debit', amount, `Fixed Deposit opened: ${fdId}`, newBal, 'Online']
      )
    })

    logger.info(`FD created: ${fdId} ₹${amount} for ${cid}`)
    res.status(201).json({ success: true, message: 'Fixed Deposit created', data: { fdId, maturityDate, maturityAmount: maturityAmount.toFixed(2) } })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/fd ────────────────────────────────────────────────────────────
async function getAll(req, res, next) {
  try {
    const rows = await query('SELECT * FROM FIXED_DEPOSITS WHERE CID=? ORDER BY CREATED_AT DESC', [req.customer.id])
    res.json({ success: true, data: rows })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/fd/:id/close (premature withdrawal) ────────────────────────
async function closeFD(req, res, next) {
  try {
    const fd = await queryOne('SELECT * FROM FIXED_DEPOSITS WHERE FD_ID=? AND CID=?', [req.params.id, req.customer.id])
    if (!fd) return res.status(404).json({ success: false, message: 'FD not found' })
    if (fd.STATUS !== 'Active') return res.status(400).json({ success: false, message: 'FD is not active' })

    // Premature closure penalty: 1% reduction in interest (simplified)
    const isPremature = new Date(fd.MATURITY_DATE) > new Date()
    const payoutAmount = isPremature ? parseFloat(fd.AMOUNT) * 1.02 : parseFloat(fd.MATURITY_AMOUNT)

    await withTransaction(async (conn) => {
      const [[a]] = await conn.execute('SELECT * FROM ACCOUNTS WHERE ACNO=? FOR UPDATE', [fd.ACNO])
      const newBal = parseFloat(a.BALANCE) + payoutAmount
      await conn.execute('UPDATE ACCOUNTS SET BALANCE=? WHERE ACNO=?', [newBal, fd.ACNO])
      await conn.execute('UPDATE FIXED_DEPOSITS SET STATUS=? WHERE FD_ID=?', [isPremature ? 'Premature' : 'Matured', fd.FD_ID])
      await conn.execute(
        `INSERT INTO TRANSACTIONS (TID,ACNO,TYPE,AMOUNT,DESCRIPTION,BALANCE_AFTER_TRANSACTION,CHANNEL) VALUES (?,?,?,?,?,?,?)`,
        [`TXN${Date.now()}`, fd.ACNO, 'Credit', payoutAmount.toFixed(2), `FD closure: ${fd.FD_ID}`, newBal, 'Online']
      )
    })

    res.json({ success: true, message: isPremature ? 'FD closed prematurely' : 'FD matured and closed', data: { payoutAmount: payoutAmount.toFixed(2) } })
  } catch (err) { next(err) }
}

module.exports = { createFD, getAll, closeFD }

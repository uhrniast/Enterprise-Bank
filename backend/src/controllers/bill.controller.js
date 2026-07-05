/**
 * bill.controller.js — Bill payments, mobile recharge (customer portal).
 * In production this would integrate with a biller aggregator API (e.g. Bharat BillPay).
 * Here we simulate success and move funds from the customer's account.
 */
const { withTransaction, query, queryOne } = require('../../config/database')
const logger = require('../utils/logger')

// ─── POST /api/v1/bills/pay ──────────────────────────────────────────────────
async function pay(req, res, next) {
  try {
    const cid = req.customer.id
    const { acno, billerType, billerName, consumerNo, amount } = req.body

    const acc = await queryOne('SELECT * FROM ACCOUNTS WHERE ACNO=? AND CID=?', [acno, cid])
    if (!acc) return res.status(403).json({ success: false, message: 'Account not found' })
    if (parseFloat(acc.BALANCE) < parseFloat(amount)) {
      return res.status(400).json({ success: false, message: 'Insufficient balance' })
    }

    const billId = `BILL${Date.now()}`
    const result = await withTransaction(async (conn) => {
      const [[a]] = await conn.execute('SELECT * FROM ACCOUNTS WHERE ACNO=? FOR UPDATE', [acno])
      const newBal = parseFloat(a.BALANCE) - parseFloat(amount)
      await conn.execute('UPDATE ACCOUNTS SET BALANCE=? WHERE ACNO=?', [newBal, acno])

      await conn.execute(
        `INSERT INTO BILL_PAYMENTS (BILL_ID,CID,ACNO,BILLER_TYPE,BILLER_NAME,CONSUMER_NO,AMOUNT,STATUS,PAID_AT)
         VALUES (?,?,?,?,?,?,?,'Success',NOW())`,
        [billId, cid, acno, billerType, billerName, consumerNo, amount]
      )
      await conn.execute(
        `INSERT INTO TRANSACTIONS (TID,ACNO,TYPE,AMOUNT,DESCRIPTION,BALANCE_AFTER_TRANSACTION,CHANNEL)
         VALUES (?,?,?,?,?,?,?)`,
        [`TXN${Date.now()}`, acno, 'Debit', amount, `Bill Payment: ${billerName} (${billerType})`, newBal, 'Online']
      )
      return { newBal }
    })

    logger.info(`Bill paid: ${billId} ₹${amount} by customer ${cid}`)
    res.json({ success: true, message: 'Bill payment successful', data: { billId, ...result } })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/bills/history ───────────────────────────────────────────────
async function history(req, res, next) {
  try {
    const rows = await query('SELECT * FROM BILL_PAYMENTS WHERE CID=? ORDER BY CREATED_AT DESC LIMIT 50', [req.customer.id])
    res.json({ success: true, data: rows })
  } catch (err) { next(err) }
}

module.exports = { pay, history }

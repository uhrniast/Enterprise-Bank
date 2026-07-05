/**
 * database.js — MySQL connection pool
 * All database access goes through this module.
 * Uses mysql2/promise for async/await support.
 */
require('dotenv').config()
const mysql  = require('mysql2/promise')
const logger = require('../src/utils/logger')

let pool = null

// ─── Create the pool ──────────────────────────────────────────────────────────
async function connectDB() {
  pool = mysql.createPool({
    host:               process.env.DB_HOST     || 'localhost',
    port:          +(   process.env.DB_PORT     || 3306),
    user:               process.env.DB_USER     || 'root',
    password:           process.env.DB_PASSWORD || '',
    database:           process.env.DB_NAME     || 'enterprise_bank_v2',
    waitForConnections: true,
    connectionLimit: +( process.env.DB_POOL_MAX || 15),
    queueLimit:         0,
    timezone:           '+05:30',
    charset:            'utf8mb4',
    // Security: disable multi-statements to prevent SQL injection
    multipleStatements: false,
    // Enable named placeholders for readability
    namedPlaceholders:  false,
  })

  // Verify the connection works
  const conn = await pool.getConnection()
  logger.info(`✅  MySQL connected to ${process.env.DB_NAME} on ${process.env.DB_HOST}`)
  conn.release()
  return pool
}

function getPool() {
  if (!pool) throw new Error('Database not initialised. Call connectDB() first.')
  return pool
}

// ─── Safe query wrapper ───────────────────────────────────────────────────────
// ALWAYS use parameterised queries — never string-concatenate user input into SQL.
// ✅ CORRECT:   query('SELECT * FROM CUSTOMERS WHERE EMAIL = ?', [email])
// ❌ INCORRECT: query(`SELECT * FROM CUSTOMERS WHERE EMAIL = '${email}'`)
async function query(sql, params = []) {
  // mysql2 throws if any bind parameter is `undefined` (it requires explicit `null`).
  // Controllers often destructure optional body fields that may be absent —
  // rather than hunt every call site, normalise here once, centrally.
  const safeParams = params.map(p => (p === undefined ? null : p))
  const [rows] = await getPool().execute(sql, safeParams)
  return rows
}

// ─── Single-row helper ────────────────────────────────────────────────────────
async function queryOne(sql, params = []) {
  const rows = await query(sql, params)
  return rows[0] || null
}

// ─── Transaction wrapper ──────────────────────────────────────────────────────
// Automatically commits on success and rolls back on any error.
// Usage: await withTransaction(async conn => { ... })
async function withTransaction(fn) {
  const rawConn = await getPool().getConnection()
  await rawConn.beginTransaction()

  // Wrap execute() so the same undefined→null safety net applies inside transactions
  const conn = {
    execute: (sql, params = []) => rawConn.execute(sql, params.map(p => (p === undefined ? null : p))),
  }

  try {
    const result = await fn(conn)
    await rawConn.commit()
    return result
  } catch (err) {
    await rawConn.rollback()
    throw err
  } finally {
    rawConn.release()
  }
}

// ─── Paginated query helper ───────────────────────────────────────────────────
// Returns { rows, total, page, limit, pages }
//
// NOTE: MySQL 8's server-side prepared-statement protocol (used by mysql2's
// .execute()) does not reliably accept LIMIT/OFFSET as bound `?` parameters —
// this throws "Incorrect arguments to mysqld_stmt_execute" on many setups.
// Since limit/page are always coerced to integers here (never raw user SQL),
// it's safe to inline them directly instead of binding them.
async function queryPaginated(sql, params, page = 1, limit = 20) {
  const safeLimit  = Math.max(1, Math.min(500, parseInt(limit, 10) || 20))
  const safePage   = Math.max(1, parseInt(page, 10) || 1)
  const safeOffset = (safePage - 1) * safeLimit

  const countSql = sql.replace(/^SELECT /i, 'SELECT SQL_CALC_FOUND_ROWS ')
  const rows     = await query(`${countSql} LIMIT ${safeLimit} OFFSET ${safeOffset}`, params)
  const [found]  = await query('SELECT FOUND_ROWS() AS total')

  return {
    rows,
    total: found.total,
    page:  safePage,
    limit: safeLimit,
    pages: Math.ceil(found.total / safeLimit),
  }
}

module.exports = { connectDB, getPool, query, queryOne, withTransaction, queryPaginated }

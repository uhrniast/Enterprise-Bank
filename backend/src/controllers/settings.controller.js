/**
 * settings.controller.js — System configuration + database backup/restore.
 * Backup/restore restricted to CEO only (enforced at route level).
 */
const { exec } = require('child_process')
const path = require('path')
const fs   = require('fs')
const { query } = require('../../config/database')
const logger = require('../utils/logger')

// ─── GET /api/v1/settings ────────────────────────────────────────────────────
async function getAll(req, res, next) {
  try {
    const rows = await query('SELECT * FROM SYSTEM_SETTINGS ORDER BY CATEGORY, SETTING_KEY')
    // Group by category for easier frontend rendering
    const grouped = rows.reduce((acc, row) => {
      (acc[row.CATEGORY] ||= []).push(row)
      return acc
    }, {})
    res.json({ success: true, data: grouped })
  } catch (err) { next(err) }
}

// ─── PUT /api/v1/settings/:key ───────────────────────────────────────────────
async function update(req, res, next) {
  try {
    const { value } = req.body
    await query(
      'UPDATE SYSTEM_SETTINGS SET SETTING_VALUE=?, UPDATED_BY=? WHERE SETTING_KEY=?',
      [value, req.user.id, req.params.key]
    )
    logger.info(`Setting changed: ${req.params.key}=${value} by ${req.user.email}`)
    res.json({ success: true, message: 'Setting updated' })
  } catch (err) { next(err) }
}

// ─── PUT /api/v1/settings (bulk update) ──────────────────────────────────────
async function updateBulk(req, res, next) {
  try {
    const updates = req.body  // { key: value, ... }
    for (const [key, value] of Object.entries(updates)) {
      await query('UPDATE SYSTEM_SETTINGS SET SETTING_VALUE=?, UPDATED_BY=? WHERE SETTING_KEY=?', [value, req.user.id, key])
    }
    res.json({ success: true, message: 'Settings updated' })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/settings/backup (CEO only) ─────────────────────────────────
async function backupDatabase(req, res, next) {
  try {
    const backupDir = process.env.BACKUP_PATH || './backups'
    if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true })

    const filename = `backup-${new Date().toISOString().replace(/[:.]/g,'-')}.sql`
    const filepath = path.join(backupDir, filename)

    const cmd = `mysqldump -h ${process.env.DB_HOST} -u ${process.env.DB_USER} -p${process.env.DB_PASSWORD} ${process.env.DB_NAME} > "${filepath}"`

    exec(cmd, (error) => {
      if (error) {
        logger.error('Backup failed:', error)
        return res.status(500).json({ success: false, message: 'Backup failed. Ensure mysqldump is installed and accessible.' })
      }
      logger.info(`Database backup created: ${filename} by ${req.user.email}`)
      res.json({ success: true, message: 'Backup created successfully', data: { filename } })
    })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/settings/backups (list available backups) ──────────────────
async function listBackups(req, res, next) {
  try {
    const backupDir = process.env.BACKUP_PATH || './backups'
    if (!fs.existsSync(backupDir)) return res.json({ success: true, data: [] })
    const files = fs.readdirSync(backupDir)
      .filter(f => f.endsWith('.sql'))
      .map(f => {
        const stat = fs.statSync(path.join(backupDir, f))
        return { filename: f, size: stat.size, createdAt: stat.birthtime }
      })
      .sort((a,b) => b.createdAt - a.createdAt)
    res.json({ success: true, data: files })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/settings/restore (CEO only — DANGEROUS) ───────────────────
async function restoreDatabase(req, res, next) {
  try {
    const { filename } = req.body
    const backupDir = process.env.BACKUP_PATH || './backups'
    const filepath = path.join(backupDir, filename)

    if (!fs.existsSync(filepath)) {
      return res.status(404).json({ success: false, message: 'Backup file not found' })
    }

    const cmd = `mysql -h ${process.env.DB_HOST} -u ${process.env.DB_USER} -p${process.env.DB_PASSWORD} ${process.env.DB_NAME} < "${filepath}"`

    exec(cmd, (error) => {
      if (error) {
        logger.error('Restore failed:', error)
        return res.status(500).json({ success: false, message: 'Restore failed' })
      }
      logger.warn(`⚠️  Database RESTORED from ${filename} by ${req.user.email} — this is a destructive operation`)
      res.json({ success: true, message: 'Database restored successfully. Restart the application.' })
    })
  } catch (err) { next(err) }
}

module.exports = { getAll, update, updateBulk, backupDatabase, listBackups, restoreDatabase }

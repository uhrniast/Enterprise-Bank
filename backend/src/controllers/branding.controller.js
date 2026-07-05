/**
 * branding.controller.js — Bank name, logo, theme color customization.
 * STRICTLY CEO-only, enforced at route level with authorize('ceo').
 */
const { query, queryOne } = require('../../config/database')
const logger = require('../utils/logger')

// ─── GET /api/v1/branding (public — needed for login page styling) ──────────
async function get(req, res, next) {
  try {
    const branding = await queryOne('SELECT * FROM BANK_BRANDING ORDER BY ID DESC LIMIT 1')
    res.json({ success: true, data: branding || {
      BANK_NAME: 'Enterprise Bank', PRIMARY_COLOR: '#2563EB', SECONDARY_COLOR: '#0A1628', THEME: 'system'
    }})
  } catch (err) { next(err) }
}

// ─── PUT /api/v1/branding (CEO only) ─────────────────────────────────────────
async function update(req, res, next) {
  try {
    const { bankName, primaryColor, secondaryColor, theme, tagline } = req.body
    const logo = req.file?.filename

    const existing = await queryOne('SELECT * FROM BANK_BRANDING ORDER BY ID DESC LIMIT 1')
    if (existing) {
      await query(
        `UPDATE BANK_BRANDING SET BANK_NAME=?,PRIMARY_COLOR=?,SECONDARY_COLOR=?,THEME=?,TAGLINE=?,
         LOGO_PATH=COALESCE(?,LOGO_PATH), UPDATED_BY=? WHERE ID=?`,
        [bankName, primaryColor, secondaryColor, theme, tagline, logo, req.user.id, existing.ID]
      )
    } else {
      await query(
        `INSERT INTO BANK_BRANDING (BANK_NAME,LOGO_PATH,PRIMARY_COLOR,SECONDARY_COLOR,THEME,TAGLINE,UPDATED_BY)
         VALUES (?,?,?,?,?,?,?)`,
        [bankName, logo, primaryColor, secondaryColor, theme, tagline, req.user.id]
      )
    }

    logger.info(`🎨 Branding updated by CEO ${req.user.email}: ${bankName}`)
    res.json({ success: true, message: 'Branding updated successfully' })
  } catch (err) { next(err) }
}

module.exports = { get, update }

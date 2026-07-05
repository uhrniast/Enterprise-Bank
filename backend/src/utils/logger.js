const winston = require('winston')
require('winston-daily-rotate-file')
const path = require('path')
const fs   = require('fs')

const logDir = process.env.LOG_PATH || './logs'
if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true })

const fmt = winston.format

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: fmt.combine(
    fmt.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    fmt.errors({ stack: true }),
    fmt.json()
  ),
  transports: [
    new winston.transports.Console({
      format: fmt.combine(
        fmt.colorize(),
        fmt.printf(({ timestamp, level, message, stack }) =>
          `${timestamp} [${level}] ${stack || message}`)
      ),
    }),
    new winston.transports.DailyRotateFile({
      filename: path.join(logDir, 'app-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '14d',
    }),
    new winston.transports.DailyRotateFile({
      filename: path.join(logDir, 'error-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      level: 'error',
      maxSize: '20m',
      maxFiles: '30d',
    }),
  ],
})

logger.http = msg => logger.log('http', msg)

module.exports = logger

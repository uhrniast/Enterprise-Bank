# 🏦 Enterprise Bank Management System v2

Full-stack, production-ready banking platform — **Node.js + React + MySQL**

## ✅ What's inside

| Layer | Tech |
|-------|------|
| Frontend | React 18 + Vite + Tailwind CSS + Recharts |
| Backend | Node.js + Express.js |
| Database | MySQL 8+ (21 tables, views, triggers, stored procedures) |
| Auth | JWT + Refresh Tokens + bcrypt + OTP |
| Security | Helmet, CORS, Rate Limiting, XSS Protection, RBAC |
| Deploy | Docker + docker-compose + Nginx |

## 🚀 Quick Start (3 commands)

```bash
# 1. Copy env file and add your secrets
cp backend/.env.example backend/.env
# Edit backend/.env — set DB_PASSWORD, JWT_SECRET, JWT_REFRESH_SECRET

# 2. Docker (launches MySQL + API + Nginx automatically)
docker compose up --build

# 3. Open your browser
# Admin:    http://localhost/login        → ceo@entbank.com / Admin@12345
# Customer: http://localhost/customer/login
```

## 💻 Local Dev (without Docker)

### Prerequisites
- Node.js 18+ → https://nodejs.org
- MySQL 8+    → https://dev.mysql.com/downloads/mysql/

### Steps

```bash
# 1. Install backend
cd backend && npm install

# 2. Install frontend
cd ../frontend && npm install

# 3. Configure backend
cd ../backend
cp .env.example .env
# Edit .env: set DB_USER, DB_PASSWORD, JWT_SECRET, JWT_REFRESH_SECRET

# 4. Create database
mysql -u root -p < ../database/migrations/schema_v2.sql

# 5. Run backend (terminal 1)
cd backend && npm run dev        # API on http://localhost:5000

# 6. Run frontend (terminal 2)
cd frontend && npm run dev       # UI  on http://localhost:3000
```

## 🔐 Default Logins

| Portal | URL | Email | Password |
|--------|-----|-------|----------|
| Admin (CEO) | /login | ceo@entbank.com | Admin@12345 |
| Customer | /customer/login | *(created via admin panel)* | *(set via forgot password)* |

**⚠️ Change the CEO password immediately after first login!**

## 👥 RBAC Roles

| Role | Can Do |
|------|--------|
| **CEO** | Everything — branding, settings, backup, all data |
| **Manager** | Approve loans/KYC, manage employees, view reports |
| **Staff** | View/update customers in their assigned state only |
| **Clerk** | Create customers, open accounts, process transactions |

## 📁 Project Structure

```
enterprise-bank-v2/
├── backend/
│   ├── config/database.js          ← MySQL connection pool
│   └── src/
│       ├── server.js               ← Express entry point
│       ├── controllers/            ← 16 controllers
│       ├── routes/                 ← 18 route files
│       ├── middleware/             ← RBAC, error handling, logging
│       └── utils/                  ← logger, mailer, OTP
├── frontend/
│   └── src/
│       ├── App.jsx                 ← Router (admin + customer portals)
│       ├── components/             ← Shared UI, layouts
│       ├── pages/
│       │   ├── admin/              ← 12 admin pages
│       │   └── customer/           ← 9 customer portal pages
│       ├── context/AuthContext.jsx ← Auth state management
│       └── utils/api.js            ← All API calls
├── database/
│   └── migrations/schema_v2.sql   ← Complete MySQL schema
├── deployment/
│   └── nginx.conf                  ← Nginx reverse proxy
├── Dockerfile
└── docker-compose.yml
```

## 🗄️ Database Tables (21 total)

STATES · BRANCHES · EMPLOYEES · CUSTOMERS · ACCOUNTS · TRANSACTIONS
LOANS · LOAN_PAYMENTS · BENEFICIARIES · CARDS · FIXED_DEPOSITS
RECURRING_DEPOSITS · KYC_DOCUMENTS · NOTIFICATIONS · AUDIT_LOGS
LOGIN_LOGS · REFRESH_TOKENS · OTP_STORE · SYSTEM_SETTINGS
BILL_PAYMENTS · SUPPORT_TICKETS · BANK_BRANDING

## 🌐 API Endpoints

All APIs under `/api/v1/`

| Module | Endpoints |
|--------|-----------|
| Auth (Admin) | POST /auth/admin/login, /logout, /refresh, /me |
| Auth (Customer) | POST /auth/customer/login, /forgot-password, /reset-password |
| Customers | GET/POST /customers, PUT/DELETE /customers/:id, KYC verify |
| Accounts | GET/POST /accounts, freeze, unfreeze, close, statement |
| Transactions | POST /deposit, /withdraw, /transfer — GET list/detail |
| Loans | GET/POST /loans, approve, reject, payments, calculate-emi |
| Cards | GET /cards, issue, block, activate, deactivate |
| Branches | GET/POST/PUT /branches |
| Employees | GET/POST/PUT/DELETE /employees |
| Dashboard (Admin) | GET /dashboard/admin/kpis, /charts, /recent-activity |
| Dashboard (Customer) | GET summary, transactions, loans, profile, statement |
| Transfer (Customer) | POST /dashboard/customer/transfer/request-otp, /transfer |
| Bills | POST /bills/pay — GET /bills/history |
| Fixed Deposits | GET/POST /fd — POST /fd/:id/close |
| Reports | GET /reports/customers, /transactions, /loans, /statement/:acno |
| Audit | GET /audit/logs, /login-logs, /stats |
| Settings | GET/PUT /settings — POST /settings/backup, /restore |
| Branding | GET/PUT /branding (CEO only) |
| Notifications | GET /notifications, mark read |
| Support | GET/POST /support/tickets |

## 🔧 Environment Variables (backend/.env)

```env
NODE_ENV=development
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=bankadmin
DB_PASSWORD=your_password
DB_NAME=enterprise_bank_v2
JWT_SECRET=64_char_random_string
JWT_REFRESH_SECRET=another_64_char_string
BCRYPT_ROUNDS=12
SMTP_HOST=smtp.gmail.com
SMTP_USER=noreply@yourbank.com
SMTP_PASS=your_app_password
FRONTEND_URL=http://localhost:3000
```

Generate secrets: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`

## ☁️ Deploy to AWS/VPS

```bash
# SSH into server, install Docker
curl -fsSL https://get.docker.com | sudo sh

# Clone / upload your code, configure .env, then:
docker compose up -d --build

# Check it's running
curl http://localhost/health
```

Open port 80 in your firewall. Point your domain's A record to the server IP.

## ✅ Production Checklist

- [ ] Change ceo@entbank.com password
- [ ] Set strong random JWT_SECRET + JWT_REFRESH_SECRET
- [ ] Set strong DB_PASSWORD
- [ ] Configure SMTP for email/OTP
- [ ] Enable HTTPS (Let's Encrypt)
- [ ] Set NODE_ENV=production
- [ ] Set COOKIE_SECURE=true
- [ ] Set ALLOWED_ORIGINS to your domain
- [ ] Schedule database backups

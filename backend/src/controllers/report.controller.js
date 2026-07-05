/**
 * report.controller.js
 * Generates PDF and Excel exports for all report types.
 */
const PDFDocument = require('pdfkit')
const ExcelJS     = require('exceljs')
const { query }   = require('../../config/database')
const { format }  = require('date-fns')

// Helper: format money
const INR = (n) => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(n||0)
const DT  = (d) => d ? format(new Date(d), 'dd MMM yyyy HH:mm') : '-'
const D   = (d) => d ? format(new Date(d), 'dd MMM yyyy') : '-'

// ─── GET /api/v1/reports/customers?format=pdf|excel ──────────────────────────
async function customerReport(req, res, next) {
  try {
    const { fmt = 'excel', from, to } = req.query
    let sql = 'SELECT c.*,b.BRANCH_NAME FROM CUSTOMERS c LEFT JOIN BRANCHES b ON c.BRANCH_ID=b.BRANCH_ID WHERE 1=1'
    const params = []
    if (from) { sql += ' AND DATE(c.CREATED_AT)>=?'; params.push(from) }
    if (to)   { sql += ' AND DATE(c.CREATED_AT)<=?'; params.push(to) }
    sql += ' ORDER BY c.CREATED_AT DESC'
    const rows = await query(sql, params) 
     console.log("Customer Report Rows:", rows.length);
     console.log(rows);
    if (fmt === 'pdf') {
      console.log(rows);

const tableData = [
  ['Customer ID','Name','Email','Phone','KYC Status','Branch','Joined'],
  ...rows.map(r => [
    r.CID,
    r.NAME,
    r.EMAIL,
    r.PHONE,
    r.KYC_STATUS,
    r.BRANCH_NAME,
    D(r.CREATED_AT)
  ])
];

console.log("Table Rows:", tableData.length);

return generatePDF(res, 'Customer Report', tableData);
    }
    return generateExcel(res, 'customers', 'Customer Report', [
      { header: 'Customer ID', key: 'CID', width: 15 },
      { header: 'Name',        key: 'NAME', width: 25 },
      { header: 'Email',       key: 'EMAIL', width: 30 },
      { header: 'Phone',       key: 'PHONE', width: 18 },
      { header: 'KYC Status',  key: 'KYC_STATUS', width: 15 },
      { header: 'Branch',      key: 'BRANCH_NAME', width: 25 },
      { header: 'Joined',      key: 'CREATED_AT', width: 20 },
    ], rows)
  } catch (err) { next(err) }
}
 
// ─── GET /api/v1/reports/transactions ────────────────────────────────────────
async function transactionReport(req, res, next) {
  try {
    const { fmt = 'excel', from, to, acno } = req.query
    let sql = `SELECT t.*,c.NAME FROM TRANSACTIONS t JOIN ACCOUNTS a ON t.ACNO=a.ACNO JOIN CUSTOMERS c ON a.CID=c.CID WHERE 1=1`
    const params = []
    if (acno) { sql += ' AND t.ACNO=?'; params.push(acno) }
    if (from) { sql += ' AND DATE(t.TDATE)>=?'; params.push(from) }
    if (to)   { sql += ' AND DATE(t.TDATE)<=?'; params.push(to) }
    sql += ' ORDER BY t.TDATE DESC LIMIT 10000'
    const rows = await query(sql, params)
    console.log("Transaction Rows:", rows.length);
    if (fmt === 'pdf') {
      return generatePDF(res, 'Transaction Report', [
        ['TXN ID','Account','Customer','Type','Amount','Date','Channel','Status'],
        ...rows.map(r => [r.TID, r.ACNO, r.NAME, r.TYPE, INR(r.AMOUNT), DT(r.TDATE), r.CHANNEL, r.STATUS])
      ])
    }
    return generateExcel(res, 'transactions', 'Transaction Report', [
      { header: 'TXN ID',   key: 'TID',     width: 20 },
      { header: 'Account',  key: 'ACNO',    width: 15 },
      { header: 'Customer', key: 'NAME',    width: 25 },
      { header: 'Type',     key: 'TYPE',    width: 10 },
      { header: 'Amount',   key: 'AMOUNT',  width: 18 },
      { header: 'Date',     key: 'TDATE',   width: 22 },
      { header: 'Channel',  key: 'CHANNEL', width: 14 },
      { header: 'Status',   key: 'STATUS',  width: 12 },
    ], rows)
  } catch (err) { next(err) }
}

// ─── GET /api/v1/reports/loans ────────────────────────────────────────────────
async function loanReport(req, res, next) {
  try {
    const { fmt = 'excel' } = req.query
    const rows = await query(`
      SELECT l.*,c.NAME,c.EMAIL,b.BRANCH_NAME,
             COALESCE(paid.total,0) AS total_paid
      FROM LOANS l
      JOIN CUSTOMERS c ON l.CID=c.CID
      LEFT JOIN BRANCHES b ON l.BRANCH_ID=b.BRANCH_ID
      LEFT JOIN (SELECT LOAN_ID, SUM(AMOUNT) AS total FROM LOAN_PAYMENTS GROUP BY LOAN_ID) paid ON paid.LOAN_ID=l.LOAN_ID
      ORDER BY l.CREATED_AT DESC
    `)
    if (fmt === 'pdf') {
      return generatePDF(res, 'Loan Report', [
        ['Loan ID','Customer','Type','Amount','EMI','Status','Branch'],
        ...rows.map(r => [r.LOAN_ID, r.NAME, r.LOAN_TYPE, INR(r.AMOUNT), INR(r.EMI_AMOUNT), r.STATUS, r.BRANCH_NAME])
      ])
    }
    return generateExcel(res, 'loans', 'Loan Report', [
      { header: 'Loan ID',   key: 'LOAN_ID',   width: 15 },
      { header: 'Customer',  key: 'NAME',       width: 25 },
      { header: 'Type',      key: 'LOAN_TYPE',  width: 20 },
      { header: 'Amount',    key: 'AMOUNT',     width: 18 },
      { header: 'EMI',       key: 'EMI_AMOUNT', width: 15 },
      { header: 'Status',    key: 'STATUS',     width: 14 },
      { header: 'Branch',    key: 'BRANCH_NAME',width: 20 },
    ], rows)
  } catch (err) { next(err) }
}

// ─── GET /api/v1/reports/statement/:acno (customer PDF) ──────────────────────
async function accountStatement(req, res, next) {
  try {
    const { acno } = req.params
    const { from, to } = req.query
    const cid = req.customer?.id  // customer portal
    const empId = req.user?.id    // admin generating

    // Validate access
    if (cid) {
      const acc = await query('SELECT * FROM ACCOUNTS WHERE ACNO=? AND CID=?', [acno, cid])
      if (!acc.length) return res.status(403).json({ success: false, message: 'Account not found' })
    }

    let sql = 'SELECT * FROM TRANSACTIONS WHERE ACNO=?'
    const params = [acno]
    if (from) { sql += ' AND DATE(TDATE)>=?'; params.push(from) }
    if (to)   { sql += ' AND DATE(TDATE)<=?'; params.push(to) }
    sql += ' ORDER BY TDATE ASC'
    const txns = await query(sql, params)
    console.log("Loan Rows:", rows.length);
    const [acc] = await query(`
      SELECT a.*,c.NAME,c.EMAIL,c.PHONE,b.BRANCH_NAME,b.IFSC
      FROM ACCOUNTS a JOIN CUSTOMERS c ON a.CID=c.CID JOIN BRANCHES b ON a.BRANCH_ID=b.BRANCH_ID
      WHERE a.ACNO=?`, [acno])

    if (!acc) return res.status(404).json({ success: false, message: 'Account not found' })

    // Build PDF
    const doc = new PDFDocument({ margin: 40, size: 'A4' })
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `attachment; filename="statement-${acno}.pdf"`)
    doc.pipe(res)

    // Header
    doc.fontSize(20).fillColor('#2563EB').text('Enterprise Bank', { align: 'center' })
    doc.fontSize(11).fillColor('#666').text('Account Statement', { align: 'center' })
    doc.moveDown()
    doc.fontSize(10).fillColor('#000')
    doc.text(`Account No: ${acc.ACNO}   |   Type: ${acc.ACCOUNT_TYPE}   |   Branch: ${acc.BRANCH_NAME}`)
    doc.text(`Customer: ${acc.NAME}   |   Phone: ${acc.PHONE}`)
    doc.text(`Period: ${from||'All time'} to ${to||'Today'}   |   Current Balance: ${INR(acc.BALANCE)}`)
    doc.moveDown()

    // Table header
    doc.fontSize(9).fillColor('#fff')
    doc.rect(40,doc.y,520,20).fill('#2563EB')
    doc.fillColor('#fff').text('Date',45,doc.y-15,{width:80})
    doc.text('Description',130,doc.y-15,{width:150})
    doc.text('Type',285,doc.y-15,{width:55})
    doc.text('Amount',345,doc.y-15,{width:90})
    doc.text('Balance',440,doc.y-15,{width:110})
    doc.moveDown(0.5)

    txns.forEach((t,i) => {
      if (doc.y > 750) { doc.addPage() }
      const bg = i%2===0 ? '#F8FAFC' : '#FFFFFF'
      doc.rect(40,doc.y,520,18).fill(bg)
      doc.fillColor('#333').fontSize(8)
      doc.text(D(t.TDATE),45,doc.y-12,{width:80})
      doc.text((t.DESCRIPTION||'-').slice(0,30),130,doc.y-12,{width:150})
      doc.fillColor(t.TYPE==='Credit'?'#16a34a':'#dc2626')
         .text(t.TYPE,285,doc.y-12,{width:55})
      doc.fillColor('#333')
         .text(INR(t.AMOUNT),345,doc.y-12,{width:90,align:'right'})
         .text(INR(t.BALANCE_AFTER_TRANSACTION),440,doc.y-12,{width:110,align:'right'})
      doc.moveDown(0.4)
    })

    doc.moveDown()
    doc.fontSize(8).fillColor('#999').text('This is a computer-generated statement and does not require a signature.', {align:'center'})
    doc.end()
  } catch (err) { next(err) }
}

// ─── PDF generator ────────────────────────────────────────────────────────────
function generatePDF(res, title, tableData) {
  const doc = new PDFDocument({
    margin: 30,
    size: 'A4',
    layout: 'landscape'
  });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${title.replace(/ /g, "-").toLowerCase()}.pdf"`
  );

  doc.pipe(res);

  // Heading
  doc.fontSize(18)
     .fillColor("#2563EB")
     .text("Enterprise Bank", { align: "center" });

  doc.moveDown(0.3);

  doc.fontSize(13)
     .fillColor("black")
     .text(title, { align: "center" });

  doc.moveDown();

  const headers = tableData[0];
  const rows = tableData.slice(1);

  const pageWidth = doc.page.width - 60;
  const colWidth = pageWidth / headers.length;

  let y = doc.y;

  // Header Row
  headers.forEach((h, i) => {
    doc.rect(30 + i * colWidth, y, colWidth, 22).fill("#2563EB");

    doc.fillColor("white")
       .fontSize(9)
       .text(
         h,
         30 + i * colWidth + 3,
         y + 6,
         {
           width: colWidth - 6,
           align: "center"
         }
       );
  });

  y += 24;

  // Data Rows
  rows.forEach((row, index) => {

    if (y > 540) {
      doc.addPage();
      y = 40;

      headers.forEach((h, i) => {
        doc.rect(30 + i * colWidth, y, colWidth, 22).fill("#2563EB");

        doc.fillColor("white")
           .fontSize(9)
           .text(
             h,
             30 + i * colWidth + 3,
             y + 6,
             {
               width: colWidth - 6,
               align: "center"
             }
           );
      });

      y += 24;
    }

    row.forEach((cell, i) => {

      doc.rect(30 + i * colWidth, y, colWidth, 20)
         .stroke();

      doc.fillColor("black")
         .fontSize(8)
         .text(
           String(cell ?? ""),
           30 + i * colWidth + 3,
           y + 5,
           {
             width: colWidth - 6,
             align: "center"
           }
         );

    });

    y += 20;
  });

  doc.end();
}

// ─── Excel generator ──────────────────────────────────────────────────────────
async function generateExcel(res, sheetName, title, columns, rows) {
  const wb = new ExcelJS.Workbook()
  wb.creator = 'Enterprise Bank'
  const ws = wb.addWorksheet(sheetName)

  // Title row
  ws.mergeCells('A1', String.fromCharCode(64 + columns.length) + '1')
  ws.getCell('A1').value = `Enterprise Bank — ${title}`
  ws.getCell('A1').font  = { bold: true, size: 14, color: { argb: 'FF2563EB' } }
  ws.getCell('A1').alignment = { horizontal: 'center' }

  ws.addRow([])  // spacer

  // Column headers
  ws.columns = columns
  ws.getRow(3).values = columns.map(c => c.header)
  ws.getRow(3).eachCell(cell => {
    cell.fill  = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } }
    cell.font  = { bold: true, color: { argb: 'FFFFFFFF' } }
    cell.alignment = { horizontal: 'center' }
  })
  ws.getRow(3).commit()

  // Data rows
  rows.forEach((row, i) => {
    const r = ws.addRow(columns.map(c => row[c.key]))
    if (i % 2 === 0) {
      r.eachCell(cell => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } }
      })
    }
  })

  // Auto-filter
  ws.autoFilter = { from: 'A3', to: String.fromCharCode(64 + columns.length) + '3' }

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  res.setHeader('Content-Disposition', `attachment; filename="${sheetName}-${Date.now()}.xlsx"`)
  await wb.xlsx.write(res)
  res.end()
}

module.exports = { customerReport, transactionReport, loanReport, accountStatement }

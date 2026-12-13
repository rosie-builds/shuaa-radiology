const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const db = require('./db');
const { renderHtmlToPdf, printHtml } = require('./print');

const isDev = !app.isPackaged;
let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1560,
    height: 980,
    minWidth: 1180,
    minHeight: 720,
    show: false,
    backgroundColor: '#0a0e12',
    title: 'Shuaa Radiology',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });
  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  win.once('ready-to-show', () => win.show());
}

app.whenReady().then(async () => {
  const file = await db.open(app.getPath('userData'));
  console.log('database:', file);
  registerIpc();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

// ------------------------------------------------------------------ helpers
const pad = (n) => String(n).padStart(2, '0');
function today() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function nowStamp() {
  const d = new Date();
  return `${today()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
function addMinutes(dayStr, hhmm, minutes) {
  const [h, m] = hhmm.split(':').map(Number);
  const t = h * 60 + m + minutes;
  return `${pad(Math.floor(t / 60) % 24)}:${pad(t % 60)}`;
}
function nextCode(table, prefix, width) {
  const r = db.one(`SELECT COUNT(*) AS n FROM ${table}`);
  return `${prefix}-${String((r.n || 0) + 1001).padStart(width, '0')}`;
}
function settingsMap() {
  const out = {};
  db.rows('SELECT key,value FROM settings').forEach((r) => { out[r.key] = r.value; });
  return out;
}

const APPT_SELECT = `
  SELECT a.*, p.code AS patient_code, p.name_ar AS patient_ar, p.name_en AS patient_en, p.phone AS patient_phone,
         p.gender AS patient_gender, p.birth_date AS patient_birth,
         m.code AS machine_code, m.name_ar AS machine_ar, m.name_en AS machine_en, m.modality, m.room, m.slot_minutes,
         e.code AS exam_code, e.name_ar AS exam_ar, e.name_en AS exam_en, e.price AS exam_price,
         d.name_ar AS doctor_ar, d.name_en AS doctor_en, d.commission_pct,
         r.name_ar AS rad_ar, r.name_en AS rad_en,
         (SELECT id FROM reports WHERE appointment_id = a.id) AS report_id,
         (SELECT status FROM reports WHERE appointment_id = a.id) AS report_status,
         (SELECT id FROM invoices WHERE appointment_id = a.id) AS invoice_id,
         (SELECT COUNT(*) FROM deliveries WHERE appointment_id = a.id) AS delivery_count
    FROM appointments a
    JOIN patients p ON p.id = a.patient_id
    JOIN machines m ON m.id = a.machine_id
    JOIN exams e ON e.id = a.exam_id
    LEFT JOIN doctors d ON d.id = a.doctor_id
    LEFT JOIN radiologists r ON r.id = a.radiologist_id`;

// ------------------------------------------------------------------ api
const api = {
  boot() {
    return {
      settings: settingsMap(),
      machines: db.rows('SELECT * FROM machines ORDER BY id'),
      exams: db.rows('SELECT * FROM exams ORDER BY modality, name_ar'),
      doctors: db.rows('SELECT * FROM doctors ORDER BY name_ar'),
      radiologists: db.rows('SELECT * FROM radiologists ORDER BY id'),
      templates: db.rows('SELECT * FROM report_templates ORDER BY modality, code'),
      today: today(),
      version: app.getVersion(),
      dbFile: db.file,
    };
  },

  dashboard() {
    const d = today();
    const counts = {};
    db.rows('SELECT status, COUNT(*) AS n FROM appointments WHERE date(start_at)=? GROUP BY status', [d])
      .forEach((r) => { counts[r.status] = r.n; });
    const machines = db.rows('SELECT * FROM machines WHERE active=1 ORDER BY id');
    const load = machines.map((m) => {
      const r = db.one(
        `SELECT COALESCE(SUM((CAST(substr(end_at,12,2) AS INTEGER)*60 + CAST(substr(end_at,15,2) AS INTEGER))
                - (CAST(substr(start_at,12,2) AS INTEGER)*60 + CAST(substr(start_at,15,2) AS INTEGER))),0) AS mins,
                COUNT(*) AS n
           FROM appointments WHERE machine_id=? AND date(start_at)=? AND status<>'cancelled'`, [m.id, d]);
      const [oh, om] = m.open_at.split(':').map(Number);
      const [ch, cm] = m.close_at.split(':').map(Number);
      const open = Math.max(1, (ch * 60 + cm) - (oh * 60 + om));
      return { ...m, booked_minutes: r.mins, open_minutes: open, count: r.n, util: Math.round((r.mins / open) * 100) };
    });
    const money = db.one('SELECT COALESCE(SUM(amount),0) AS paid FROM payments WHERE date(paid_at)=?', [d]);
    const billed = db.one('SELECT COALESCE(SUM(total),0) AS total, COALESCE(SUM(paid),0) AS paid FROM invoices WHERE date(issued_at)=?', [d]);
    const outstanding = db.one("SELECT COALESCE(SUM(total-paid),0) AS v FROM invoices WHERE status IN ('unpaid','partial')");
    const awaiting = db.one("SELECT COUNT(*) AS n FROM appointments WHERE status='completed'");
    const feed = db.rows(
      `SELECT 'appt' AS kind, a.code, a.status, a.start_at AS ts, p.name_ar AS name_ar, p.name_en AS name_en,
              e.name_ar AS detail_ar, e.name_en AS detail_en, m.code AS machine_code
         FROM appointments a JOIN patients p ON p.id=a.patient_id JOIN exams e ON e.id=a.exam_id JOIN machines m ON m.id=a.machine_id
        WHERE date(a.start_at)=? ORDER BY a.start_at DESC LIMIT 8`, [d]);
    return { counts, load, money, billed, outstanding, awaiting, feed, date: d };
  },

  schedule(day) {
    return db.rows(`${APPT_SELECT} WHERE date(a.start_at)=? ORDER BY a.start_at`, [day]);
  },

  appointmentsRange(fromDay, toDay) {
    return db.rows(`${APPT_SELECT} WHERE date(a.start_at) BETWEEN ? AND ? ORDER BY a.start_at`, [fromDay, toDay]);
  },

  appointmentGet(id) {
    return db.one(`${APPT_SELECT} WHERE a.id=?`, [id]);
  },

  appointmentCreate(p) {
    const exam = db.one('SELECT * FROM exams WHERE id=?', [p.exam_id]);
    const machine = db.one('SELECT * FROM machines WHERE id=?', [p.machine_id]);
    if (!exam || !machine) throw new Error('BAD_REFERENCE');
    const dur = p.duration_minutes || Math.max(exam.duration_minutes, machine.slot_minutes);
    const startAt = `${p.date} ${p.time}`;
    const endAt = `${p.date} ${addMinutes(p.date, p.time, dur)}`;
    const code = nextCode('appointments', 'A', 4);
    return db.tx(() => {
      db.run(
        `INSERT INTO appointments(code,patient_id,machine_id,exam_id,doctor_id,radiologist_id,start_at,end_at,status,priority,notes,created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
        [code, p.patient_id, p.machine_id, p.exam_id, p.doctor_id || null, p.radiologist_id || null,
          startAt, endAt, 'booked', p.priority || 'routine', p.notes || null, nowStamp()]);
      return db.one('SELECT * FROM appointments WHERE id=?', [db.lastId()]);
    });
  },

  appointmentMove(id, date, time) {
    const a = db.one('SELECT * FROM appointments WHERE id=?', [id]);
    if (!a) throw new Error('NOT_FOUND');
    const dur = (Number(a.end_at.slice(11, 13)) * 60 + Number(a.end_at.slice(14, 16)))
      - (Number(a.start_at.slice(11, 13)) * 60 + Number(a.start_at.slice(14, 16)));
    return db.tx(() => {
      db.run('UPDATE appointments SET start_at=?, end_at=? WHERE id=?',
        [`${date} ${time}`, `${date} ${addMinutes(date, time, dur)}`, id]);
      return db.one('SELECT * FROM appointments WHERE id=?', [id]);
    });
  },

  appointmentUpdate(id, p) {
    return db.tx(() => {
      db.run(`UPDATE appointments SET patient_id=?, machine_id=?, exam_id=?, doctor_id=?, priority=?, notes=? WHERE id=?`,
        [p.patient_id, p.machine_id, p.exam_id, p.doctor_id || null, p.priority || 'routine', p.notes || null, id]);
      if (p.date && p.time) {
        const a = db.one('SELECT * FROM appointments WHERE id=?', [id]);
        const dur = (Number(a.end_at.slice(11, 13)) * 60 + Number(a.end_at.slice(14, 16)))
          - (Number(a.start_at.slice(11, 13)) * 60 + Number(a.start_at.slice(14, 16)));
        db.run('UPDATE appointments SET start_at=?, end_at=? WHERE id=?',
          [`${p.date} ${p.time}`, `${p.date} ${addMinutes(p.date, p.time, dur)}`, id]);
      }
      return db.one('SELECT * FROM appointments WHERE id=?', [id]);
    });
  },

  appointmentStatus(id, status) {
    return db.tx(() => {
      const a = db.one('SELECT * FROM appointments WHERE id=?', [id]);
      if (!a) throw new Error('NOT_FOUND');
      const stamps = {};
      if (status === 'in_progress' && !a.started_at) stamps.started_at = nowStamp();
      if (status === 'completed') stamps.completed_at = nowStamp();
      db.run('UPDATE appointments SET status=?, started_at=COALESCE(?,started_at), completed_at=COALESCE(?,completed_at) WHERE id=?',
        [status, stamps.started_at || null, stamps.completed_at || null, id]);
      return db.one('SELECT * FROM appointments WHERE id=?', [id]);
    });
  },

  patients(q) {
    const like = `%${(q || '').trim()}%`;
    if (!(q || '').trim()) {
      return db.rows('SELECT * FROM patients ORDER BY id DESC LIMIT 300');
    }
    return db.rows(
      `SELECT * FROM patients WHERE name_ar LIKE ? OR name_en LIKE ? OR phone LIKE ? OR code LIKE ? OR national_id LIKE ?
       ORDER BY name_ar LIMIT 300`, [like, like, like, like, like]);
  },

  patientGet(id) {
    const p = db.one('SELECT * FROM patients WHERE id=?', [id]);
    const appts = db.rows(`${APPT_SELECT} WHERE a.patient_id=? ORDER BY a.start_at DESC`, [id]);
    const invoices = db.rows('SELECT * FROM invoices WHERE patient_id=? ORDER BY issued_at DESC', [id]);
    const reports = db.rows(
      `SELECT r.*, a.code AS appt_code, a.start_at, e.name_ar AS exam_ar, e.name_en AS exam_en, m.code AS machine_code
         FROM reports r JOIN appointments a ON a.id=r.appointment_id
         JOIN exams e ON e.id=a.exam_id JOIN machines m ON m.id=a.machine_id
        WHERE a.patient_id=? ORDER BY r.created_at DESC`, [id]);
    return { patient: p, appointments: appts, invoices, reports };
  },

  patientSave(p) {
    return db.tx(() => {
      if (p.id) {
        db.run(`UPDATE patients SET name_ar=?, name_en=?, phone=?, gender=?, birth_date=?, national_id=?, address=?, notes=? WHERE id=?`,
          [p.name_ar, p.name_en || null, p.phone || null, p.gender || 'male', p.birth_date || null,
            p.national_id || null, p.address || null, p.notes || null, p.id]);
        return db.one('SELECT * FROM patients WHERE id=?', [p.id]);
      }
      const code = nextCode('patients', 'PT', 4);
      db.run(`INSERT INTO patients(code,name_ar,name_en,phone,gender,birth_date,national_id,address,notes,created_at)
              VALUES (?,?,?,?,?,?,?,?,?,?)`,
        [code, p.name_ar, p.name_en || null, p.phone || null, p.gender || 'male', p.birth_date || null,
          p.national_id || null, p.address || null, p.notes || null, nowStamp()]);
      return db.one('SELECT * FROM patients WHERE id=?', [db.lastId()]);
    });
  },

  worklist(day) {
    return db.rows(`${APPT_SELECT} WHERE date(a.start_at)=? AND a.status NOT IN ('cancelled','no_show') ORDER BY
      CASE a.priority WHEN 'stat' THEN 0 WHEN 'urgent' THEN 1 ELSE 2 END, a.start_at`, [day]);
  },

  reports(q) {
    const d = q || {};
    let where = '1=1';
    const params = [];
    if (d.status === 'awaiting') { where += " AND a.status='completed'"; }
    if (d.status === 'draft') { where += " AND r.status='draft'"; }
    if (d.status === 'final') { where += " AND r.status='final'"; }
    if (d.day) { where += ' AND date(a.start_at)=?'; params.push(d.day); }
    return db.rows(
      `SELECT a.id AS appointment_id, a.code AS appt_code, a.start_at, a.status AS appt_status, a.priority,
              p.name_ar AS patient_ar, p.name_en AS patient_en, p.code AS patient_code, p.gender, p.birth_date,
              e.name_ar AS exam_ar, e.name_en AS exam_en, m.code AS machine_code, m.modality,
              r.id AS report_id, r.status AS report_status, r.finalized_at, r.findings, r.impression,
              d2.name_ar AS doctor_ar, d2.name_en AS doctor_en, rad.name_ar AS rad_ar, rad.name_en AS rad_en
         FROM appointments a
         JOIN patients p ON p.id=a.patient_id JOIN exams e ON e.id=a.exam_id JOIN machines m ON m.id=a.machine_id
         LEFT JOIN doctors d2 ON d2.id=a.doctor_id
         LEFT JOIN reports r ON r.appointment_id=a.id
         LEFT JOIN radiologists rad ON rad.id=r.radiologist_id
        WHERE ${where}
        ORDER BY CASE a.priority WHEN 'stat' THEN 0 WHEN 'urgent' THEN 1 ELSE 2 END, a.start_at DESC`, params);
  },

  reportGet(appointmentId) {
    const appt = db.one(`${APPT_SELECT} WHERE a.id=?`, [appointmentId]);
    const report = db.one('SELECT * FROM reports WHERE appointment_id=?', [appointmentId]);
    return { appt, report };
  },

  reportSave(p) {
    return db.tx(() => {
      const existing = db.one('SELECT * FROM reports WHERE appointment_id=?', [p.appointment_id]);
      if (existing) {
        db.run(`UPDATE reports SET radiologist_id=?, template_code=?, clinical_notes=?, technique=?, findings=?,
                impression=?, recommendation=?, amended_at=? WHERE id=?`,
          [p.radiologist_id || null, p.template_code || null, p.clinical_notes || null, p.technique || null,
            p.findings || null, p.impression || null, p.recommendation || null, nowStamp(), existing.id]);
        return db.one('SELECT * FROM reports WHERE id=?', [existing.id]);
      }
      db.run(`INSERT INTO reports(appointment_id,radiologist_id,template_code,clinical_notes,technique,findings,impression,recommendation,status,created_at)
              VALUES (?,?,?,?,?,?,?,?,'draft',?)`,
        [p.appointment_id, p.radiologist_id || null, p.template_code || null, p.clinical_notes || null,
          p.technique || null, p.findings || null, p.impression || null, p.recommendation || null, nowStamp()]);
      return db.one('SELECT * FROM reports WHERE id=?', [db.lastId()]);
    });
  },

  reportFinalize(appointmentId, radiologistId) {
    return db.tx(() => {
      const r = db.one('SELECT * FROM reports WHERE appointment_id=?', [appointmentId]);
      if (!r) throw new Error('NO_REPORT');
      db.run("UPDATE reports SET status='final', finalized_at=?, radiologist_id=COALESCE(?,radiologist_id) WHERE id=?",
        [nowStamp(), radiologistId || null, r.id]);
      db.run("UPDATE appointments SET status='reported', radiologist_id=COALESCE(?,radiologist_id) WHERE id=?",
        [radiologistId || null, appointmentId]);
      return db.one('SELECT * FROM reports WHERE id=?', [r.id]);
    });
  },

  reportPrintData(appointmentId) {
    const appt = db.one(`${APPT_SELECT} WHERE a.id=?`, [appointmentId]);
    const report = db.one(
      `SELECT r.*, rad.name_ar AS rad_name_ar, rad.name_en AS rad_name_en
         FROM reports r LEFT JOIN radiologists rad ON rad.id = r.radiologist_id
        WHERE r.appointment_id=?`, [appointmentId]);
    if (report) report.rad_name = report.rad_name_ar;
    return { appt, report, settings: settingsMap() };
  },

  doctors() {
    const list = db.rows('SELECT * FROM doctors ORDER BY name_ar');
    return list.map((d) => {
      const s = db.one(
        `SELECT COUNT(*) AS exams, COALESCE(SUM(e.price),0) AS gross
           FROM appointments a JOIN exams e ON e.id=a.exam_id
          WHERE a.doctor_id=? AND a.status IN ('completed','reported','delivered')`, [d.id]);
      const month = db.one(
        `SELECT COUNT(*) AS exams, COALESCE(SUM(e.price),0) AS gross
           FROM appointments a JOIN exams e ON e.id=a.exam_id
          WHERE a.doctor_id=? AND a.status IN ('completed','reported','delivered')
            AND substr(a.start_at,1,7)=?`, [d.id, today().slice(0, 7)]);
      return {
        ...d, exams: s.exams, gross: s.gross, month_exams: month.exams, month_gross: month.gross,
        commission_total: Math.round(s.gross * d.commission_pct) / 100,
        commission_month: Math.round(month.gross * d.commission_pct) / 100,
      };
    });
  },

  doctorSave(d) {
    return db.tx(() => {
      if (d.id) {
        db.run('UPDATE doctors SET name_ar=?, name_en=?, phone=?, clinic=?, specialty=?, commission_pct=?, active=? WHERE id=?',
          [d.name_ar, d.name_en || null, d.phone || null, d.clinic || null, d.specialty || null, Number(d.commission_pct) || 0,
            d.active ? 1 : 0, d.id]);
        return db.one('SELECT * FROM doctors WHERE id=?', [d.id]);
      }
      const code = nextCode('doctors', 'DR', 2);
      db.run('INSERT INTO doctors(code,name_ar,name_en,phone,clinic,specialty,commission_pct) VALUES (?,?,?,?,?,?,?)',
        [code, d.name_ar, d.name_en || null, d.phone || null, d.clinic || null, d.specialty || null, Number(d.commission_pct) || 0]);
      return db.one('SELECT * FROM doctors WHERE id=?', [db.lastId()]);
    });
  },

  deliveries(day) {
    return db.rows(
      `SELECT a.id AS appointment_id, a.code AS appt_code, a.start_at, a.status, p.name_ar AS patient_ar, p.name_en AS patient_en,
              p.phone, p.code AS patient_code, e.name_ar AS exam_ar, e.name_en AS exam_en, m.code AS machine_code,
              (SELECT id FROM reports WHERE appointment_id=a.id AND status='final') AS report_id,
              dv.id AS delivery_id, dv.recipient_name, dv.relation, dv.films, dv.media, dv.report_copy, dv.delivered_at, dv.note
         FROM appointments a JOIN patients p ON p.id=a.patient_id JOIN exams e ON e.id=a.exam_id JOIN machines m ON m.id=a.machine_id
         LEFT JOIN deliveries dv ON dv.appointment_id=a.id
        WHERE a.status IN ('reported','delivered') ${day ? 'AND date(a.start_at)=?' : ''}
        ORDER BY a.start_at DESC LIMIT 200`, day ? [day] : []);
  },

  deliveryCreate(p) {
    return db.tx(() => {
      db.run(`INSERT INTO deliveries(appointment_id,recipient_name,relation,films,media,report_copy,delivered_at,note)
              VALUES (?,?,?,?,?,?,?,?)`,
        [p.appointment_id, p.recipient_name, p.relation || null, Number(p.films) || 0, p.media || 'film',
          p.report_copy ? 1 : 0, nowStamp(), p.note || null]);
      db.run("UPDATE appointments SET status='delivered' WHERE id=?", [p.appointment_id]);
      return db.one('SELECT * FROM deliveries WHERE id=?', [db.lastId()]);
    });
  },

  invoices(q) {
    const params = [];
    let where = '1=1';
    if (q && q.status && q.status !== 'all') { where += ' AND i.status=?'; params.push(q.status); }
    if (q && q.day) { where += ' AND date(i.issued_at)=?'; params.push(q.day); }
    if (q && q.text) { where += ' AND (p.name_ar LIKE ? OR p.name_en LIKE ? OR i.number LIKE ?)'; const l = `%${q.text}%`; params.push(l, l, l); }
    return db.rows(
      `SELECT i.*, p.name_ar AS patient_ar, p.name_en AS patient_en, p.code AS patient_code, p.phone,
              a.code AS appt_code
         FROM invoices i JOIN patients p ON p.id=i.patient_id LEFT JOIN appointments a ON a.id=i.appointment_id
        WHERE ${where} ORDER BY i.issued_at DESC LIMIT 300`, params);
  },

  invoiceGet(id) {
    const inv = db.one(
      `SELECT i.*, p.name_ar AS patient_ar, p.name_en AS patient_en, p.code AS patient_code, p.phone, p.address,
              a.code AS appt_code, a.start_at
         FROM invoices i JOIN patients p ON p.id=i.patient_id LEFT JOIN appointments a ON a.id=i.appointment_id WHERE i.id=?`, [id]);
    return {
      invoice: inv,
      items: db.rows('SELECT * FROM invoice_items WHERE invoice_id=? ORDER BY id', [id]),
      payments: db.rows('SELECT * FROM payments WHERE invoice_id=? ORDER BY paid_at', [id]),
      settings: settingsMap(),
    };
  },

  invoiceCreate(p) {
    const exam = db.one('SELECT * FROM exams WHERE id=?', [p.exam_id]);
    return db.tx(() => {
      const number = nextCode('invoices', 'INV', 4);
      const price = Number(p.price != null ? p.price : (exam ? exam.price : 0));
      const discount = Number(p.discount) || 0;
      const total = price - discount;
      db.run(`INSERT INTO invoices(number,patient_id,appointment_id,issued_at,subtotal,discount,total,paid,status,notes)
              VALUES (?,?,?,?,?,?,?,0,'unpaid',?)`,
        [number, p.patient_id, p.appointment_id || null, nowStamp(), price, discount, total, p.notes || null]);
      const invId = db.lastId();
      db.run('INSERT INTO invoice_items(invoice_id,description_ar,description_en,qty,price,total) VALUES (?,?,?,?,?,?)',
        [invId, exam ? exam.name_ar : (p.description_ar || 'خدمة'), exam ? exam.name_en : (p.description_en || 'Service'),
          1, price, price]);
      return db.one('SELECT * FROM invoices WHERE id=?', [invId]);
    });
  },

  invoicePayment(invoiceId, p) {
    return db.tx(() => {
      const inv = db.one('SELECT * FROM invoices WHERE id=?', [invoiceId]);
      if (!inv) throw new Error('NOT_FOUND');
      const amount = Number(p.amount);
      if (!(amount > 0)) throw new Error('BAD_PAYMENT_AMOUNT');
      db.run('INSERT INTO payments(invoice_id,paid_at,amount,method,ref) VALUES (?,?,?,?,?)',
        [invoiceId, nowStamp(), amount, p.method || 'cash', p.ref || null]);
      const paid = db.one('SELECT COALESCE(SUM(amount),0) AS s FROM payments WHERE invoice_id=?', [invoiceId]).s;
      const status = paid >= inv.total ? 'paid' : (paid > 0 ? 'partial' : 'unpaid');
      db.run('UPDATE invoices SET paid=?, status=? WHERE id=?', [paid, status, invoiceId]);
      return db.one('SELECT * FROM invoices WHERE id=?', [invoiceId]);
    });
  },

  machineSave(m) {
    return db.tx(() => {
      if (m.id) {
        db.run('UPDATE machines SET code=?, name_ar=?, name_en=?, modality=?, room=?, slot_minutes=?, open_at=?, close_at=?, active=? WHERE id=?',
          [m.code, m.name_ar, m.name_en, m.modality, m.room || null, Number(m.slot_minutes) || 15, m.open_at || '08:00',
            m.close_at || '22:00', m.active ? 1 : 0, m.id]);
        return db.one('SELECT * FROM machines WHERE id=?', [m.id]);
      }
      db.run('INSERT INTO machines(code,name_ar,name_en,modality,room,slot_minutes,open_at,close_at,active) VALUES (?,?,?,?,?,?,?,?,1)',
        [m.code, m.name_ar, m.name_en, m.modality, m.room || null, Number(m.slot_minutes) || 15, m.open_at || '08:00', m.close_at || '22:00']);
      return db.one('SELECT * FROM machines WHERE id=?', [db.lastId()]);
    });
  },

  examSave(e) {
    return db.tx(() => {
      if (e.id) {
        db.run('UPDATE exams SET code=?, name_ar=?, name_en=?, modality=?, price=?, duration_minutes=?, prep_ar=?, prep_en=?, active=? WHERE id=?',
          [e.code, e.name_ar, e.name_en, e.modality, Number(e.price) || 0, Number(e.duration_minutes) || 15,
            e.prep_ar || null, e.prep_en || null, e.active ? 1 : 0, e.id]);
        return db.one('SELECT * FROM exams WHERE id=?', [e.id]);
      }
      db.run('INSERT INTO exams(code,name_ar,name_en,modality,price,duration_minutes,prep_ar,prep_en,active) VALUES (?,?,?,?,?,?,?,?,1)',
        [e.code, e.name_ar, e.name_en, e.modality, Number(e.price) || 0, Number(e.duration_minutes) || 15, e.prep_ar || null, e.prep_en || null]);
      return db.one('SELECT * FROM exams WHERE id=?', [db.lastId()]);
    });
  },

  settingsSave(s) {
    return db.tx(() => {
      Object.entries(s).forEach(([k, v]) => {
        db.run('INSERT INTO settings(key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', [k, String(v)]);
      });
      return settingsMap();
    });
  },

  // ---- exports ----
  async saveCsv(payload) {
    const res = await dialog.showSaveDialog(win, {
      title: 'CSV', defaultPath: payload.filename, filters: [{ name: 'CSV', extensions: ['csv'] }],
    });
    if (res.canceled || !res.filePath) return { ok: false, canceled: true };
    fs.writeFileSync(res.filePath, '\uFEFF' + payload.csv, 'utf8');
    return { ok: true, path: res.filePath };
  },

  async savePdf(payload) {
    const res = await dialog.showSaveDialog(win, {
      title: 'PDF', defaultPath: payload.filename, filters: [{ name: 'PDF', extensions: ['pdf'] }],
    });
    if (res.canceled || !res.filePath) return { ok: false, canceled: true };
    const buffer = await renderHtmlToPdf(payload.html, payload.landscape);
    fs.writeFileSync(res.filePath, buffer);
    return { ok: true, path: res.filePath };
  },

  async printHtml(payload) {
    return printHtml(payload.html);
  },

  openPath(p) { if (p) shell.openPath(p); return true; },

  revealDb() { shell.showItemInFolder(db.file); return db.file; },
};

function registerIpc() {
  ipcMain.handle('api', async (event, { name, args }) => {
    const fn = api[name];
    if (!fn) return { ok: false, error: 'UNKNOWN_ACTION' };
    try {
      const data = await fn(...(args || []));
      return { ok: true, data };
    } catch (err) {
      return { ok: false, error: err.message || String(err) };
    }
  });
}

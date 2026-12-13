/* shared helpers: dom, api bridge, formatting, modals, printing */
window.Views = window.Views || {};

window.U = (() => {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  async function api(name, ...args) {
    const res = await window.shuaa.call(name, ...args);
    if (!res || !res.ok) {
      const err = res ? res.error : 'NO_RESPONSE';
      throw new Error(err);
    }
    return res.data;
  }

  const ERR = {
    MACHINE_SLOT_CONFLICT: 'الجهاز مشغول في نفس الوقت — اختر فتحة تانية أو جهاز تاني.',
    BAD_TIME_RANGE: 'وقت النهاية لازم يكون بعد وقت البداية.',
    BAD_PAYMENT_AMOUNT: 'المبلغ لازم يكون أكبر من صفر.',
    NO_REPORT: 'لازم تحفظ التقرير الأول قبل الاعتماد.',
    NOT_FOUND: 'العنصر غير موجود.',
  };
  function errText(e) {
    const msg = (e && e.message) || String(e);
    const key = msg.split(':')[0].trim();
    if (ERR[key]) return ERR[key];
    if (/UNIQUE constraint failed: appointments/.test(msg)) return ERR.MACHINE_SLOT_CONFLICT;
    return msg;
  }

  const pad = (n) => String(n).padStart(2, '0');
  const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseDay = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  function addDays(dayStr, n) { const d = parseDay(dayStr); d.setDate(d.getDate() + n); return isoDay(d); }

  const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const EN_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function fmtDay(dayStr, long) {
    const d = parseDay(dayStr);
    if (window.I18N.lang === 'ar') {
      return long ? `${AR_DAYS[d.getDay()]} ${d.getDate()} ${AR_MONTHS[d.getMonth()]} ${d.getFullYear()}`
        : `${d.getDate()} ${AR_MONTHS[d.getMonth()]}`;
    }
    return long ? `${EN_DAYS[d.getDay()]}, ${d.getDate()} ${EN_MONTHS[d.getMonth()]} ${d.getFullYear()}`
      : `${d.getDate()} ${EN_MONTHS[d.getMonth()]}`;
  }
  function fmtTime(ts) { return ts ? ts.slice(11, 16) : ''; }
  function fmtDateTime(ts) {
    if (!ts) return '—';
    return `${ts.slice(8, 10)}/${ts.slice(5, 7)} ${ts.slice(11, 16)}`;
  }
  function money(v, cur) {
    const n = Number(v || 0);
    const s = n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
    return `${s} ${cur || ''}`.trim();
  }
  function age(birth) {
    if (!birth) return '—';
    const b = new Date(birth);
    const now = new Date();
    let a = now.getFullYear() - b.getFullYear();
    const m = now.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < b.getDate())) a -= 1;
    return a;
  }
  function initials(name) {
    const parts = String(name || '').trim().split(/\s+/);
    return (parts[0] || '').slice(0, 1) + (parts[1] ? parts[1].slice(0, 1) : '');
  }

  const STATUS = {
    booked: 'محجوز', arrived: 'وصل', in_progress: 'جاري الفحص', completed: 'تم الفحص',
    reported: 'تم التقرير', delivered: 'تم التسليم', cancelled: 'ملغي', no_show: 'لم يحضر',
    draft: 'مسودة', final: 'نهائي', unpaid: 'غير مدفوع', partial: 'مدفوع جزئيًا', paid: 'مدفوع',
    stat: 'طارئ', urgent: 'مستعجل', routine: 'عادي',
  };
  function statusChip(st) {
    return `<span class="chip ${st}"><i class="d"></i>${esc(t(STATUS[st] || st))}</span>`;
  }
  function modChip(m) {
    const lab = { xray: 'XR', ct: 'CT', mri: 'MR', us: 'US', mammo: 'MG' }[m] || m;
    return `<span class="mod ${m}">${lab}</span>`;
  }
  function modName(m) {
    return { xray: t('أشعة عادية'), ct: t('مقطعية'), mri: t('رنين'), us: t('سونار'), mammo: t('الماموجرام') }[m] || m;
  }

  const icons = {
    dash: '<path d="M3 13h6V3H3v10zm0 8h6v-6H3v6zm8 0h10V11H11v10zm0-18v6h10V3H11z"/>',
    cal: '<path d="M7 2v3M17 2v3M3.5 8.5h17M4 5h16a1 1 0 011 1v14a1 1 0 01-1 1H4a1 1 0 01-1-1V6a1 1 0 011-1z"/>',
    queue: '<path d="M4 6h16M4 12h10M4 18h13"/>',
    users: '<path d="M16 20v-1.5A3.5 3.5 0 0012.5 15h-5A3.5 3.5 0 004 18.5V20M10 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM20 20v-1.5a3.5 3.5 0 00-2.6-3.4M15.5 4.2a3.5 3.5 0 010 6.6"/>',
    report: '<path d="M6 2h8l4 4v16H6zM14 2v4h4M9 12h6M9 16h6M9 8h2"/>',
    stetho: '<path d="M6 3v5a4 4 0 008 0V3M4 3h4M12 3h4M10 12v3a5 5 0 0010 0v-2M20 8.5a1.5 1.5 0 100 3 1.5 1.5 0 000-3z"/>',
    box: '<path d="M3 8l9-5 9 5v8l-9 5-9-5V8zM3 8l9 5 9-5M12 13v8"/>',
    invoice: '<path d="M6 2h12v20l-3-2-3 2-3-2-3 2V2zM9 7h6M9 11h6M9 15h4"/>',
    cog: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/>',
  };
  function icon(name, cls) {
    return `<svg class="ico ${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${icons[name] || ''}</svg>`;
  }

  // ---- toasts / modal ----
  function toast(msg, isErr) {
    const root = document.getElementById('toastRoot');
    const el = document.createElement('div');
    el.className = 'toast' + (isErr ? ' err' : '');
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateY(6px)'; el.style.transition = '.25s'; }, 2600);
    setTimeout(() => el.remove(), 3000);
  }

  function modal({ title, body, footer, wide, narrow, onMount }) {
    const root = document.getElementById('modalRoot');
    const back = document.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = `<div class="modal ${wide ? 'wide' : ''} ${narrow ? 'narrow' : ''}">
      <div class="modal-h"><h2>${esc(title || '')}</h2><button class="x-btn" data-close>&times;</button></div>
      <div class="modal-b">${body || ''}</div>
      ${footer ? `<div class="modal-f">${footer}</div>` : ''}
    </div>`;
    root.appendChild(back);
    const close = () => back.remove();
    back.addEventListener('click', (e) => { if (e.target === back || e.target.hasAttribute('data-close')) close(); });
    document.addEventListener('keydown', function onEsc(e) {
      if (e.key === 'Escape') { close(); document.removeEventListener('keydown', onEsc); }
    });
    if (onMount) onMount(back, close);
    return { el: back, close };
  }

  function confirmModal(title, text, onYes, danger) {
    const m = modal({
      title, narrow: true,
      body: `<p style="font-size:13.5px;line-height:1.7;margin:0">${esc(text)}</p>`,
      footer: `<button class="btn ghost" data-close>${t('إلغاء')}</button>
               <button class="btn ${danger ? 'danger' : 'primary'}" id="cfmYes">${t('تأكيد')}</button>`,
    });
    m.el.querySelector('#cfmYes').addEventListener('click', () => { m.close(); onYes(); });
  }

  // ---- csv ----
  function toCsv(rows, headers) {
    const esc2 = (v) => {
      const s = String(v == null ? '' : v);
      return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const head = headers.map((h) => esc2(h)).join(',');
    const body = rows.map((r) => r.map(esc2).join(',')).join('\n');
    return head + '\n' + body;
  }
  async function exportCsv(filename, rows, headers) {
    const csv = toCsv(rows, headers);
    const res = await api('saveCsv', { filename, csv });
    if (res && res.ok) toast(t('تم التصدير') + ' — ' + res.path);
    else if (res && res.canceled) { /* silent */ }
    return res;
  }
  async function exportPdf(filename, html, landscape) {
    const res = await api('savePdf', { filename, html, landscape });
    if (res && res.ok) toast(t('تم التصدير') + ' — ' + res.path);
    return res;
  }

  // ---- print documents (standalone HTML, light) ----
  const docCss = `
    *{box-sizing:border-box}
    body{margin:0;padding:26px 30px;font-family:'Segoe UI',Tahoma,sans-serif;color:#16232b;font-size:12.5px;background:#fff}
    .head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0f7a6b;padding-bottom:12px;margin-bottom:14px}
    .cn{font-size:19px;font-weight:700;color:#0f5c52;margin:0 0 3px}
    .cs{font-size:11px;color:#5c6f78;line-height:1.6}
    .badge{font-family:monospace;font-size:11px;border:1px solid #b9cdd4;border-radius:5px;padding:3px 8px;color:#37525c}
    h2.sec{font-size:12px;letter-spacing:1.2px;text-transform:uppercase;color:#0f7a6b;margin:16px 0 6px;border-bottom:1px solid #e2ebee;padding-bottom:4px}
    .kv{display:grid;grid-template-columns:repeat(4,1fr);gap:8px 14px;margin-bottom:6px}
    .kv div span{display:block;font-size:10px;color:#6b8189;letter-spacing:.4px}
    .kv div b{font-size:12.5px;font-weight:600}
    .body-txt{white-space:pre-wrap;line-height:1.85;font-size:12.5px;background:#f7fafb;border:1px solid #e2ebee;border-radius:6px;padding:10px 12px;min-height:52px}
    table{width:100%;border-collapse:collapse;margin-top:6px}
    th{text-align:start;background:#eef4f6;font-size:10.5px;letter-spacing:.6px;text-transform:uppercase;color:#4c6670;padding:7px 8px;border-bottom:1px solid #d6e3e7}
    td{padding:7px 8px;border-bottom:1px solid #eaf0f2;font-size:12px}
    .tot{display:flex;justify-content:flex-start;gap:26px;margin-top:10px;font-size:13px}
    .tot .v{font-family:monospace;font-weight:700;font-size:15px}
    .foot{margin-top:24px;border-top:1px solid #e2ebee;padding-top:9px;font-size:10.5px;color:#6b8189;line-height:1.7}
    .sig{display:flex;justify-content:space-between;margin-top:34px;font-size:11px;color:#4c6670}
    .sig div{width:44%;border-top:1px dashed #9fb4bb;padding-top:6px;text-align:center}
    .stamp{position:absolute;opacity:.10;inset-inline-end:34px;bottom:150px;width:130px;height:130px;border:3px solid #0f7a6b;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#0f7a6b;font-weight:700;font-size:13px;text-align:center}
    @page{margin:12mm}
  `;

  function docHead(s, docTitle, refLabel, refVal, extra) {
    return `<div class="head">
      <div><div class="cn">${esc(s.centre_name_ar || '')}</div>
        <div class="cs">${esc(s.centre_name_en || '')}<br>${esc(s.address_ar || '')} · ${esc(s.phone || '')}${s.tax_id ? ' · ' + esc(t('الرقم الضريبي')) + ' ' + esc(s.tax_id) : ''}</div></div>
      <div style="text-align:end"><div class="badge">${esc(refLabel)} ${esc(refVal)}</div>
        <div class="cs" style="margin-top:6px">${esc(docTitle)}</div>${extra || ''}</div>
    </div>`;
  }

  function reportHtml(appt, report, s) {
    const lang = window.I18N.lang;
    const pName = lang === 'ar' ? appt.patient_ar : (appt.patient_en || appt.patient_ar);
    const examName = lang === 'ar' ? appt.exam_ar : (appt.exam_en || appt.exam_ar);
    const radName = (report && report.rad_name) ? report.rad_name
      : (lang === 'ar' ? (appt.rad_ar || '') : (appt.rad_en || appt.rad_ar || ''));
    return `<!DOCTYPE html><html dir="${lang === 'ar' ? 'rtl' : 'ltr'}" lang="${lang}"><head><meta charset="utf-8"><style>${docCss}
      body{position:relative}</style></head><body>
      ${docHead(s, t('تقرير أشعة تشخيصية'), t('رقم الفحص'), appt.code)}
      <h2 class="sec">${t('بيانات المريض')}</h2>
      <div class="kv">
        <div><span>${t('الاسم')}</span><b>${esc(pName)}</b></div>
        <div><span>${t('الكود')}</span><b>${esc(appt.patient_code)}</b></div>
        <div><span>${t('السن')}</span><b>${age(appt.patient_birth)}</b></div>
        <div><span>${t('النوع')}</span><b>${appt.patient_gender === 'female' ? t('أنثى') : t('ذكر')}</b></div>
        <div><span>${t('الفحص')}</span><b>${esc(examName)}</b></div>
        <div><span>${t('الجهاز')}</span><b>${esc(appt.machine_code)}</b></div>
        <div><span>${t('التاريخ')}</span><b>${esc(fmtDay(appt.start_at.slice(0, 10), true))} · ${esc(fmtTime(appt.start_at))}</b></div>
        <div><span>${t('الطبيب المحوّل')}</span><b>${esc(appt.doctor_ar || '—')}</b></div>
      </div>
      ${report && report.clinical_notes ? `<h2 class="sec">${t('الملاحظات الإكلينيكية')}</h2><div class="body-txt">${esc(report.clinical_notes)}</div>` : ''}
      <h2 class="sec">${t('التقنية')}</h2><div class="body-txt">${esc((report && report.technique) || '—')}</div>
      <h2 class="sec">${t('الوصف')}</h2><div class="body-txt">${esc((report && report.findings) || '—')}</div>
      <h2 class="sec">${t('الانطباع')}</h2><div class="body-txt">${esc((report && report.impression) || '—')}</div>
      ${report && report.recommendation ? `<h2 class="sec">${t('التوصية')}</h2><div class="body-txt">${esc(report.recommendation)}</div>` : ''}
      <div class="sig"><div>${esc(radName || '')}<br>${t('طبيب الأشعة')}</div><div>${t('ختم المركز')}</div></div>
      <div class="foot">${esc(lang === 'ar' ? (s.footer_note_ar || '') : (s.footer_note_en || ''))}<br>
        ${report && report.finalized_at ? esc(t('معتمد') + ': ' + fmtDateTime(report.finalized_at)) : esc(t('مسودة'))} · ${esc(appt.code)}</div>
    </body></html>`;
  }

  function invoiceHtml(inv, items, payments, s) {
    const lang = window.I18N.lang;
    const pName = lang === 'ar' ? inv.patient_ar : (inv.patient_en || inv.patient_ar);
    return `<!DOCTYPE html><html dir="${lang === 'ar' ? 'rtl' : 'ltr'}" lang="${lang}"><head><meta charset="utf-8"><style>${docCss}</style></head><body>
      ${docHead(s, t('فاتورة'), t('رقم الفاتورة'), inv.number)}
      <div class="kv">
        <div><span>${t('المريض')}</span><b>${esc(pName)}</b></div>
        <div><span>${t('الكود')}</span><b>${esc(inv.patient_code)}</b></div>
        <div><span>${t('الهاتف')}</span><b>${esc(inv.phone || '—')}</b></div>
        <div><span>${t('التاريخ')}</span><b>${esc(fmtDateTime(inv.issued_at))}</b></div>
      </div>
      <h2 class="sec">${t('التفاصيل')}</h2>
      <table><thead><tr><th>${t('الفحص')}</th><th>${t('عدد')}</th><th>${t('السعر')}</th><th>${t('الإجمالي')}</th></tr></thead><tbody>
      ${items.map((it) => `<tr><td>${esc(lang === 'ar' ? it.description_ar : (it.description_en || it.description_ar))}</td>
        <td>${it.qty}</td><td>${money(it.price)}</td><td>${money(it.total)}</td></tr>`).join('')}
      </tbody></table>
      <div class="tot"><div>
        <div>${t('السعر')}: <span class="v">${money(inv.subtotal, s.currency)}</span></div>
        ${inv.discount ? `<div style="margin-top:4px">${t('الخصم')}: − ${money(inv.discount, s.currency)}</div>` : ''}
        <div style="margin-top:4px">${t('الإجمالي')}: <span class="v">${money(inv.total, s.currency)}</span></div>
        <div style="margin-top:4px;color:#0f7a6b">${t('المدفوع')}: ${money(inv.paid, s.currency)}</div>
        <div style="margin-top:4px;color:#a33">${t('المتبقي')}: ${money(inv.total - inv.paid, s.currency)}</div>
      </div></div>
      ${payments.length ? `<h2 class="sec">${t('المدفوعات')}</h2><table><thead><tr><th>${t('التاريخ')}</th><th>${t('المبلغ')}</th><th>${t('طريقة الدفع')}</th></tr></thead><tbody>
        ${payments.map((p) => `<tr><td>${esc(fmtDateTime(p.paid_at))}</td><td>${money(p.amount)}</td><td>${esc(t(p.method === 'cash' ? 'نقدي' : p.method === 'card' ? 'كارت' : 'تحويل'))}</td></tr>`).join('')}
      </tbody></table>` : ''}
      <div class="foot">${esc(lang === 'ar' ? (s.footer_note_ar || '') : (s.footer_note_en || ''))}</div>
    </body></html>`;
  }

  function daySheetHtml(day, appts, machines, s) {
    const lang = window.I18N.lang;
    const rows = appts.slice().sort((a, b) => a.start_at.localeCompare(b.start_at));
    return `<!DOCTYPE html><html dir="${lang === 'ar' ? 'rtl' : 'ltr'}" lang="${lang}"><head><meta charset="utf-8"><style>${docCss}</style></head><body>
      ${docHead(s, t('جدول فحوصات اليوم'), t('التاريخ'), fmtDay(day, true))}
      <table><thead><tr>
        <th>${t('الوقت')}</th><th>${t('الجهاز')}</th><th>${t('المريض')}</th><th>${t('الفحص')}</th>
        <th>${t('الطبيب المحوّل')}</th><th>${t('الأولوية')}</th><th>${t('الحالة')}</th></tr></thead><tbody>
      ${rows.map((a) => `<tr>
        <td style="font-family:monospace">${esc(fmtTime(a.start_at))}–${esc(fmtTime(a.end_at))}</td>
        <td>${esc(a.machine_code)}</td>
        <td>${esc(lang === 'ar' ? a.patient_ar : (a.patient_en || a.patient_ar))}</td>
        <td>${esc(lang === 'ar' ? a.exam_ar : (a.exam_en || a.exam_ar))}</td>
        <td>${esc(a.doctor_ar || '—')}</td>
        <td>${esc(t(STATUS[a.priority] || a.priority))}</td>
        <td>${esc(t(STATUS[a.status] || a.status))}</td></tr>`).join('')}
      </tbody></table>
      <div class="foot">${rows.length} ${esc(t('فحوصات اليوم'))} · ${esc(machines.map((m) => m.code).join(' · '))}</div>
    </body></html>`;
  }

  function daysAgo(ts) {
    if (!ts) return '';
    const d = new Date(ts.replace(' ', 'T'));
    const diff = Math.round((Date.now() - d.getTime()) / 60000);
    if (diff < 1) return 'now';
    if (diff < 60) return `${diff}m`;
    if (diff < 1440) return `${Math.round(diff / 60)}h`;
    return `${Math.round(diff / 1440)}d`;
  }

  return {
    esc, $, $$, api, errText, pad, isoDay, parseDay, addDays, fmtDay, fmtTime, fmtDateTime, money, age, initials,
    STATUS, statusChip, modChip, modName, icon, toast, modal, confirmModal, toCsv, exportCsv, exportPdf,
    reportHtml, invoiceHtml, daySheetHtml, daysAgo,
  };
})();

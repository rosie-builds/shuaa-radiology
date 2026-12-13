/* shell: navigation, clock, shared dialogs */
window.Views = window.Views || {};

const App = (() => {
  const S = { boot: null, route: 'dashboard', params: {}, lang: 'ar' };
  let tickTimer = null;

  const NAV = [
    { id: 'dashboard', ico: 'dash', label: 'لوحة التشغيل' },
    { id: 'schedule', ico: 'cal', label: 'الحجز والمواعيد' },
    { id: 'worklist', ico: 'queue', label: 'طابور الفحص', badge: 'queue' },
    { id: 'patients', ico: 'users', label: 'المرضى' },
    { id: 'reports', ico: 'report', label: 'التقارير', badge: 'reports' },
    { id: 'doctors', ico: 'stetho', label: 'الأطباء المحوّلون' },
    { id: 'delivery', ico: 'box', label: 'التسليم' },
    { id: 'invoices', ico: 'invoice', label: 'الفواتير' },
    { id: 'settings', ico: 'cog', label: 'الإعدادات' },
  ];

  async function boot() {
    window.I18N.set(window.I18N.lang);
    S.boot = await U.api('boot');
    renderNav();
    applyShellLang();
    bindShell();
    startClock();
    await go(localStorage.getItem('shuaa.route') || 'dashboard');
  }

  function renderNav() {
    const nav = U.$('#nav');
    nav.innerHTML = NAV.map((n) => `
      <button class="nav-item" data-route="${n.id}">
        ${U.icon(n.ico)}<span>${U.esc(t(n.label))}</span>
        ${n.badge ? `<span class="badge" data-badge="${n.badge}"></span>` : ''}
      </button>`).join('');
    nav.querySelectorAll('.nav-item').forEach((b) => b.addEventListener('click', () => go(b.dataset.route)));
  }

  function applyShellLang() {
    U.$$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    const pb = U.$('#btnPrintToday'); if (pb) pb.textContent = t('طباعة اليوم');
    const nb = U.$('#btnNewAppt'); if (nb) nb.innerHTML = `<span class="plus">+</span><span>${t('حجز جديد')}</span>`;
    const lb = U.$('#langBtn'); if (lb) lb.textContent = window.I18N.lang === 'ar' ? 'EN' : 'ع';
  }

  function bindShell() {
    U.$('#langBtn').addEventListener('click', async () => {
      window.I18N.set(window.I18N.lang === 'ar' ? 'en' : 'ar');
      renderNav();
      applyShellLang();
      U.$('#langBtn').textContent = window.I18N.lang === 'ar' ? 'EN' : 'ع';
      await go(S.route, S.params, true);
    });
    U.$('#btnNewAppt').addEventListener('click', () => openBooking({ date: S.boot.today }));
    U.$('#btnPrintToday').addEventListener('click', () => {
      const day = (S.params && S.params.date) || S.boot.today;
      printDay(day);
    });
    U.$('#langBtn').textContent = window.I18N.lang === 'ar' ? 'EN' : 'ع';
  }

  function startClock() {
    const el = U.$('#clock');
    const upd = () => {
      const d = new Date();
      el.textContent = `${U.pad(d.getHours())}:${U.pad(d.getMinutes())}:${U.pad(d.getSeconds())}`;
    };
    upd();
    clearInterval(tickTimer);
    tickTimer = setInterval(upd, 1000);
    setInterval(refreshBadges, 30000);
    setTimeout(refreshBadges, 800);
  }

  async function refreshBadges() {
    try {
      const d = await U.api('dashboard');
      const q = (d.counts.arrived || 0) + (d.counts.in_progress || 0);
      const rb = U.$('[data-badge="queue"]');
      if (rb) { rb.textContent = q || ''; rb.style.display = q ? '' : 'none'; }
      const rp = U.$('[data-badge="reports"]');
      if (rp) { rp.textContent = d.awaiting.n || ''; rp.style.display = d.awaiting.n ? '' : 'none'; }
      U.$('#datePill').textContent = U.fmtDay(S.boot.today, true);
    } catch (_) { /* ignore */ }
  }

  async function go(route, params, keepParams) {
    S.route = route;
    S.params = params || (keepParams ? S.params : {});
    localStorage.setItem('shuaa.route', route);
    U.$$('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.route === route));
    const view = U.$('#view');
    view.innerHTML = '';
    const v = Views[route];
    U.$('#pageTitle').textContent = v.title ? v.title() : '';
    U.$('#pageSub').textContent = v.sub ? v.sub() : '';
    try {
      await v.render(view, S.params);
    } catch (e) {
      view.innerHTML = `<div class="empty">${U.esc(U.errText(e))}</div>`;
    }
    refreshBadges();
  }

  function refresh() { return go(S.route, S.params, true); }

  // ---------------- shared: booking dialog ----------------
  async function openBooking(opts) {
    const o = opts || {};
    const [patients, exams] = await Promise.all([U.api('patients', ''), Promise.resolve(S.boot.exams)]);
    const machines = S.boot.machines.filter((m) => m.active);
    const patOpts = patients.map((p) => `<option value="${p.id}" ${o.patient_id === p.id ? 'selected' : ''}>${U.esc(p.name_ar)} — ${U.esc(p.code)}${p.phone ? ' · ' + U.esc(p.phone) : ''}</option>`).join('');
    const mOpts = machines.map((m) => `<option value="${m.id}" data-mod="${m.modality}" ${o.machine_id === m.id ? 'selected' : ''}>${U.esc(m.code)} · ${U.esc(t('اسم') === 'Name' ? m.name_en : m.name_ar)}</option>`).join('');
    const docOpts = `<option value="">${t('لا يوجد')}</option>` + S.boot.doctors.map((d) => `<option value="${d.id}" ${o.doctor_id === d.id ? 'selected' : ''}>${U.esc(d.name_ar)} — ${d.commission_pct}%</option>`).join('');
    const body = `
      <div class="form-grid">
        <div class="field span2">
          <label>${t('المريض')}</label>
          <div class="row">
            <select class="inp" id="bPatient">${patOpts || `<option value="">—</option>`}</select>
            <button class="btn sm" id="bNewPatient">+ ${t('مريض جديد')}</button>
          </div>
        </div>
        <div class="field"><label>${t('الجهاز')}</label><select class="inp" id="bMachine">${mOpts}</select></div>
        <div class="field"><label>${t('الفحص')}</label><select class="inp" id="bExam"></select></div>
        <div class="field"><label>${t('التاريخ')}</label><input class="inp mono" type="date" id="bDate" value="${o.date || S.boot.today}"></div>
        <div class="field"><label>${t('الوقت')}</label><input class="inp mono" type="time" id="bTime" step="300" value="${o.time || '09:00'}"></div>
        <div class="field"><label>${t('الأولوية')}</label>
          <select class="inp" id="bPriority">
            <option value="routine">${t('عادي')}</option><option value="urgent">${t('مستعجل')}</option><option value="stat">${t('طارئ')}</option>
          </select></div>
        <div class="field"><label>${t('الطبيب المحوّل')}</label><select class="inp" id="bDoctor">${docOpts}</select></div>
        <div class="field span2"><label>${t('ملاحظات')}</label><textarea class="inp" id="bNotes" rows="2"></textarea></div>
        <div class="span2" id="bPrep" style="font-size:12px;color:var(--muted);background:#0b1218;border:1px solid var(--line);border-radius:7px;padding:9px 11px"></div>
      </div>
      <div id="bErr" style="display:none;margin-top:12px;color:var(--red);font-size:12.5px;background:var(--red-soft);border:1px solid rgba(255,111,111,.3);padding:9px 11px;border-radius:7px"></div>`;
    const m = U.modal({
      title: o.appointment ? t('تعديل') + ' ' + o.appointment.code : t('حجز جديد'),
      body,
      footer: `<button class="btn ghost" data-close>${t('إلغاء')}</button>
               <button class="btn primary" id="bSave">${t('حفظ')}</button>`,
      onMount(root) {
        const machineSel = root.querySelector('#bMachine');
        const examSel = root.querySelector('#bExam');
        const prep = root.querySelector('#bPrep');
        function fillExams() {
          const mod = machineSel.selectedOptions[0].dataset.mod;
          const list = exams.filter((e) => e.modality === mod && e.active);
          examSel.innerHTML = list.map((e) => `<option value="${e.id}">${U.esc(window.I18N.lang === 'ar' ? e.name_ar : e.name_en)} · ${U.money(e.price, S.boot.settings.currency)} · ${e.duration_minutes}${t('دقيقة')}</option>`).join('');
          showPrep();
        }
        function showPrep() {
          const ex = exams.find((e) => String(e.id) === examSel.value);
          prep.innerHTML = ex ? `<b style="color:var(--ink-2)">${t('تحضير الفحص')}:</b> ${U.esc(window.I18N.lang === 'ar' ? (ex.prep_ar || '—') : (ex.prep_en || ex.prep_ar || '—'))}` : '';
        }
        machineSel.addEventListener('change', fillExams);
        examSel.addEventListener('change', showPrep);
        fillExams();
        root.querySelector('#bNewPatient').addEventListener('click', () => {
          openPatientForm(null, (created) => {
            U.api('patients', '').then((list) => {
              root.querySelector('#bPatient').innerHTML = list.map((p) => `<option value="${p.id}" ${p.id === created.id ? 'selected' : ''}>${U.esc(p.name_ar)} — ${U.esc(p.code)}</option>`).join('');
            });
          });
        });
        root.querySelector('#bSave').addEventListener('click', async () => {
          const errEl = root.querySelector('#bErr');
          errEl.style.display = 'none';
          const payload = {
            patient_id: Number(root.querySelector('#bPatient').value),
            machine_id: Number(machineSel.value),
            exam_id: Number(examSel.value),
            doctor_id: Number(root.querySelector('#bDoctor').value) || null,
            date: root.querySelector('#bDate').value,
            time: root.querySelector('#bTime').value,
            priority: root.querySelector('#bPriority').value,
            notes: root.querySelector('#bNotes').value || null,
          };
          if (!payload.patient_id) { errEl.textContent = 'اختر مريضًا أولًا.'; errEl.style.display = 'block'; return; }
          try {
            if (o.appointment) await U.api('appointmentUpdate', o.appointment.id, payload);
            else await U.api('appointmentCreate', payload);
            U.toast(t('تم حفظ الحجز'));
            m.close();
            refresh();
          } catch (e) {
            errEl.textContent = U.errText(e);
            errEl.style.display = 'block';
          }
        });
      },
    });
  }

  // ---------------- shared: patient form ----------------
  function openPatientForm(patient, onSaved) {
    const p = patient || {};
    const m = U.modal({
      title: p.id ? t('تعديل') + ' · ' + p.name_ar : t('مريض جديد'),
      body: `<div class="form-grid">
        <div class="field"><label>${t('الاسم')} (عربي)</label><input class="inp" id="pNameAr" value="${U.esc(p.name_ar || '')}"></div>
        <div class="field"><label>${t('الاسم')} (English)</label><input class="inp" id="pNameEn" value="${U.esc(p.name_en || '')}"></div>
        <div class="field"><label>${t('الموبايل')}</label><input class="inp mono" id="pPhone" value="${U.esc(p.phone || '')}"></div>
        <div class="field"><label>${t('النوع')}</label><select class="inp" id="pGender">
          <option value="male" ${p.gender === 'male' ? 'selected' : ''}>${t('ذكر')}</option>
          <option value="female" ${p.gender === 'female' ? 'selected' : ''}>${t('أنثى')}</option></select></div>
        <div class="field"><label>${t('تاريخ الميلاد')}</label><input class="inp mono" type="date" id="pBirth" value="${U.esc(p.birth_date || '')}"></div>
        <div class="field"><label>${t('الرقم القومي')}</label><input class="inp mono" id="pNid" value="${U.esc(p.national_id || '')}"></div>
        <div class="field span2"><label>${t('العنوان')}</label><input class="inp" id="pAddr" value="${U.esc(p.address || '')}"></div>
        <div class="field span2"><label>${t('ملاحظات')}</label><textarea class="inp" id="pNotes" rows="2">${U.esc(p.notes || '')}</textarea></div>
      </div>`,
      footer: `<button class="btn ghost" data-close>${t('إلغاء')}</button><button class="btn primary" id="pSave">${t('حفظ')}</button>`,
      onMount(root) {
        root.querySelector('#pSave').addEventListener('click', async () => {
          const payload = {
            id: p.id || null,
            name_ar: root.querySelector('#pNameAr').value.trim(),
            name_en: root.querySelector('#pNameEn').value.trim(),
            phone: root.querySelector('#pPhone').value.trim(),
            gender: root.querySelector('#pGender').value,
            birth_date: root.querySelector('#pBirth').value || null,
            national_id: root.querySelector('#pNid').value.trim(),
            address: root.querySelector('#pAddr').value.trim(),
            notes: root.querySelector('#pNotes').value.trim(),
          };
          if (!payload.name_ar) { U.toast('الاسم مطلوب', true); return; }
          try {
            const saved = await U.api('patientSave', payload);
            U.toast(t('تم الحفظ'));
            m.close();
            if (onSaved) onSaved(saved);
            refresh();
          } catch (e) { U.toast(U.errText(e), true); }
        });
      },
    });
  }

  // ---------------- shared: appointment dialog ----------------
  async function openAppointment(id) {
    const a = await U.api('appointmentGet', id);
    if (!a) return;
    const cur = S.boot.settings.currency;
    const actions = [];
    const add = (label, cls, fn, idn) => actions.push(`<button class="btn ${cls || ''}" id="${idn}">${label}</button>`);
    if (a.status === 'booked') add(t('تسجيل الوصول'), 'primary', 'arrived', 'aArrive');
    if (a.status === 'arrived') add(t('ابدأ الفحص'), 'primary', 'in_progress', 'aStart');
    if (a.status === 'in_progress') add(t('أنه الفحص'), 'primary', 'completed', 'aFinish');
    const body = `
      <div class="row" style="margin-bottom:12px;gap:8px;flex-wrap:wrap">
        ${U.statusChip(a.status)}${U.modChip(a.modality)}
        <span class="chip ${a.priority}">${t(U.STATUS[a.priority])}</span>
        <span class="mono small muted">${U.esc(a.code)}</span>
      </div>
      <div class="grid" style="grid-template-columns:1fr 1fr;gap:14px">
        <div>
          <dl class="kv">
            <dt>${t('المريض')}</dt><dd><b>${U.esc(window.I18N.lang === 'ar' ? a.patient_ar : (a.patient_en || a.patient_ar))}</b> · <span class="mono muted">${U.esc(a.patient_code)}</span></dd>
            <dt>${t('الموبايل')}</dt><dd class="mono">${U.esc(a.patient_phone || '—')}</dd>
            <dt>${t('السن')}</dt><dd>${U.age(a.patient_birth)} · ${a.patient_gender === 'female' ? t('أنثى') : t('ذكر')}</dd>
            <dt>${t('الفحص')}</dt><dd>${U.esc(window.I18N.lang === 'ar' ? a.exam_ar : (a.exam_en || a.exam_ar))}</dd>
            <dt>${t('الجهاز')}</dt><dd>${U.esc(a.machine_code)} · ${U.esc(a.room || '')}</dd>
            <dt>${t('الوقت')}</dt><dd class="mono">${U.fmtTime(a.start_at)} – ${U.fmtTime(a.end_at)} · ${U.esc(U.fmtDay(a.start_at.slice(0, 10)))}</dd>
            <dt>${t('الطبيب المحوّل')}</dt><dd>${U.esc(a.doctor_ar || '—')}</dd>
            <dt>${t('السعر')}</dt><dd class="mono">${U.money(a.exam_price, cur)}</dd>
          </dl>
        </div>
        <div>
          <div class="card" style="padding:12px">
            <div class="tiny muted" style="margin-bottom:6px">${t('ملاحظات')}</div>
            <div class="small" style="line-height:1.6">${U.esc(a.notes || '—')}</div>
          </div>
          <div class="grid" style="gap:8px;margin-top:10px">
            <button class="btn" id="aReport">${a.report_id ? t('عرض') + ' ' + t('التقرير') : t('كتابة التقرير')}</button>
            <button class="btn" id="aInvoice">${a.invoice_id ? t('عرض') + ' ' + t('فاتورة') : t('فاتورة')}</button>
            <button class="btn" id="aMove">${t('تأجيل الموعد')}</button>
            <button class="btn" id="aEdit">${t('تعديل')}</button>
            ${['cancelled', 'delivered'].includes(a.status) ? '' : `<button class="btn danger" id="aCancel">${t('ملغي')}</button>`}
          </div>
        </div>
      </div>`;
    const m = U.modal({
      title: t('حجز موعد') + ' · ' + a.code,
      wide: true,
      body,
      footer: `${actions.join('')}<span class="spacer"></span><button class="btn ghost" data-close>${t('إغلاق')}</button>`,
      onMount(root) {
        root.querySelectorAll('#aArrive,#aStart,#aFinish').forEach((b) => b.addEventListener('click', async () => {
          try {
            await U.api('appointmentStatus', a.id, b.id === 'aArrive' ? 'arrived' : b.id === 'aStart' ? 'in_progress' : 'completed');
            m.close(); U.toast(t('تم الحفظ')); refresh();
          } catch (e) { U.toast(U.errText(e), true); }
        }));
        root.querySelector('#aReport').addEventListener('click', () => { m.close(); window.openReportEditor(a.id); });
        root.querySelector('#aInvoice').addEventListener('click', () => {
          m.close();
          if (a.invoice_id) window.openInvoice(a.invoice_id);
          else window.createInvoiceFor(a);
        });
        root.querySelector('#aMove').addEventListener('click', () => { m.close(); openMove(a); });
        root.querySelector('#aEdit').addEventListener('click', () => { m.close(); openBooking({ appointment: a, date: a.start_at.slice(0, 10), time: U.fmtTime(a.start_at), machine_id: a.machine_id, patient_id: a.patient_id, doctor_id: a.doctor_id }); });
        const cancelBtn = root.querySelector('#aCancel');
        if (cancelBtn) cancelBtn.addEventListener('click', () => {
          U.confirmModal(t('إلغاء'), 'سيتم إلغاء الحجز وتحرير الوقت على الجهاز.', async () => {
            try { await U.api('appointmentStatus', a.id, 'cancelled'); m.close(); U.toast(t('تم الحفظ')); refresh(); } catch (e) { U.toast(U.errText(e), true); }
          }, true);
        });
      },
    });
  }

  function openMove(a) {
    const m = U.modal({
      title: t('تأجيل الموعد') + ' · ' + a.code,
      narrow: true,
      body: `<div class="form-grid">
        <div class="field"><label>${t('التاريخ')}</label><input class="inp mono" type="date" id="mvDate" value="${a.start_at.slice(0, 10)}"></div>
        <div class="field"><label>${t('الوقت')}</label><input class="inp mono" type="time" id="mvTime" step="300" value="${U.fmtTime(a.start_at)}"></div>
        <div class="span2 tiny muted">${t('الجهاز')}: ${U.esc(a.machine_code)} · ${U.esc(a.room || '')}</div>
      </div>
      <div id="mvErr" style="display:none;margin-top:10px;color:var(--red);font-size:12.5px"></div>`,
      footer: `<button class="btn ghost" data-close>${t('إلغاء')}</button><button class="btn primary" id="mvSave">${t('حفظ')}</button>`,
      onMount(root) {
        root.querySelector('#mvSave').addEventListener('click', async () => {
          const d = root.querySelector('#mvDate').value;
          const tt = root.querySelector('#mvTime').value;
          try {
            await U.api('appointmentMove', a.id, d, tt);
            m.close(); U.toast(t('تم الحفظ')); refresh();
          } catch (e) {
            const el = root.querySelector('#mvErr');
            el.textContent = U.errText(e); el.style.display = 'block';
          }
        });
      },
    });
  }

  async function printDay(day) {
    const appts = await U.api('schedule', day);
    const html = U.daySheetHtml(day, appts, S.boot.machines, S.boot.settings);
    await U.exportPdf(`shuaa-day-${day}.pdf`, html);
  }

  return { S, boot, go, refresh, openBooking, openAppointment, openPatientForm, openMove, printDay, refreshBadges };
})();

window.App = App;
window.openBooking = App.openBooking;
window.openAppointment = App.openAppointment;
window.openPatientForm = App.openPatientForm;
window.printDay = App.printDay;

document.addEventListener('DOMContentLoaded', () => App.boot().catch((e) => {
  document.body.innerHTML = `<pre style="color:#f88;padding:30px">${U.esc(e.stack || e.message)}</pre>`;
}));

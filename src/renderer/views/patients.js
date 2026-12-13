Views.patients = {
  title: () => t('المرضى'),
  sub: () => t('ملف المريض، الزيارات، التقارير والفواتير'),
  async render(root, params) {
    const q = params.q || '';
    const list = await U.api('patients', q);
    const selId = params.id || (list[0] && list[0].id);
    root.innerHTML = `
      <div class="sched-toolbar">
        <div class="row" style="gap:6px;flex:1;max-width:460px">
          <input class="inp" id="pSearch" placeholder="${t('بحث بالاسم أو الموبايل أو الكود')}" value="${U.esc(q)}">
          <button class="btn sm" id="pSearchBtn">${t('بحث')}</button>
        </div>
        <div class="spacer"></div>
        <div class="date-pill">${list.length} ${t('المريض')}</div>
        <button class="btn sm" id="pCsv">${t('تصدير CSV')}</button>
        <button class="btn primary sm" id="pNew">+ ${t('مريض جديد')}</button>
      </div>
      <div class="split">
        <div class="card list-scroll" id="pList">
          ${list.map((p) => `
            <div class="plist-item ${p.id === selId ? 'sel' : ''}" data-id="${p.id}">
              <div class="avatar">${U.esc(U.initials(p.name_ar))}</div>
              <div style="min-width:0;flex:1">
                <div class="trunc" style="font-size:13px">${U.esc(window.I18N.lang === 'ar' ? p.name_ar : (p.name_en || p.name_ar))}</div>
                <div class="tiny muted mono">${U.esc(p.code)} · ${U.esc(p.phone || '')}</div>
              </div>
              <div class="tiny muted">${U.age(p.birth_date)}</div>
            </div>`).join('') || `<div class="empty">${t('لا توجد نتائج')}</div>`}
        </div>
        <div id="pDetail"><div class="empty">${t('اختر مريضًا من القائمة')}</div></div>
      </div>`;

    const goSel = (id) => App.go('patients', { q: root.querySelector('#pSearch').value, id });
    root.querySelectorAll('.plist-item').forEach((el) => el.addEventListener('click', () => goSel(Number(el.dataset.id))));
    root.querySelector('#pSearchBtn').addEventListener('click', () => goSel(selId));
    root.querySelector('#pSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') goSel(selId); });
    root.querySelector('#pNew').addEventListener('click', () => window.openPatientForm(null, (p) => App.go('patients', { q: '', id: p.id })));
    root.querySelector('#pCsv').addEventListener('click', () => {
      U.exportCsv('shuaa-patients.csv', list.map((p) => [p.code, p.name_ar, p.name_en || '', p.phone || '', p.gender === 'female' ? t('أنثى') : t('ذكر'), p.birth_date || '', U.age(p.birth_date), p.national_id || '', p.address || '']),
        [t('الكود'), t('الاسم'), 'Name', t('الموبايل'), t('النوع'), t('تاريخ الميلاد'), t('السن'), t('الرقم القومي'), t('العنوان')]);
    });
    if (selId) await renderDetail(root.querySelector('#pDetail'), selId);
  },
};

async function renderDetail(host, id) {
  const d = await U.api('patientGet', id);
  if (!d.patient) { host.innerHTML = `<div class="empty">${t('لا توجد نتائج')}</div>`; return; }
  const p = d.patient;
  const cur = App.S.boot.settings.currency;
  const totalPaid = d.invoices.reduce((a, i) => a + i.paid, 0);
  const totalDue = d.invoices.reduce((a, i) => a + (i.total - i.paid), 0);
  host.innerHTML = `
    <div class="card">
      <div class="card-h">
        <div class="row" style="gap:11px">
          <div class="avatar" style="width:40px;height:40px;font-size:15px">${U.esc(U.initials(p.name_ar))}</div>
          <div>
            <h3 style="font-size:16px">${U.esc(window.I18N.lang === 'ar' ? p.name_ar : (p.name_en || p.name_ar))}</h3>
            <div class="tiny muted mono">${U.esc(p.code)} · ${p.gender === 'female' ? t('أنثى') : t('ذكر')} · ${U.age(p.birth_date)}</div>
          </div>
        </div>
        <div class="row" style="gap:6px">
          <button class="btn sm" id="pdBook">+ ${t('حجز جديد')}</button>
          <button class="btn sm" id="pdEdit">${t('تعديل')}</button>
        </div>
      </div>
      <div class="card-b">
        <div class="grid" style="grid-template-columns:1fr 1fr;gap:12px">
          <div style="grid-column:span 2"><dl class="kv" style="grid-template-columns:110px 1fr 110px 1fr">
            <dt>${t('الموبايل')}</dt><dd class="mono">${U.esc(p.phone || '—')}</dd>
            <dt>${t('الرقم القومي')}</dt><dd class="mono">${U.esc(p.national_id || '—')}</dd>
            <dt>${t('العنوان')}</dt><dd>${U.esc(p.address || '—')}</dd>
            <dt>${t('ملاحظات')}</dt><dd>${U.esc(p.notes || '—')}</dd>
          </dl></div>
          <div class="card" style="padding:11px">
            <div class="tiny muted">${t('الزيارات')}</div>
            <div class="mono" style="font-size:22px">${d.appointments.length}</div>
            <div class="tiny muted" style="margin-top:4px">${t('إجمالي')} ${U.money(d.invoices.reduce((a, i) => a + i.total, 0), cur)}</div>
          </div>
          <div class="card" style="padding:11px">
            <div class="tiny muted">${t('المدفوع')} / ${t('المتبقي')}</div>
            <div class="mono" style="font-size:17px;color:var(--acc)">${U.money(totalPaid, cur)}</div>
            <div class="mono tiny" style="color:${totalDue > 0 ? 'var(--red)' : 'var(--muted)'}">${U.money(totalDue, cur)}</div>
          </div>
        </div>
        <div class="tabs" style="margin-top:14px">
          <button class="tab active" data-tab="visits">${t('الزيارات')} (${d.appointments.length})</button>
          <button class="tab" data-tab="reps">${t('التقارير السابقة')} (${d.reports.length})</button>
          <button class="tab" data-tab="invs">${t('الفواتير')} (${d.invoices.length})</button>
        </div>
        <div id="pdBody"></div>
      </div>
    </div>`;

  const body = host.querySelector('#pdBody');
  const draw = (tab) => {
    if (tab === 'visits') {
      body.innerHTML = d.appointments.length ? `<div class="tbl-wrap" style="max-height:none">
        <table class="tbl"><thead><tr><th>${t('التاريخ')}</th><th>${t('الفحص')}</th><th>${t('الجهاز')}</th><th>${t('الطبيب المحوّل')}</th><th>${t('السعر')}</th><th>${t('الحالة')}</th></tr></thead><tbody>
        ${d.appointments.map((a) => `<tr data-id="${a.id}">
          <td class="mono">${U.esc(U.fmtDay(a.start_at.slice(0, 10)))} ${U.fmtTime(a.start_at)}</td>
          <td>${U.esc(window.I18N.lang === 'ar' ? a.exam_ar : (a.exam_en || a.exam_ar))}</td>
          <td class="mono">${U.esc(a.machine_code)}</td>
          <td>${U.esc(a.doctor_ar || '—')}</td>
          <td class="mono">${U.money(a.exam_price, cur)}</td>
          <td>${U.statusChip(a.status)}</td></tr>`).join('')}
        </tbody></table></div>` : `<div class="empty">${t('لا توجد نتائج')}</div>`;
      body.querySelectorAll('tr[data-id]').forEach((tr) => tr.addEventListener('click', () => window.openAppointment(Number(tr.dataset.id))));
    } else if (tab === 'reps') {
      body.innerHTML = d.reports.length ? d.reports.map((r) => `
        <div class="card" style="padding:11px;margin-bottom:8px">
          <div class="row" style="gap:8px">
            <span class="mono tiny muted">${U.esc(r.appt_code)}</span>
            <span class="strong small">${U.esc(window.I18N.lang === 'ar' ? r.exam_ar : (r.exam_en || r.exam_ar))}</span>
            ${U.statusChip(r.status)}
            <span class="spacer"></span>
            <button class="btn sm" data-rep="${r.appointment_id}">${t('عرض')}</button>
          </div>
          <div class="small muted" style="margin-top:6px;line-height:1.6">${U.esc((r.impression || '').slice(0, 160))}</div>
        </div>`).join('') : `<div class="empty">${t('لا توجد نتائج')}</div>`;
      body.querySelectorAll('[data-rep]').forEach((b) => b.addEventListener('click', () => window.openReportEditor(Number(b.dataset.rep))));
    } else {
      body.innerHTML = d.invoices.length ? `<div class="tbl-wrap" style="max-height:none">
        <table class="tbl"><thead><tr><th>${t('رقم الفاتورة')}</th><th>${t('التاريخ')}</th><th>${t('الإجمالي')}</th><th>${t('المدفوع')}</th><th>${t('المتبقي')}</th><th>${t('الحالة')}</th></tr></thead><tbody>
        ${d.invoices.map((i) => `<tr data-inv="${i.id}">
          <td class="mono">${U.esc(i.number)}</td><td class="mono">${U.esc(U.fmtDateTime(i.issued_at))}</td>
          <td class="mono">${U.money(i.total, cur)}</td><td class="mono">${U.money(i.paid, cur)}</td>
          <td class="mono">${U.money(i.total - i.paid, cur)}</td><td>${U.statusChip(i.status)}</td></tr>`).join('')}
        </tbody></table></div>` : `<div class="empty">${t('لا توجد نتائج')}</div>`;
      body.querySelectorAll('tr[data-inv]').forEach((tr) => tr.addEventListener('click', () => window.openInvoice(Number(tr.dataset.inv))));
    }
  };
  draw('visits');
  host.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => {
    host.querySelectorAll('.tab').forEach((x) => x.classList.remove('active'));
    b.classList.add('active');
    draw(b.dataset.tab);
  }));
  host.querySelector('#pdBook').addEventListener('click', () => window.openBooking({ date: App.S.boot.today, patient_id: p.id }));
  host.querySelector('#pdEdit').addEventListener('click', () => window.openPatientForm(p, () => App.refresh()));
}

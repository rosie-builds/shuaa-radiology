Views.reports = {
  title: () => t('التقارير'),
  sub: () => t('تقارير أطباء الأشعة، القوالب والطباعة'),
  async render(root, params) {
    const filter = params.filter || 'awaiting';
    const list = await U.api('reports', { status: filter === 'all' ? null : filter });
    const tabs = [
      ['awaiting', t('التقارير المنتظرة')],
      ['draft', t('مسودة')],
      ['final', t('نهائي')],
      ['all', t('الكل')],
    ];
    root.innerHTML = `
      <div class="sched-toolbar">
        <div class="daynav" style="padding:2px">
          ${tabs.map(([id, lab]) => `<button data-f="${id}" class="${filter === id ? 'active' : ''}" style="${filter === id ? 'background:rgba(47,227,196,.14);color:var(--acc)' : ''}">${lab}</button>`).join('')}
        </div>
        <div class="spacer"></div>
        <div class="date-pill">${list.length} ${t('التقارير')}</div>
        <button class="btn sm" id="rCsv">${t('تصدير CSV')}</button>
      </div>
      <div class="tbl-wrap">
        <table class="tbl">
          <thead><tr>
            <th>${t('الكود')}</th><th>${t('المريض')}</th><th>${t('الفحص')}</th><th>${t('الجهاز')}</th>
            <th>${t('التاريخ')}</th><th>${t('طبيب الأشعة')}</th><th>${t('الحالة')}</th><th></th>
          </tr></thead>
          <tbody>
            ${list.map((r) => `<tr data-id="${r.appointment_id}">
              <td class="code">${U.esc(r.appt_code)}${r.priority !== 'routine' ? ' ' + U.statusChip(r.priority) : ''}</td>
              <td><div>${U.esc(window.I18N.lang === 'ar' ? r.patient_ar : (r.patient_en || r.patient_ar))}</div>
                  <div class="tiny muted mono">${U.esc(r.patient_code)} · ${U.age(r.birth_date)}</div></td>
              <td>${U.esc(window.I18N.lang === 'ar' ? r.exam_ar : (r.exam_en || r.exam_ar))}</td>
              <td>${U.modChip(r.modality)} <span class="mono small">${U.esc(r.machine_code)}</span></td>
              <td class="mono small">${U.esc(U.fmtDay(r.start_at.slice(0, 10)))} ${U.fmtTime(r.start_at)}</td>
              <td class="small">${U.esc(window.I18N.lang === 'ar' ? (r.rad_ar || '—') : (r.rad_en || r.rad_ar || '—'))}</td>
              <td>${r.report_status ? U.statusChip(r.report_status) : `<span class="chip completed"><i class="d"></i>${t('التقارير المنتظرة')}</span>`}</td>
              <td><button class="btn sm" data-open="${r.appointment_id}">${r.report_status === 'final' ? t('عرض') : t('كتابة التقرير')}</button></td>
            </tr>`).join('') || `<tr><td colspan="8"><div class="empty">${t('لا توجد نتائج')}</div></td></tr>`}
          </tbody>
        </table>
      </div>`;
    root.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => App.go('reports', { filter: b.dataset.f })));
    root.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      window.openReportEditor(Number(b.dataset.open));
    }));
    root.querySelectorAll('tr[data-id]').forEach((tr) => tr.addEventListener('click', () => window.openReportEditor(Number(tr.dataset.id))));
    root.querySelector('#rCsv').addEventListener('click', () => {
      U.exportCsv('shuaa-reports.csv', list.map((r) => [
        r.appt_code, r.patient_code, window.I18N.lang === 'ar' ? r.patient_ar : (r.patient_en || r.patient_ar),
        U.age(r.birth_date), window.I18N.lang === 'ar' ? r.exam_ar : (r.exam_en || r.exam_ar), r.machine_code,
        U.fmtDay(r.start_at.slice(0, 10), true), r.rad_ar || '',
        r.report_status ? t(U.STATUS[r.report_status]) : t('التقارير المنتظرة'),
        (r.impression || '').replace(/\n/g, ' '),
      ]), [t('الكود'), 'Patient code', t('المريض'), t('السن'), t('الفحص'), t('الجهاز'), t('التاريخ'), t('طبيب الأشعة'), t('الحالة'), t('الانطباع')]);
    });
  },
};

window.openReportEditor = async function (appointmentId) {
  const d = await U.api('reportGet', appointmentId);
  if (!d.appt) return;
  const a = d.appt;
  const r = d.report || {};
  const isFinal = r.status === 'final';
  const lang = window.I18N.lang;
  const tpls = App.S.boot.templates.filter((x) => x.modality === a.modality);
  const radOpts = `<option value="">—</option>` + App.S.boot.radiologists.map((x) =>
    `<option value="${x.id}" ${r.radiologist_id === x.id ? 'selected' : ''}>${U.esc(lang === 'ar' ? x.name_ar : (x.name_en || x.name_ar))}</option>`).join('');

  const body = `
    <div class="rep-wrap">
      <div>
        <div class="rep-toolbar">
          <span class="tiny muted" style="align-self:center">${t('إدراج قالب')}:</span>
          ${tpls.map((tp) => `<button class="tpl-btn" data-tpl="${U.esc(tp.code)}">${U.esc(lang === 'ar' ? tp.name_ar : tp.name_en)}</button>`).join('')}
          ${tpls.length ? '' : `<span class="tiny muted">—</span>`}
        </div>
        <div class="rep-field"><div class="rh"><span>${t('الملاحظات الإكلينيكية')}</span></div>
          <textarea class="inp" id="rClinical" style="min-height:56px">${U.esc(r.clinical_notes || '')}</textarea></div>
        <div class="rep-field"><div class="rh"><span>${t('التقنية')}</span></div>
          <textarea class="inp" id="rTech">${U.esc(r.technique || '')}</textarea></div>
        <div class="rep-field"><div class="rh"><span>${t('الوصف')}</span></div>
          <textarea class="inp" id="rFindings" style="min-height:150px">${U.esc(r.findings || '')}</textarea></div>
        <div class="rep-field"><div class="rh"><span>${t('الانطباع')}</span></div>
          <textarea class="inp" id="rImpression" style="min-height:90px">${U.esc(r.impression || '')}</textarea></div>
        <div class="rep-field"><div class="rh"><span>${t('التوصية')}</span></div>
          <textarea class="inp" id="rRec" style="min-height:56px">${U.esc(r.recommendation || '')}</textarea></div>
      </div>
      <div>
        <div class="card" style="padding:13px">
          <div class="row" style="gap:7px;margin-bottom:9px">${U.modChip(a.modality)}<span class="mono small">${U.esc(a.code)}</span>
            <span class="spacer"></span>${isFinal ? `<span class="badge-final">● ${t('معتمد')}</span>` : U.statusChip('draft')}</div>
          <div class="strong">${U.esc(lang === 'ar' ? a.patient_ar : (a.patient_en || a.patient_ar))}</div>
          <div class="tiny muted mono">${U.esc(a.patient_code)} · ${U.age(a.patient_birth)} · ${a.patient_gender === 'female' ? t('أنثى') : t('ذكر')}</div>
          <div class="small" style="margin-top:7px">${U.esc(lang === 'ar' ? a.exam_ar : (a.exam_en || a.exam_ar))}</div>
          <div class="tiny muted">${U.esc(a.machine_code)} · ${U.esc(U.fmtDay(a.start_at.slice(0, 10)))} ${U.fmtTime(a.start_at)}</div>
          <div class="tiny muted" style="margin-top:6px">${t('الطبيب المحوّل')}: ${U.esc(a.doctor_ar || '—')}</div>
          <div class="field" style="margin-top:12px"><label>${t('طبيب الأشعة')}</label>
            <select class="inp" id="rRad">${radOpts}</select></div>
          ${r.finalized_at ? `<div class="tiny muted" style="margin-top:8px">${t('معتمد')}: ${U.esc(U.fmtDateTime(r.finalized_at))}</div>` : ''}
        </div>
        <div class="grid" style="gap:7px;margin-top:10px">
          <button class="btn full" id="rSave">${t('حفظ')}</button>
          <button class="btn primary full" id="rFinal">${t('اعتماد التقرير')}</button>
          <button class="btn full" id="rPrint">${t('معاينة وطباعة')}</button>
          <button class="btn ghost full" id="rPdf">${t('تصدير PDF')}</button>
        </div>
        <div class="tiny muted" style="margin-top:10px;line-height:1.6">${t('تحضير الفحص')}: ${U.esc((() => { const ex = App.S.boot.exams.find((x) => x.id === a.exam_id); if (!ex) return '—'; return lang === 'ar' ? (ex.prep_ar || '—') : (ex.prep_en || ex.prep_ar || '—'); })())}</div>
      </div>
    </div>
    <div id="rErr" style="display:none;margin-top:10px;color:var(--red);font-size:12.5px"></div>`;

  const m = U.modal({
    title: t('كتابة التقرير') + ' · ' + a.code,
    wide: true,
    body,
    footer: `<button class="btn ghost" data-close>${t('إغلاق')}</button>`,
    onMount(root) {
      const val = (id) => root.querySelector(id).value;
      const payload = () => ({
        appointment_id: a.id,
        radiologist_id: Number(val('#rRad')) || null,
        template_code: root.dataset.tpl || r.template_code || null,
        clinical_notes: val('#rClinical'),
        technique: val('#rTech'),
        findings: val('#rFindings'),
        impression: val('#rImpression'),
        recommendation: val('#rRec'),
      });
      root.querySelectorAll('[data-tpl]').forEach((b) => b.addEventListener('click', () => {
        const tp = App.S.boot.templates.find((x) => x.code === b.dataset.tpl);
        if (!tp) return;
        root.dataset.tpl = tp.code;
        const k = (base) => (lang === 'ar' ? tp[base + '_ar'] : (tp[base + '_en'] || tp[base + '_ar'])) || '';
        root.querySelector('#rTech').value = k('technique');
        root.querySelector('#rFindings').value = k('findings');
        root.querySelector('#rImpression').value = k('impression');
        root.querySelectorAll('[data-tpl]').forEach((x) => { x.style.borderColor = ''; x.style.color = ''; });
        b.style.borderColor = 'var(--acc-2)'; b.style.color = 'var(--acc)';
        U.toast(t('إدراج قالب') + ': ' + (lang === 'ar' ? tp.name_ar : tp.name_en));
      }));
      const save = async (final) => {
        try {
          if (final) {
            const existing = await U.api('reportGet', a.id);
            if (!existing.report) await U.api('reportSave', payload());
            else await U.api('reportSave', payload());
            await U.api('reportFinalize', a.id, Number(val('#rRad')) || null);
            U.toast(t('تم الاعتماد'));
          } else {
            await U.api('reportSave', payload());
            U.toast(t('تم الحفظ'));
          }
          m.close();
          App.refresh();
        } catch (e) {
          const el = root.querySelector('#rErr');
          el.textContent = U.errText(e); el.style.display = 'block';
        }
      };
      root.querySelector('#rSave').addEventListener('click', () => save(false));
      root.querySelector('#rFinal').addEventListener('click', () => save(true));
      const buildHtml = async () => {
        await U.api('reportSave', payload());
        const fresh = await U.api('reportPrintData', a.id);
        return U.reportHtml(fresh.appt, fresh.report, fresh.settings);
      };
      root.querySelector('#rPrint').addEventListener('click', async () => {
        const html = await buildHtml();
        await U.api('printHtml', { html });
      });
      root.querySelector('#rPdf').addEventListener('click', async () => {
        const html = await buildHtml();
        await U.exportPdf(`shuaa-report-${a.code}.pdf`, html);
      });
    },
  });
};

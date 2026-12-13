Views.delivery = {
  title: () => t('التسليم'),
  sub: () => t('تسليم الأفلام والتقارير للمريض — سجل بمن استلم وماذا'),
  async render(root, params) {
    const day = params.day || '';
    const list = await U.api('deliveries', day);
    const pending = list.filter((x) => !x.delivery_id);
    const done = list.filter((x) => x.delivery_id);
    root.innerHTML = `
      <div class="sched-toolbar">
        <div class="row" style="gap:8px">
          <span class="chip completed"><i class="d"></i>${pending.length} ${t('بانتظار التسليم')}</span>
          <span class="chip delivered"><i class="d"></i>${done.length} ${t('تم التسليم')}</span>
        </div>
        <div class="spacer"></div>
        <button class="btn sm ${!day ? 'primary' : ''}" data-day="">${t('الكل')}</button>
        <button class="btn sm ${day ? 'primary' : ''}" data-day="${App.S.boot.today}">${t('اليوم')}</button>
        <button class="btn sm" id="dlCsv">${t('تصدير CSV')}</button>
      </div>
      <div class="card">
        <div class="card-h"><h3>${t('بانتظار التسليم')}</h3><span class="hint">${t('التقارير المعتمدة الجاهزة')}</span></div>
        <div class="card-b" style="padding:0">
          ${pending.length ? `<table class="tbl"><thead><tr>
            <th>${t('الكود')}</th><th>${t('المريض')}</th><th>${t('الفحص')}</th><th>${t('الجهاز')}</th>
            <th>${t('وقت الفحص')}</th><th>${t('التقرير')}</th><th></th></tr></thead><tbody>
            ${pending.map((x) => `<tr data-id="${x.appointment_id}">
              <td class="code">${U.esc(x.appt_code)}</td>
              <td><div>${U.esc(window.I18N.lang === 'ar' ? x.patient_ar : (x.patient_en || x.patient_ar))}</div>
                  <div class="tiny muted mono">${U.esc(x.patient_code)} · ${U.esc(x.phone || '')}</div></td>
              <td>${U.esc(window.I18N.lang === 'ar' ? x.exam_ar : (x.exam_en || x.exam_ar))}</td>
              <td class="mono small">${U.esc(x.machine_code)}</td>
              <td class="mono small">${U.esc(U.fmtDay(x.start_at.slice(0, 10)))} ${U.fmtTime(x.start_at)}</td>
              <td>${x.report_id ? U.statusChip('final') : U.statusChip('draft')}</td>
              <td><button class="btn sm primary" data-del="${x.appointment_id}">${t('تسليم')}</button></td>
            </tr>`).join('')}
          </tbody></table>` : `<div class="empty">${t('لا توجد نتائج')}</div>`}
        </div>
      </div>
      <div class="card" style="margin-top:12px">
        <div class="card-h"><h3>${t('سجل التسليم')}</h3><span class="hint">${done.length}</span></div>
        <div class="card-b" style="padding:0">
          ${done.length ? `<table class="tbl"><thead><tr>
            <th>${t('الكود')}</th><th>${t('المريض')}</th><th>${t('الفحص')}</th><th>${t('اسم المستلم')}</th>
            <th>${t('صفة المستلم')}</th><th>${t('عدد الأفلام')}</th><th>${t('الوسيط')}</th><th>${t('نسخة التقرير')}</th><th>${t('وقت التسليم')}</th></tr></thead><tbody>
            ${done.map((x) => `<tr data-id="${x.appointment_id}">
              <td class="code">${U.esc(x.appt_code)}</td>
              <td>${U.esc(window.I18N.lang === 'ar' ? x.patient_ar : (x.patient_en || x.patient_ar))}</td>
              <td class="small">${U.esc(window.I18N.lang === 'ar' ? x.exam_ar : (x.exam_en || x.exam_ar))}</td>
              <td>${U.esc(x.recipient_name)}</td>
              <td class="small muted">${U.esc(x.relation || '—')}</td>
              <td class="mono">${x.films}</td>
              <td class="small">${t(x.media === 'cd' ? 'سي دي' : x.media === 'film' ? 'فيلم' : 'ورق')}</td>
              <td>${x.report_copy ? '✓' : '—'}</td>
              <td class="mono small">${U.esc(U.fmtDateTime(x.delivered_at))}</td>
            </tr>`).join('')}
          </tbody></table>` : `<div class="empty">${t('لا توجد نتائج')}</div>`}
        </div>
      </div>`;
    root.querySelectorAll('[data-day]').forEach((b) => b.addEventListener('click', () => App.go('delivery', { day: b.dataset.day })));
    root.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      openDeliveryForm(list.find((x) => x.appointment_id === Number(b.dataset.del)));
    }));
    root.querySelectorAll('tr[data-id]').forEach((tr) => tr.addEventListener('click', () => window.openAppointment(Number(tr.dataset.id))));
    root.querySelector('#dlCsv').addEventListener('click', () => {
      U.exportCsv('shuaa-deliveries.csv', list.map((x) => [
        x.appt_code, x.patient_code, window.I18N.lang === 'ar' ? x.patient_ar : (x.patient_en || x.patient_ar),
        window.I18N.lang === 'ar' ? x.exam_ar : (x.exam_en || x.exam_ar),
        x.delivery_id ? x.recipient_name : '', x.delivery_id ? (x.relation || '') : '',
        x.delivery_id ? x.films : '', x.delivery_id ? x.media : '',
        x.delivery_id ? (x.report_copy ? '1' : '0') : '', x.delivery_id ? x.delivered_at : '',
        x.delivery_id ? t('تم التسليم') : t('بانتظار التسليم'),
      ]), [t('الكود'), 'Patient code', t('المريض'), t('الفحص'), t('اسم المستلم'), t('صفة المستلم'), t('عدد الأفلام'), t('الوسيط'), t('نسخة التقرير'), t('وقت التسليم'), t('الحالة')]);
    });
  },
};

function openDeliveryForm(x) {
  if (!x) return;
  const m = U.modal({
    title: t('تسليم الأفلام والتقرير') + ' · ' + x.appt_code,
    body: `<div class="small" style="margin-bottom:12px">
        <b>${U.esc(window.I18N.lang === 'ar' ? x.patient_ar : (x.patient_en || x.patient_ar))}</b>
        <span class="mono muted"> · ${U.esc(x.patient_code)}</span><br>
        <span class="muted">${U.esc(window.I18N.lang === 'ar' ? x.exam_ar : (x.exam_en || x.exam_ar))} · ${U.esc(x.machine_code)}</span>
      </div>
      <div class="deliv-form">
        <div class="field"><label>${t('اسم المستلم')}</label><input class="inp" id="dlName" value="${U.esc(x.patient_ar)}"></div>
        <div class="field"><label>${t('صفة المستلم')}</label><select class="inp" id="dlRel">
          <option>${t('المريض نفسه')}</option><option>${t('مرافق')}</option><option>${t('ولي أمر')}</option></select></div>
        <div class="field"><label>${t('عدد الأفلام')}</label><input class="inp mono" id="dlFilms" type="number" min="0" value="2"></div>
        <div class="field"><label>${t('الوسيط')}</label><select class="inp" id="dlMedia">
          <option value="film">${t('فيلم')}</option><option value="cd">${t('سي دي')}</option><option value="print">${t('ورق')}</option></select></div>
        <div class="field" style="grid-column:span 2"><label>${t('ملاحظات')}</label><input class="inp" id="dlNote"></div>
        <div class="check-row" style="grid-column:span 3"><input type="checkbox" id="dlRep" checked><label for="dlRep">${t('نسخة التقرير')} ${x.report_id ? '' : '(' + t('مسودة') + ')'}</label></div>
      </div>
      <div id="dlErr" style="display:none;margin-top:10px;color:var(--red);font-size:12.5px"></div>`,
    footer: `<button class="btn ghost" data-close>${t('إلغاء')}</button><button class="btn primary" id="dlSave">${t('تسليم')}</button>`,
    onMount(root) {
      root.querySelector('#dlSave').addEventListener('click', async () => {
        try {
          await U.api('deliveryCreate', {
            appointment_id: x.appointment_id,
            recipient_name: root.querySelector('#dlName').value.trim() || x.patient_ar,
            relation: root.querySelector('#dlRel').value,
            films: Number(root.querySelector('#dlFilms').value) || 0,
            media: root.querySelector('#dlMedia').value,
            report_copy: root.querySelector('#dlRep').checked,
            note: root.querySelector('#dlNote').value.trim(),
          });
          m.close(); U.toast(t('تم التسليم')); App.refresh();
        } catch (e) {
          const el = root.querySelector('#dlErr');
          el.textContent = U.errText(e); el.style.display = 'block';
        }
      });
    },
  });
}

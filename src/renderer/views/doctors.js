Views.doctors = {
  title: () => t('الأطباء المحوّلون'),
  sub: () => t('نسب الأطباء وحساب المستحق من الفحوصات المنفذة'),
  async render(root) {
    const list = await U.api('doctors');
    const cur = App.S.boot.settings.currency;
    const month = App.S.boot.today.slice(0, 7);
    const totGross = list.reduce((a, d) => a + d.gross, 0);
    const totComm = list.reduce((a, d) => a + d.commission_total, 0);
    const totMonth = list.reduce((a, d) => a + d.commission_month, 0);
    root.innerHTML = `
      <div class="kpis" style="grid-template-columns:repeat(4,minmax(0,1fr))">
        <div class="kpi"><div class="lab">${t('عدد')} ${t('الأطباء المحوّلون')}</div><div class="val">${list.length}</div><div class="sub">${list.filter((d) => d.active).length} ${t('نشط')}</div></div>
        <div class="kpi k2"><div class="lab">${t('إجمالي الإيراد')}</div><div class="val" style="font-size:22px">${U.money(totGross, cur)}</div><div class="sub">${t('كل الفحوصات المنفذة')}</div></div>
        <div class="kpi k3"><div class="lab">${t('المستحق للطبيب')} — ${t('هذا الشهر')}</div><div class="val" style="font-size:22px">${U.money(totMonth, cur)}</div><div class="sub">${month}</div></div>
        <div class="kpi k4"><div class="lab">${t('المستحق للطبيب')} — ${t('الإجمالي')}</div><div class="val" style="font-size:22px">${U.money(totComm, cur)}</div><div class="sub">${t('منذ البداية')}</div></div>
      </div>
      <div class="sched-toolbar" style="margin-top:12px">
        <div class="spacer"></div>
        <button class="btn sm" id="dCsv">${t('تصدير CSV')}</button>
        <button class="btn primary sm" id="dNew">+ ${t('إضافة طبيب')}</button>
      </div>
      <div class="tbl-wrap">
        <table class="tbl">
          <thead><tr>
            <th>${t('الكود')}</th><th>${t('الاسم')}</th><th>${t('التخصص')}</th><th>${t('العيادة')}</th>
            <th>${t('الهاتف')}</th><th>${t('نسبة')}</th><th>${t('عدد الفحوصات')}</th><th>${t('إجمالي الإيراد')}</th>
            <th>${t('المستحق للطبيب')}</th><th>${t('هذا الشهر')}</th><th></th>
          </tr></thead>
          <tbody>
            ${list.map((d) => `<tr data-id="${d.id}">
              <td class="code">${U.esc(d.code)}</td>
              <td><div>${U.esc(window.I18N.lang === 'ar' ? d.name_ar : (d.name_en || d.name_ar))}</div>
                  ${d.active ? '' : `<div class="tiny muted">${t('غير نشط')}</div>`}</td>
              <td class="small">${U.esc(d.specialty || '—')}</td>
              <td class="small">${U.esc(d.clinic || '—')}</td>
              <td class="mono small">${U.esc(d.phone || '—')}</td>
              <td class="mono" style="color:var(--acc)">${d.commission_pct}%</td>
              <td class="mono">${d.exams}</td>
              <td class="mono">${U.money(d.gross, cur)}</td>
              <td class="mono strong">${U.money(d.commission_total, cur)}</td>
              <td class="mono small">${U.money(d.commission_month, cur)}</td>
              <td><button class="btn sm" data-edit="${d.id}">${t('تعديل')}</button></td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div class="tiny muted" style="margin-top:9px">${t('المستحق')} = ${t('إجمالي الإيراد')} × ${t('نسبة')} — ${t('الفحوصات المنفذة')} (${t('تم الفحص')} / ${t('تم التقرير')} / ${t('تم التسليم')})</div>`;

    root.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      openDoctorForm(list.find((d) => d.id === Number(b.dataset.edit)));
    }));
    root.querySelector('#dNew').addEventListener('click', () => openDoctorForm(null));
    root.querySelector('#dCsv').addEventListener('click', () => {
      U.exportCsv('shuaa-doctors.csv', list.map((d) => [d.code, d.name_ar, d.name_en || '', d.specialty || '', d.clinic || '', d.phone || '', d.commission_pct, d.exams, d.gross, d.commission_total, d.commission_month]),
        [t('الكود'), t('الاسم'), 'Name', t('التخصص'), t('العيادة'), t('الهاتف'), '%', t('عدد الفحوصات'), t('إجمالي الإيراد'), t('المستحق للطبيب'), t('هذا الشهر')]);
    });
  },
};

function openDoctorForm(doc) {
  const d = doc || { commission_pct: 10, active: 1 };
  const m = U.modal({
    title: d.id ? t('تعديل') + ' · ' + d.name_ar : t('طبيب جديد'),
    body: `<div class="form-grid">
      <div class="field"><label>${t('الاسم')} (عربي)</label><input class="inp" id="dNameAr" value="${U.esc(d.name_ar || '')}"></div>
      <div class="field"><label>${t('الاسم')} (English)</label><input class="inp" id="dNameEn" value="${U.esc(d.name_en || '')}"></div>
      <div class="field"><label>${t('التخصص')}</label><input class="inp" id="dSpec" value="${U.esc(d.specialty || '')}"></div>
      <div class="field"><label>${t('العيادة')}</label><input class="inp" id="dClinic" value="${U.esc(d.clinic || '')}"></div>
      <div class="field"><label>${t('الهاتف')}</label><input class="inp mono" id="dPhone" value="${U.esc(d.phone || '')}"></div>
      <div class="field"><label>${t('نسبة')} %</label><input class="inp mono" id="dComm" type="number" min="0" max="100" step="0.5" value="${d.commission_pct}"></div>
      <div class="span2 check-row"><input type="checkbox" id="dActive" ${d.active ? 'checked' : ''}><label for="dActive">${t('نشط')}</label></div>
    </div>`,
    footer: `<button class="btn ghost" data-close>${t('إلغاء')}</button><button class="btn primary" id="dSave">${t('حفظ')}</button>`,
    onMount(root) {
      root.querySelector('#dSave').addEventListener('click', async () => {
        try {
          await U.api('doctorSave', {
            id: d.id || null,
            name_ar: root.querySelector('#dNameAr').value.trim(),
            name_en: root.querySelector('#dNameEn').value.trim(),
            specialty: root.querySelector('#dSpec').value.trim(),
            clinic: root.querySelector('#dClinic').value.trim(),
            phone: root.querySelector('#dPhone').value.trim(),
            commission_pct: Number(root.querySelector('#dComm').value) || 0,
            active: root.querySelector('#dActive').checked,
          });
          m.close(); U.toast(t('تم الحفظ')); App.refresh();
        } catch (e) { U.toast(U.errText(e), true); }
      });
    },
  });
}

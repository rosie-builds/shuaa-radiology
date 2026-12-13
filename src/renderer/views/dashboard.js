Views.dashboard = {
  title: () => t('لوحة التشغيل'),
  sub: () => t('مركز الأشعة') + ' · ' + U.fmtDay(App.S.boot.today, true),
  async render(root) {
    const d = await U.api('dashboard');
    const cur = App.S.boot.settings.currency;
    const c = d.counts;
    const total = Object.values(c).reduce((a, b) => a + b, 0);
    const kpi = (lab, val, sub, cls) => `<div class="kpi ${cls || ''}"><div class="lab">${lab}</div><div class="val">${val}</div><div class="sub">${sub || ''}</div></div>`;
    root.innerHTML = `
      <div class="kpis">
        ${kpi(t('فحوصات اليوم'), total, `${c.delivered || 0} ${t('تم التسليم')} · ${c.cancelled || 0} ${t('ملغي')}`, '')}
        ${kpi(t('في الانتظار'), (c.arrived || 0), `${c.booked || 0} ${t('محجوز')} ${t('بعد')}`, 'k2')}
        ${kpi(t('جاري الآن'), (c.in_progress || 0), t('تحت الفحص'), 'k3')}
        ${kpi(t('التقارير المنتظرة'), d.awaiting.n, t('تم الفحص') + ' ' + t('بدون تقرير'), 'k4')}
        ${kpi(t('إيراد اليوم'), U.money(d.money.paid, cur), `${t('إجمالي')} ${U.money(d.billed.total, cur)}`, 'k5')}
        ${kpi(t('مستحقات'), U.money(d.outstanding.v, cur), t('فواتير غير مدفوعة'), 'k6')}
      </div>
      <div class="dash-grid">
        <div class="card">
          <div class="card-h"><h3>${t('إشغال الأجهزة')}</h3><span class="hint">${d.load.length} ${t('الأجهزة')} · ${t('اليوم')}</span></div>
          <div class="card-b" style="padding-top:6px">
            ${d.load.map((m) => `
              <div class="load-row">
                <div class="row" style="gap:6px">${U.modChip(m.modality)}<span class="mono small">${U.esc(m.code)}</span></div>
                <div class="bar"><i class="${m.util > 88 ? 'max' : m.util > 68 ? 'hi' : ''}" style="width:${Math.min(100, m.util)}%"></i></div>
                <div class="mono tiny muted right">${m.util}% · ${m.count}</div>
              </div>`).join('')}
          </div>
        </div>
        <div class="card">
          <div class="card-h"><h3>${t('آخر الحركة')}</h3><span class="hint">${t('اليوم')}</span></div>
          <div class="card-b" style="padding-top:4px">
            ${d.feed.length ? d.feed.map((f) => `
              <div class="feed-item">
                <div class="feed-time">${U.fmtTime(f.ts)}</div>
                <div style="flex:1;min-width:0">
                  <div class="trunc">${U.esc(window.I18N.lang === 'ar' ? f.name_ar : (f.name_en || f.name_ar))}</div>
                  <div class="tiny muted trunc">${U.esc(window.I18N.lang === 'ar' ? f.detail_ar : (f.detail_en || f.detail_ar))} · ${U.esc(f.machine_code)}</div>
                </div>
                <div>${U.statusChip(f.status)}</div>
              </div>`).join('') : `<div class="empty">${t('لا توجد نتائج')}</div>`}
          </div>
        </div>
      </div>
      <div class="card" style="margin-top:12px">
        <div class="card-h"><h3>${t('طابور الفحص')} — ${t('جاري الآن')} / ${t('في الانتظار')}</h3>
          <button class="btn sm" id="goQueue">${t('عرض')} →</button></div>
        <div class="card-b">
          <div class="pill-row" id="nowStrip"></div>
        </div>
      </div>`;
    const wl = await U.api('worklist', d.date);
    const active = wl.filter((a) => ['arrived', 'in_progress'].includes(a.status));
    root.querySelector('#nowStrip').innerHTML = active.length ? active.map((a) => `
      <div class="wl-card" style="min-width:220px;flex:1" data-id="${a.id}">
        <div class="l1">${U.statusChip(a.status)}<span class="nm">${U.esc(window.I18N.lang === 'ar' ? a.patient_ar : (a.patient_en || a.patient_ar))}</span></div>
        <div class="l2">${U.esc(a.machine_code)} · ${U.esc(window.I18N.lang === 'ar' ? a.exam_ar : (a.exam_en || a.exam_ar))}</div>
        <div class="l2 mono">${U.fmtTime(a.start_at)} – ${U.fmtTime(a.end_at)}</div>
      </div>`).join('') : `<div class="muted small">${t('لا يوجد')}</div>`;
    root.querySelectorAll('#nowStrip .wl-card').forEach((el) => el.addEventListener('click', () => window.openAppointment(Number(el.dataset.id))));
    root.querySelector('#goQueue').addEventListener('click', () => App.go('worklist'));
  },
};

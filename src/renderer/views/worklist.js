Views.worklist = {
  title: () => t('طابور الفحص'),
  sub: () => t('مركز الأشعة') + ' · ' + U.fmtDay(App.S.boot.today, true),
  async render(root) {
    const day = App.S.boot.today;
    const list = await U.api('worklist', day);
    const cols = [
      { id: 'arrived', label: t('في الانتظار'), cls: 'k2' },
      { id: 'in_progress', label: t('تحت الفحص'), cls: 'k3' },
      { id: 'completed', label: t('تم الفحص') + ' / ' + t('التقارير المنتظرة'), cls: 'k4' },
      { id: 'booked', label: t('محجوز'), cls: '' },
    ];
    const waitMinutes = (a) => {
      const now = new Date();
      const [h, m] = a.start_at.slice(11, 16).split(':').map(Number);
      const sched = h * 60 + m;
      return Math.max(0, (now.getHours() * 60 + now.getMinutes()) - sched);
    };
    const waits = list.filter((a) => a.status === 'arrived').map(waitMinutes);
    const avg = waits.length ? Math.round(waits.reduce((a, b) => a + b, 0) / waits.length) : 0;
    const max = waits.length ? Math.max(...waits) : 0;

    root.innerHTML = `
      <div class="sched-toolbar">
        <div class="row" style="gap:8px">
          <span class="chip in_progress"><i class="d"></i>${list.filter((a) => a.status === 'in_progress').length} ${t('تحت الفحص')}</span>
          <span class="chip arrived"><i class="d"></i>${list.filter((a) => a.status === 'arrived').length} ${t('في الانتظار')}</span>
          <span class="chip completed"><i class="d"></i>${list.filter((a) => a.status === 'completed').length} ${t('التقارير المنتظرة')}</span>
        </div>
        <div class="spacer"></div>
        <div class="date-pill">${t('متوسط الانتظار')}: ${avg} ${t('دقيقة')}</div>
        <div class="date-pill">${t('أطول انتظار')}: ${max} ${t('دقيقة')}</div>
        <button class="btn sm" id="wlCsv">${t('تصدير CSV')}</button>
        <button class="btn sm" id="wlRefresh">↻</button>
      </div>
      <div class="wl-cols">
        ${cols.map((c) => {
          const items = list.filter((a) => a.status === c.id);
          return `<div class="wl-col">
            <div class="wl-col-h">${U.statusChip(c.id)}<span>${c.label}</span><span class="n">${items.length}</span></div>
            <div class="wl-list" data-col="${c.id}">
              ${items.map((a) => {
                const w = c.id === 'arrived' ? waitMinutes(a) : null;
                return `<div class="wl-card ${a.priority === 'stat' ? 'stat' : ''}" data-id="${a.id}">
                  <div class="l1">${a.priority !== 'routine' ? `<span class="chip ${a.priority}">${t(U.STATUS[a.priority])}</span>` : ''}
                    <span class="nm">${U.esc(window.I18N.lang === 'ar' ? a.patient_ar : (a.patient_en || a.patient_ar))}</span></div>
                  <div class="l2">${U.modChip(a.modality)} <span class="mono">${U.esc(a.machine_code)}</span> · ${U.esc(a.room || '')}</div>
                  <div class="l2">${U.esc(window.I18N.lang === 'ar' ? a.exam_ar : (a.exam_en || a.exam_ar))}</div>
                  <div class="l2 mono">${U.fmtTime(a.start_at)}–${U.fmtTime(a.end_at)}${w != null ? ` · <span style="color:${w > 20 ? 'var(--red)' : 'var(--amber)'}">${w}${t('دقيقة')}</span>` : ''}</div>
                  <div class="l3">
                    ${c.id === 'arrived' ? `<button class="btn sm primary" data-act="in_progress" data-id="${a.id}">${t('ابدأ الفحص')}</button>` : ''}
                    ${c.id === 'in_progress' ? `<button class="btn sm primary" data-act="completed" data-id="${a.id}">${t('أنه الفحص')}</button>` : ''}
                    ${c.id === 'completed' ? `<button class="btn sm" data-rep="${a.id}">${t('كتابة التقرير')}</button>` : ''}
                    ${c.id === 'booked' ? `<button class="btn sm" data-act="arrived" data-id="${a.id}">${t('تسجيل الوصول')}</button>` : ''}
                  </div>
                </div>`;
              }).join('') || `<div class="empty tiny">${t('لا يوجد')}</div>`}
            </div>
          </div>`;
        }).join('')}
      </div>`;

    root.querySelectorAll('.wl-card').forEach((el) => el.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      window.openAppointment(Number(el.dataset.id));
    }));
    root.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', async (e) => {
      e.stopPropagation();
      try { await U.api('appointmentStatus', Number(b.dataset.id), b.dataset.act); U.toast(t('تم الحفظ')); App.refresh(); } catch (err) { U.toast(U.errText(err), true); }
    }));
    root.querySelectorAll('[data-rep]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      window.openReportEditor(Number(b.dataset.rep));
    }));
    root.querySelector('#wlRefresh').addEventListener('click', () => App.refresh());
    root.querySelector('#wlCsv').addEventListener('click', () => {
      const rows = list.map((a) => [
        a.code, U.fmtTime(a.start_at), U.fmtTime(a.end_at), a.machine_code,
        window.I18N.lang === 'ar' ? a.patient_ar : (a.patient_en || a.patient_ar),
        a.patient_code, window.I18N.lang === 'ar' ? a.exam_ar : (a.exam_en || a.exam_ar),
        a.doctor_ar || '', t(U.STATUS[a.status]), t(U.STATUS[a.priority]),
      ]);
      U.exportCsv(`shuaa-queue-${day}.csv`, rows,
        [t('الكود'), t('من'), t('إلى'), t('الجهاز'), t('المريض'), 'Patient code', t('الفحص'), t('الطبيب المحوّل'), t('الحالة'), t('الأولوية')]);
    });
  },
};

Views.schedule = {
  title: () => t('الحجز والمواعيد'),
  sub: () => t('شبكة زمنية لكل جهاز — التعارض مرفوض من قاعدة البيانات'),
  async render(root, params) {
    const day = params.date || App.S.boot.today;
    const machines = App.S.boot.machines.filter((m) => m.active);
    const appts = await U.api('schedule', day);
    const cur = App.S.boot.settings.currency;

    const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
    const startMin = Math.min(...machines.map((m) => toMin(m.open_at)));
    const endMin = Math.max(...machines.map((m) => toMin(m.close_at)));
    const ROW = 34;
    const rows = Math.ceil((endMin - startMin) / 30);
    const bodyH = rows * ROW;
    const top = (mins) => ((mins - startMin) / 30) * ROW;
    const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
    const isToday = day === App.S.boot.today;

    const week = Array.from({ length: 7 }, (_, i) => U.addDays(day, i - 3));
    const weekCounts = {};
    await Promise.all(week.map(async (d) => {
      const a = await U.api('schedule', d);
      weekCounts[d] = a.length;
    }));

    const timeCol = Array.from({ length: rows }, (_, i) => {
      const mins = startMin + i * 30;
      const lab = `${U.pad(Math.floor(mins / 60))}:${U.pad(mins % 60)}`;
      return `<div class="slot ${i % 2 ? 'half' : ''}">${i % 2 ? '' : lab}</div>`;
    }).join('');

    const cols = machines.map((m) => {
      const mine = appts.filter((a) => a.machine_id === m.id && a.status !== 'cancelled');
      const cancelled = appts.filter((a) => a.machine_id === m.id && a.status === 'cancelled');
      const hits = Array.from({ length: rows }, (_, i) => {
        const mins = startMin + i * 30;
        const lab = `${U.pad(Math.floor(mins / 60))}:${U.pad(mins % 60)}`;
        return `<div class="slot-hit" style="top:${i * ROW}px" data-machine="${m.id}" data-time="${lab}"></div>`;
      }).join('');
      const lines = Array.from({ length: rows }, (_, i) =>
        `<div class="${i % 2 ? 'halfline' : 'hourline'}" style="top:${i * ROW}px"></div>`).join('');
      const blocks = [...mine, ...cancelled].map((a) => {
        const s = toMin(a.start_at.slice(11, 16));
        const e = toMin(a.end_at.slice(11, 16));
        const h = Math.max(22, ((e - s) / 30) * ROW - 2);
        const name = window.I18N.lang === 'ar' ? a.patient_ar : (a.patient_en || a.patient_ar);
        const exam = window.I18N.lang === 'ar' ? a.exam_ar : (a.exam_en || a.exam_ar);
        return `<div class="block ${a.status} ${a.priority === 'stat' ? 'stat' : ''}" data-id="${a.id}"
                  style="top:${top(s) + 1}px;height:${h}px" title="${U.esc(name)} · ${U.esc(exam)} · ${U.fmtTime(a.start_at)}–${U.fmtTime(a.end_at)} · ${U.esc(a.machine_code)}">
          <div class="bt">${U.esc(name)}</div>
          ${h >= 40 ? `<div class="bs">${U.fmtTime(a.start_at)} ${U.esc(exam)}</div>` : ''}
          ${h >= 74 ? `<div class="bs">${U.esc(a.doctor_ar || '')}</div>` : ''}
        </div>`;
      }).join('');
      const nowLine = isToday && nowMin >= startMin && nowMin <= endMin
        ? `<div class="now-line" style="top:${top(nowMin)}px"></div>` : '';
      return `<div class="tcol" style="height:${bodyH}px">${lines}${hits}${blocks}${nowLine}</div>`;
    }).join('');

    const head = machines.map((m) => {
      const n = appts.filter((a) => a.machine_id === m.id && a.status !== 'cancelled').length;
      return `<div class="hcell">${U.modChip(m.modality)}
        <div style="min-width:0"><div class="nm">${U.esc(m.code)}</div>
        <div class="tiny muted trunc">${U.esc(window.I18N.lang === 'ar' ? m.name_ar : m.name_en)} · ${U.esc(m.room || '')}</div></div>
        <span class="cnt">${n}</span></div>`;
    }).join('');

    root.innerHTML = `
      <div class="sched-toolbar">
        <div class="daynav">
          <button id="dPrev">‹</button>
          <span class="cur">${U.fmtDay(day, true)}</span>
          <button id="dNext">›</button>
        </div>
        <button class="btn sm" id="dToday">${t('اليوم')}</button>
        <div class="spacer"></div>
        <div class="row" style="gap:6px">
          ${machines.map((m) => U.modChip(m.modality)).filter((v, i, s) => s.indexOf(v) === i).join('')}
        </div>
        <button class="btn sm" id="sPrint">${t('طباعة اليوم')}</button>
        <button class="btn sm" id="sCsv">${t('تصدير CSV')}</button>
      </div>
      <div class="row" style="gap:6px;margin-bottom:10px" id="weekStrip">
        ${week.map((d) => `<button class="btn sm ${d === day ? 'primary' : 'ghost'}" data-day="${d}" style="min-width:78px;flex-direction:column;gap:1px;padding:5px 8px">
          <span style="font-size:10.5px;opacity:.75">${U.fmtDay(d)}</span>
          <span class="mono" style="font-size:11px">${weekCounts[d] || 0}</span></button>`).join('')}
      </div>
      <div class="grid-wrap">
        <div class="sgrid">
          <div class="sgrid-head" style="grid-template-columns:64px repeat(${machines.length}, minmax(148px,1fr))">
            <div class="hcell"><span class="tiny muted">${t('الوقت')}</span></div>${head}
          </div>
          <div class="sgrid-body" style="grid-template-columns:64px repeat(${machines.length}, minmax(148px,1fr))">
            <div class="tl" style="height:${bodyH}px">${timeCol}</div>${cols}
          </div>
        </div>
      </div>
      <div class="row small muted" style="margin-top:9px;gap:14px;flex-wrap:wrap">
        <span>${t('اضغط على فتحة فاضية للحجز')}</span>
        <span class="chip booked"><i class="d"></i>${t('محجوز')}</span>
        <span class="chip arrived"><i class="d"></i>${t('وصل')}</span>
        <span class="chip in_progress"><i class="d"></i>${t('جاري الفحص')}</span>
        <span class="chip completed"><i class="d"></i>${t('تم الفحص')}</span>
        <span class="chip reported"><i class="d"></i>${t('تم التقرير')}</span>
        <span class="chip delivered"><i class="d"></i>${t('تم التسليم')}</span>
      </div>`;

    root.querySelectorAll('.slot-hit').forEach((h) => h.addEventListener('click', () => {
      window.openBooking({ date: day, time: h.dataset.time, machine_id: Number(h.dataset.machine) });
    }));
    root.querySelectorAll('.block').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      window.openAppointment(Number(b.dataset.id));
    }));
    root.querySelector('#dPrev').addEventListener('click', () => App.go('schedule', { date: U.addDays(day, -1) }));
    root.querySelector('#dNext').addEventListener('click', () => App.go('schedule', { date: U.addDays(day, 1) }));
    root.querySelector('#dToday').addEventListener('click', () => App.go('schedule', { date: App.S.boot.today }));
    root.querySelectorAll('#weekStrip button').forEach((b) => b.addEventListener('click', () => App.go('schedule', { date: b.dataset.day })));
    root.querySelector('#sPrint').addEventListener('click', () => window.printDay(day));
    root.querySelector('#sCsv').addEventListener('click', () => {
      const rows = appts.slice().sort((a, b) => a.start_at.localeCompare(b.start_at)).map((a) => [
        a.code, U.fmtTime(a.start_at), U.fmtTime(a.end_at), a.machine_code, a.room || '',
        window.I18N.lang === 'ar' ? a.patient_ar : (a.patient_en || a.patient_ar), a.patient_code,
        window.I18N.lang === 'ar' ? a.exam_ar : (a.exam_en || a.exam_ar),
        a.doctor_ar || '', U.money(a.exam_price, cur), t(U.STATUS[a.status]), t(U.STATUS[a.priority]),
      ]);
      U.exportCsv(`shuaa-schedule-${day}.csv`, rows,
        [t('الكود'), t('من'), t('إلى'), t('الجهاز'), t('غرفة'), t('المريض'), 'Patient code', t('الفحص'), t('الطبيب المحوّل'), t('السعر'), t('الحالة'), t('الأولوية')]);
    });
  },
};

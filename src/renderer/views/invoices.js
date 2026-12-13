Views.invoices = {
  title: () => t('الفواتير'),
  sub: () => t('فواتير الفحوصات، المدفوعات والمتبقي'),
  async render(root, params) {
    const status = params.status || 'all';
    const q = params.q || '';
    const list = await U.api('invoices', { status, text: q });
    const cur = App.S.boot.settings.currency;
    const sum = (arr, k) => arr.reduce((a, x) => a + Number(x[k] || 0), 0);
    const todayInv = list.filter((i) => i.issued_at.slice(0, 10) === App.S.boot.today);
    const tabs = [['all', t('الكل')], ['unpaid', t('غير مدفوع')], ['partial', t('مدفوع جزئيًا')], ['paid', t('مدفوع')]];
    root.innerHTML = `
      <div class="kpis" style="grid-template-columns:repeat(4,minmax(0,1fr))">
        <div class="kpi"><div class="lab">${t('فواتير اليوم')}</div><div class="val">${todayInv.length}</div><div class="sub">${U.money(sum(todayInv, 'total'), cur)}</div></div>
        <div class="kpi k5"><div class="lab">${t('إيراد اليوم')}</div><div class="val" style="font-size:22px">${U.money(sum(todayInv, 'paid'), cur)}</div><div class="sub">${t('المدفوع')}</div></div>
        <div class="kpi k6"><div class="lab">${t('مستحقات')}</div><div class="val" style="font-size:22px">${U.money(list.reduce((a, i) => a + (i.total - i.paid), 0), cur)}</div><div class="sub">${list.filter((i) => i.status !== 'paid').length} ${t('فاتورة')}</div></div>
        <div class="kpi k3"><div class="lab">${t('الإجمالي')}</div><div class="val" style="font-size:22px">${U.money(sum(list, 'total'), cur)}</div><div class="sub">${list.length} ${t('فاتورة')}</div></div>
      </div>
      <div class="sched-toolbar" style="margin-top:12px">
        <div class="daynav" style="padding:2px">
          ${tabs.map(([id, lab]) => `<button data-s="${id}" style="${status === id ? 'background:rgba(47,227,196,.14);color:var(--acc)' : ''}">${lab}</button>`).join('')}
        </div>
        <div class="row" style="gap:6px;flex:1;max-width:340px">
          <input class="inp" id="iSearch" placeholder="${t('بحث')}" value="${U.esc(q)}">
          <button class="btn sm" id="iSearchBtn">${t('بحث')}</button>
        </div>
        <div class="spacer"></div>
        <button class="btn sm" id="iCsv">${t('تصدير CSV')}</button>
      </div>
      <div class="tbl-wrap">
        <table class="tbl">
          <thead><tr><th>${t('رقم الفاتورة')}</th><th>${t('المريض')}</th><th>${t('التاريخ')}</th>
            <th>${t('الإجمالي')}</th><th>${t('المدفوع')}</th><th>${t('المتبقي')}</th><th>${t('الحالة')}</th></tr></thead>
          <tbody>
            ${list.map((i) => `<tr data-id="${i.id}">
              <td class="code">${U.esc(i.number)}</td>
              <td><div>${U.esc(window.I18N.lang === 'ar' ? i.patient_ar : (i.patient_en || i.patient_ar))}</div>
                  <div class="tiny muted mono">${U.esc(i.patient_code)} · ${U.esc(i.appt_code || '')}</div></td>
              <td class="mono small">${U.esc(U.fmtDateTime(i.issued_at))}</td>
              <td class="mono">${U.money(i.total, cur)}</td>
              <td class="mono" style="color:var(--acc)">${U.money(i.paid, cur)}</td>
              <td class="mono" style="color:${i.total - i.paid > 0 ? 'var(--red)' : 'var(--muted)'}">${U.money(i.total - i.paid, cur)}</td>
              <td>${U.statusChip(i.status)}</td></tr>`).join('') || `<tr><td colspan="7"><div class="empty">${t('لا توجد نتائج')}</div></td></tr>`}
          </tbody>
        </table>
      </div>`;
    root.querySelectorAll('[data-s]').forEach((b) => b.addEventListener('click', () => App.go('invoices', { status: b.dataset.s, q: root.querySelector('#iSearch').value })));
    root.querySelector('#iSearchBtn').addEventListener('click', () => App.go('invoices', { status, q: root.querySelector('#iSearch').value }));
    root.querySelector('#iSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') App.go('invoices', { status, q: root.querySelector('#iSearch').value }); });
    root.querySelectorAll('tr[data-id]').forEach((tr) => tr.addEventListener('click', () => window.openInvoice(Number(tr.dataset.id))));
    root.querySelector('#iCsv').addEventListener('click', () => {
      U.exportCsv('shuaa-invoices.csv', list.map((i) => [
        i.number, i.patient_code, window.I18N.lang === 'ar' ? i.patient_ar : (i.patient_en || i.patient_ar),
        i.issued_at, i.subtotal, i.discount, i.total, i.paid, i.total - i.paid, t(U.STATUS[i.status]),
      ]), [t('رقم الفاتورة'), 'Patient code', t('المريض'), t('التاريخ'), t('السعر'), t('الخصم'), t('الإجمالي'), t('المدفوع'), t('المتبقي'), t('الحالة')]);
    });
  },
};

window.createInvoiceFor = async function (appt) {
  const m = U.modal({
    title: t('فاتورة') + ' · ' + appt.code,
    narrow: true,
    body: `<div class="small" style="margin-bottom:12px"><b>${U.esc(window.I18N.lang === 'ar' ? appt.patient_ar : (appt.patient_en || appt.patient_ar))}</b><br>
      <span class="muted">${U.esc(window.I18N.lang === 'ar' ? appt.exam_ar : (appt.exam_en || appt.exam_ar))}</span></div>
      <div class="form-grid">
        <div class="field"><label>${t('السعر')}</label><input class="inp mono" id="ivPrice" type="number" value="${appt.exam_price || 0}"></div>
        <div class="field"><label>${t('الخصم')}</label><input class="inp mono" id="ivDisc" type="number" value="0"></div>
        <div class="field span2"><label>${t('ملاحظات')}</label><input class="inp" id="ivNote"></div>
      </div>
      <div id="ivErr" style="display:none;margin-top:10px;color:var(--red);font-size:12.5px"></div>`,
    footer: `<button class="btn ghost" data-close>${t('إلغاء')}</button><button class="btn primary" id="ivSave">${t('حفظ')}</button>`,
    onMount(root) {
      root.querySelector('#ivSave').addEventListener('click', async () => {
        try {
          const inv = await U.api('invoiceCreate', {
            patient_id: appt.patient_id,
            appointment_id: appt.id,
            exam_id: appt.exam_id,
            price: Number(root.querySelector('#ivPrice').value) || 0,
            discount: Number(root.querySelector('#ivDisc').value) || 0,
            notes: root.querySelector('#ivNote').value,
          });
          m.close(); U.toast(t('تم الحفظ')); App.refresh(); window.openInvoice(inv.id);
        } catch (e) {
          const el = root.querySelector('#ivErr'); el.textContent = U.errText(e); el.style.display = 'block';
        }
      });
    },
  });
};

window.openInvoice = async function (id) {
  const d = await U.api('invoiceGet', id);
  if (!d.invoice) return;
  const inv = d.invoice;
  const cur = d.settings.currency;
  const m = U.modal({
    title: t('فاتورة') + ' · ' + inv.number,
    wide: true,
    body: `<div class="rep-wrap" style="grid-template-columns:1fr 300px">
      <div>
        <div class="row" style="gap:8px;margin-bottom:10px">
          <b>${U.esc(window.I18N.lang === 'ar' ? inv.patient_ar : (inv.patient_en || inv.patient_ar))}</b>
          <span class="mono tiny muted">${U.esc(inv.patient_code)}</span>
          <span class="spacer"></span>${U.statusChip(inv.status)}
        </div>
        <table class="tbl"><thead><tr><th>${t('الفحص')}</th><th>${t('عدد')}</th><th>${t('السعر')}</th><th>${t('الإجمالي')}</th></tr></thead><tbody>
          ${d.items.map((it) => `<tr style="cursor:default"><td>${U.esc(window.I18N.lang === 'ar' ? it.description_ar : (it.description_en || it.description_ar))}</td>
            <td class="mono">${it.qty}</td><td class="mono">${U.money(it.price, cur)}</td><td class="mono">${U.money(it.total, cur)}</td></tr>`).join('')}
        </tbody></table>
        <div style="margin-top:12px">
          <div class="money-row"><span>${t('الإجمالي')}</span><span class="v">${U.money(inv.subtotal, cur)}</span></div>
          <div class="money-row"><span>${t('الخصم')}</span><span class="v">− ${U.money(inv.discount, cur)}</span></div>
          <div class="money-row total"><span>${t('الإجمالي')}</span><span class="v">${U.money(inv.total, cur)}</span></div>
          <div class="money-row"><span>${t('المدفوع')}</span><span class="v" style="color:var(--acc)">${U.money(inv.paid, cur)}</span></div>
          <div class="money-row"><span>${t('المتبقي')}</span><span class="v" style="color:${inv.total - inv.paid > 0 ? 'var(--red)' : 'var(--muted)'}">${U.money(inv.total - inv.paid, cur)}</span></div>
        </div>
        <h3 style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:var(--muted);margin:16px 0 6px">${t('المدفوعات')}</h3>
        ${d.payments.length ? `<table class="tbl"><thead><tr><th>${t('التاريخ')}</th><th>${t('المبلغ')}</th><th>${t('طريقة الدفع')}</th></tr></thead><tbody>
          ${d.payments.map((p) => `<tr style="cursor:default"><td class="mono small">${U.esc(U.fmtDateTime(p.paid_at))}</td>
            <td class="mono">${U.money(p.amount, cur)}</td><td class="small">${t(p.method === 'cash' ? 'نقدي' : p.method === 'card' ? 'كارت' : 'تحويل')}</td></tr>`).join('')}
        </tbody></table>` : `<div class="tiny muted">${t('لا يوجد')}</div>`}
      </div>
      <div>
        <div class="card" style="padding:13px">
          <div class="field"><label>${t('المبلغ')}</label><input class="inp mono" id="payAmt" type="number" value="${Math.max(0, inv.total - inv.paid)}"></div>
          <div class="field" style="margin-top:9px"><label>${t('طريقة الدفع')}</label><select class="inp" id="payMethod">
            <option value="cash">${t('نقدي')}</option><option value="card">${t('كارت')}</option><option value="transfer">${t('تحويل')}</option></select></div>
          <div class="field" style="margin-top:9px"><label>${t('المصدر')}</label><input class="inp mono" id="payRef" placeholder="${t('اختياري')}"></div>
          <button class="btn primary" id="payAdd" style="width:100%;justify-content:center;margin-top:11px">${t('تسجيل دفعة')}</button>
        </div>
        <div class="grid" style="gap:7px;margin-top:10px">
          <button class="btn full" id="invPrint">${t('معاينة وطباعة')}</button>
          <button class="btn ghost full" id="invPdf">${t('تصدير PDF')}</button>
        </div>
        <div class="tiny muted" style="margin-top:10px;line-height:1.6">${U.esc(inv.appt_code ? t('الكود') + ': ' + inv.appt_code : '')}<br>${U.esc(U.fmtDateTime(inv.issued_at))}</div>
      </div>
    </div>
    <div id="ivE" style="display:none;margin-top:10px;color:var(--red);font-size:12.5px"></div>`,
    footer: `<button class="btn ghost" data-close>${t('إغلاق')}</button>`,
    onMount(root) {
      root.querySelector('#payAdd').addEventListener('click', async () => {
        try {
          await U.api('invoicePayment', inv.id, {
            amount: Number(root.querySelector('#payAmt').value),
            method: root.querySelector('#payMethod').value,
            ref: root.querySelector('#payRef').value,
          });
          m.close(); U.toast(t('تم تسجيل الدفعة')); App.refresh(); window.openInvoice(inv.id);
        } catch (e) {
          const el = root.querySelector('#ivE'); el.textContent = U.errText(e); el.style.display = 'block';
        }
      });
      const html = async () => {
        const fresh = await U.api('invoiceGet', inv.id);
        return U.invoiceHtml(fresh.invoice, fresh.items, fresh.payments, fresh.settings);
      };
      root.querySelector('#invPrint').addEventListener('click', async () => { await U.api('printHtml', { html: await html() }); });
      root.querySelector('#invPdf').addEventListener('click', async () => { await U.exportPdf(`shuaa-invoice-${inv.number}.pdf`, await html()); });
    },
  });
};

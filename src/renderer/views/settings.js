Views.settings = {
  title: () => t('الإعدادات'),
  sub: () => t('بيانات المركز، الأجهزة، قائمة الفحوصات وقاعدة البيانات'),
  async render(root) {
    const s = App.S.boot.settings;
    const machines = App.S.boot.machines;
    const exams = App.S.boot.exams;
    root.innerHTML = `
      <div class="set-grid">
        <div class="card">
          <div class="card-h"><h3>${t('بيانات المركز')}</h3></div>
          <div class="card-b">
            <div class="form-grid">
              <div class="field"><label>${t('اسم المركز')} (عربي)</label><input class="inp" id="sNameAr" value="${U.esc(s.centre_name_ar || '')}"></div>
              <div class="field"><label>${t('اسم المركز')} (English)</label><input class="inp" id="sNameEn" value="${U.esc(s.centre_name_en || '')}"></div>
              <div class="field"><label>${t('العنوان')} (عربي)</label><input class="inp" id="sAddrAr" value="${U.esc(s.address_ar || '')}"></div>
              <div class="field"><label>${t('العنوان')} (English)</label><input class="inp" id="sAddrEn" value="${U.esc(s.address_en || '')}"></div>
              <div class="field"><label>${t('الهاتف')}</label><input class="inp mono" id="sPhone" value="${U.esc(s.phone || '')}"></div>
              <div class="field"><label>${t('الهاتف')} 2</label><input class="inp mono" id="sPhone2" value="${U.esc(s.phone2 || '')}"></div>
              <div class="field"><label>${t('الرقم الضريبي')}</label><input class="inp mono" id="sTax" value="${U.esc(s.tax_id || '')}"></div>
              <div class="field"><label>${t('العملة')}</label><input class="inp mono" id="sCur" value="${U.esc(s.currency || 'EGP')}"></div>
              <div class="field span2"><label>${t('ملاحظات')} — ${t('طباعة')}</label><textarea class="inp" id="sFootAr" rows="2">${U.esc(s.footer_note_ar || '')}</textarea></div>
              <div class="field span2"><label>Footer (English)</label><textarea class="inp" id="sFootEn" rows="2">${U.esc(s.footer_note_en || '')}</textarea></div>
            </div>
            <div class="row" style="margin-top:12px;gap:8px">
              <button class="btn primary" id="sSave">${t('حفظ الإعدادات')}</button>
              <button class="btn" id="sDb">${t('فتح قاعدة البيانات')}</button>
              <span class="tiny muted mono trunc" style="max-width:280px">${U.esc(App.S.boot.dbFile)}</span>
            </div>
          </div>
        </div>
        <div>
          <div class="card">
            <div class="card-h"><h3>${t('الأجهزة')}</h3><button class="btn sm" id="mNew">+ ${t('إضافة جهاز')}</button></div>
            <div class="card-b" style="padding:0">
              <table class="tbl mini-tbl"><thead><tr><th>${t('الكود')}</th><th>${t('الاسم')}</th><th>${t('غرفة')}</th><th>${t('مدة الفتحة')}</th><th>${t('فترة العمل')}</th></tr></thead><tbody>
                ${machines.map((m) => `<tr data-m="${m.id}">
                  <td class="mono">${U.esc(m.code)} ${U.modChip(m.modality)}</td>
                  <td class="small">${U.esc(window.I18N.lang === 'ar' ? m.name_ar : m.name_en)}</td>
                  <td class="small muted">${U.esc(m.room || '—')}</td>
                  <td class="mono">${m.slot_minutes}${t('دقيقة')}</td>
                  <td class="mono tiny">${m.open_at}–${m.close_at}</td></tr>`).join('')}
              </tbody></table>
            </div>
          </div>
          <div class="card" style="margin-top:12px">
            <div class="card-h"><h3>${t('الفحوصات')}</h3><button class="btn sm" id="eNew">+ ${t('إضافة فحص')}</button></div>
            <div class="card-b" style="padding:0;max-height:320px;overflow:auto">
              <table class="tbl mini-tbl"><thead><tr><th>${t('الكود')}</th><th>${t('الفحص')}</th><th>${t('السعر')}</th><th>${t('المدة')}</th></tr></thead><tbody>
                ${exams.map((e) => `<tr data-e="${e.id}">
                  <td class="mono tiny">${U.esc(e.code)}</td>
                  <td class="small">${U.esc(window.I18N.lang === 'ar' ? e.name_ar : e.name_en)} ${U.modChip(e.modality)}</td>
                  <td class="mono">${U.money(e.price, s.currency)}</td>
                  <td class="mono tiny">${e.duration_minutes}${t('دقيقة')}</td></tr>`).join('')}
              </tbody></table>
            </div>
          </div>
        </div>
      </div>`;
    root.querySelector('#sSave').addEventListener('click', async () => {
      try {
        await U.api('settingsSave', {
          centre_name_ar: root.querySelector('#sNameAr').value,
          centre_name_en: root.querySelector('#sNameEn').value,
          address_ar: root.querySelector('#sAddrAr').value,
          address_en: root.querySelector('#sAddrEn').value,
          phone: root.querySelector('#sPhone').value,
          phone2: root.querySelector('#sPhone2').value,
          tax_id: root.querySelector('#sTax').value,
          currency: root.querySelector('#sCur').value,
          footer_note_ar: root.querySelector('#sFootAr').value,
          footer_note_en: root.querySelector('#sFootEn').value,
        });
        App.S.boot.settings = await U.api('boot').then((b) => b.settings);
        U.toast(t('تم الحفظ'));
      } catch (e) { U.toast(U.errText(e), true); }
    });
    root.querySelector('#sDb').addEventListener('click', () => U.api('revealDb'));
    root.querySelector('#mNew').addEventListener('click', () => openMachineForm(null));
    root.querySelectorAll('[data-m]').forEach((tr) => tr.addEventListener('click', () => openMachineForm(machines.find((m) => m.id === Number(tr.dataset.m)))));
    root.querySelector('#eNew').addEventListener('click', () => openExamForm(null));
    root.querySelectorAll('[data-e]').forEach((tr) => tr.addEventListener('click', () => openExamForm(exams.find((e) => e.id === Number(tr.dataset.e)))));
  },
};

function openMachineForm(m) {
  const x = m || { modality: 'xray', slot_minutes: 15, open_at: '08:00', close_at: '22:00', active: 1 };
  const mods = [['xray', t('أشعة عادية')], ['ct', t('مقطعية')], ['mri', t('رنين')], ['us', t('سونار')], ['mammo', t('الماموجرام')]];
  const mm = U.modal({
    title: x.id ? t('تعديل') + ' · ' + x.code : t('إضافة جهاز'),
    body: `<div class="form-grid">
      <div class="field"><label>${t('الكود')}</label><input class="inp mono" id="mCode" value="${U.esc(x.code || '')}"></div>
      <div class="field"><label>${t('النوع')}</label><select class="inp" id="mMod">${mods.map(([v, l]) => `<option value="${v}" ${x.modality === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label>${t('الاسم')} (عربي)</label><input class="inp" id="mAr" value="${U.esc(x.name_ar || '')}"></div>
      <div class="field"><label>${t('الاسم')} (English)</label><input class="inp" id="mEn" value="${U.esc(x.name_en || '')}"></div>
      <div class="field"><label>${t('غرفة')}</label><input class="inp" id="mRoom" value="${U.esc(x.room || '')}"></div>
      <div class="field"><label>${t('مدة الفتحة')}</label><input class="inp mono" id="mSlot" type="number" min="5" step="5" value="${x.slot_minutes}"></div>
      <div class="field"><label>${t('فترة العمل')} ${t('من')}</label><input class="inp mono" type="time" id="mOpen" value="${x.open_at}"></div>
      <div class="field"><label>${t('إلى')}</label><input class="inp mono" type="time" id="mClose" value="${x.close_at}"></div>
    </div>`,
    footer: `<button class="btn ghost" data-close>${t('إلغاء')}</button><button class="btn primary" id="mSave">${t('حفظ')}</button>`,
    onMount(root) {
      root.querySelector('#mSave').addEventListener('click', async () => {
        try {
          await U.api('machineSave', {
            id: x.id || null, code: root.querySelector('#mCode').value.trim(),
            name_ar: root.querySelector('#mAr').value.trim(), name_en: root.querySelector('#mEn').value.trim(),
            modality: root.querySelector('#mMod').value, room: root.querySelector('#mRoom').value.trim(),
            slot_minutes: Number(root.querySelector('#mSlot').value) || 15,
            open_at: root.querySelector('#mOpen').value, close_at: root.querySelector('#mClose').value, active: 1,
          });
          App.S.boot = await U.api('boot');
          mm.close(); U.toast(t('تم الحفظ')); App.refresh();
        } catch (e) { U.toast(U.errText(e), true); }
      });
    },
  });
}

function openExamForm(e) {
  const x = e || { modality: 'xray', price: 0, duration_minutes: 15, active: 1 };
  const mods = [['xray', t('أشعة عادية')], ['ct', t('مقطعية')], ['mri', t('رنين')], ['us', t('سونار')], ['mammo', t('الماموجرام')]];
  const mm = U.modal({
    title: x.id ? t('تعديل') + ' · ' + x.code : t('إضافة فحص'),
    body: `<div class="form-grid">
      <div class="field"><label>${t('الكود')}</label><input class="inp mono" id="eCode" value="${U.esc(x.code || '')}"></div>
      <div class="field"><label>${t('النوع')}</label><select class="inp" id="eMod">${mods.map(([v, l]) => `<option value="${v}" ${x.modality === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label>${t('الاسم')} (عربي)</label><input class="inp" id="eAr" value="${U.esc(x.name_ar || '')}"></div>
      <div class="field"><label>${t('الاسم')} (English)</label><input class="inp" id="eEn" value="${U.esc(x.name_en || '')}"></div>
      <div class="field"><label>${t('السعر')}</label><input class="inp mono" id="ePrice" type="number" value="${x.price}"></div>
      <div class="field"><label>${t('المدة')}</label><input class="inp mono" id="eDur" type="number" min="5" step="5" value="${x.duration_minutes}"></div>
      <div class="field span2"><label>${t('تحضير الفحص')} (عربي)</label><input class="inp" id="ePrepAr" value="${U.esc(x.prep_ar || '')}"></div>
      <div class="field span2"><label>${t('تحضير الفحص')} (English)</label><input class="inp" id="ePrepEn" value="${U.esc(x.prep_en || '')}"></div>
    </div>`,
    footer: `<button class="btn ghost" data-close>${t('إلغاء')}</button><button class="btn primary" id="eSave">${t('حفظ')}</button>`,
    onMount(root) {
      root.querySelector('#eSave').addEventListener('click', async () => {
        try {
          await U.api('examSave', {
            id: x.id || null, code: root.querySelector('#eCode').value.trim(),
            name_ar: root.querySelector('#eAr').value.trim(), name_en: root.querySelector('#eEn').value.trim(),
            modality: root.querySelector('#eMod').value,
            price: Number(root.querySelector('#ePrice').value) || 0,
            duration_minutes: Number(root.querySelector('#eDur').value) || 15,
            prep_ar: root.querySelector('#ePrepAr').value.trim(), prep_en: root.querySelector('#ePrepEn').value.trim(), active: 1,
          });
          App.S.boot = await U.api('boot');
          mm.close(); U.toast(t('تم الحفظ')); App.refresh();
        } catch (err) { U.toast(U.errText(err), true); }
      });
    },
  });
}

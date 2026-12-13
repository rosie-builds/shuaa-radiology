// Printing and PDF rendering. The print document is written to a temp file and
// loaded in a hidden window (data: URLs fail once a document gets large), then
// either printed or rendered to a PDF buffer.
const { BrowserWindow, app } = require('electron');
const fs = require('fs');
const path = require('path');
const os = require('os');

let seq = 0;
let docWin = null;

// One hidden window is reused for every print job: creating and destroying a
// window per job races with the next load and fails with ERR_FAILED.
function getWindow() {
  if (docWin && !docWin.isDestroyed()) return docWin;
  docWin = new BrowserWindow({
    show: false, width: 1000, height: 1400,
    webPreferences: { javascript: false, offscreen: false },
  });
  return docWin;
}

async function withDocWindow(html, fn) {
  const file = path.join(os.tmpdir(), `shuaa-print-${Date.now()}-${seq++}.html`);
  fs.writeFileSync(file, html, 'utf8');
  const w = getWindow();
  try {
    await w.loadFile(file);
    return await fn(w);
  } finally {
    try { fs.unlinkSync(file); } catch (_) {}
  }
}

function renderHtmlToPdf(html, landscape) {
  return withDocWindow(html, (w) => w.webContents.printToPDF({
    printBackground: true, landscape: !!landscape, pageSize: 'A4',
    margins: { marginType: 'custom', top: 0.4, bottom: 0.4, left: 0.4, right: 0.4 },
  }));
}

function printHtml(html) {
  return withDocWindow(html, (w) => new Promise((resolve) => {
    w.webContents.print({ silent: false, printBackground: true }, (success, reason) => {
      resolve({ ok: success, reason: reason || null });
    });
  }));
}

module.exports = { renderHtmlToPdf, printHtml };

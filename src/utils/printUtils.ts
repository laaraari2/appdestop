import { toCanvas } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { DEFAULT_SCHOOL_INFO } from '../data/initialData';
import type { SchoolInfo } from '../types/school';
import { MOROCCAN_MINISTRY_EMBLEM_DATA_URL } from './moroccanEmblem';

export interface PrintPreviewPayload {
  html: string;
  title: string;
  landscape: boolean;
}

export function getCurrentSchoolInfo(): SchoolInfo {
  try {
    const raw = localStorage.getItem('mouain_school_info_v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return { ...DEFAULT_SCHOOL_INFO, ...parsed };
      }
    }
  } catch { }
  return DEFAULT_SCHOOL_INFO;
}

export function buildMoroccanAdministrativeHeader(
  title: string,
  options?: { landscape?: boolean; schoolInfo?: SchoolInfo; language?: 'ar' | 'fr' }
): string {
  const info = options?.schoolInfo || getCurrentSchoolInfo();
  const logoUrl = info.logo || MOROCCAN_MINISTRY_EMBLEM_DATA_URL;
  const now = new Date();
  const dateFormatted = `${String(now.getDate()).padStart(2, '0')}/${String(
    now.getMonth() + 1
  ).padStart(2, '0')}/${now.getFullYear()}`;

  const lang =
    options?.language ||
    (typeof document !== 'undefined' && document.documentElement.lang === 'fr' ? 'fr' : 'ar');

  if (lang === 'fr') {
    return `
      <div class="mouain-official-header" style="margin-bottom: 16px; padding-bottom: 10px; border-bottom: 2.5px double #1e293b; direction: ltr; font-family: 'Segoe UI', Arial, sans-serif;">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px;">
          
          <!-- Left: Official Hierarchy in French -->
          <div style="flex: 1; text-align: left; font-size: 11px; line-height: 1.4; font-weight: 700; color: #0f172a;">
            <div style="font-size: 12.5px; font-weight: 900; color: #0f172a; letter-spacing: 0.3px;">ROYAUME DU MAROC</div>
            <div style="font-size: 9.5px; font-weight: 800; color: #1e293b; text-transform: uppercase;">Ministère de l'Éducation Nationale, du Préscolaire et des Sports</div>
            <div style="color: #475569; font-weight: 600; font-size: 10px; margin-top: 3px;">Académie Régionale : <span style="font-weight: 800; color: #0f172a;">${info.academy || 'Drâa - Tafilalet'}</span></div>
            <div style="color: #475569; font-weight: 600; font-size: 10px;">Direction Provinciale : <span style="font-weight: 800; color: #0f172a;">${info.directorate || 'Zagora'}</span></div>
            <div style="color: #a4463f; font-weight: 900; font-size: 11.5px; margin-top: 2px;">${info.institution || 'Établissement Scolaire'}</div>
          </div>

          <!-- Center: Emblem + Framed Title + Academic Year -->
          <div style="flex: 1.3; display: flex; flex-direction: column; align-items: center; text-align: center;">
            <img src="${logoUrl}" alt="Armoiries du Royaume" style="height: 54px; width: auto; object-fit: contain; margin-bottom: 4px;" />
            <div style="background: #f8fafc; border: 1.5px solid #0f172a; padding: 4px 18px; border-radius: 6px; box-shadow: 0 1px 2px rgba(0,0,0,0.06); margin-top: 2px; width: fit-content; max-width: 90%;">
              <h2 style="margin: 0; font-size: 13.5px; font-weight: 900; color: #0f172a; line-height: 1.3;">${title}</h2>
            </div>
            <div style="font-size: 10px; font-weight: 700; color: #a4463f; margin-top: 3px;">
              Année Scolaire : ${info.academicYear || '2026/2027'}
            </div>
          </div>

          <!-- Right: Amazigh + Metadata -->
          <div style="flex: 1; text-align: right; font-size: 10px; line-height: 1.4; color: #1e3a8a; font-weight: 700;">
            <div style="font-size: 10px; font-weight: 800; letter-spacing: 0.5px;">ⵜⴰⴳⵍⴷⵉⵜ ⵏ ⵍⵎⵖⵔⵉⴱ</div>
            <div style="font-size: 8.5px; font-weight: 700; color: #1e40af; margin-top: 1px;">ⵜⴰⵎⴰⵡⴰⵙⵜ ⵏ ⵓⵙⴳⵎⵉ ⴰⵏⴰⵎⵓⵔ ⴷ ⵓⵙⵙⵍⵎⴷ ⴰⵎⵣⵡⴰⵔⵓ ⴷ ⵓⵏⵏⵓⵕⵥⵎ</div>
            <div style="color: #475569; font-weight: 600; margin-top: 6px; font-size: 10px;">
              Date d'édition : <span style="font-weight: 800; color: #0f172a; font-family: monospace;">${dateFormatted}</span>
            </div>
            <div style="color: #64748b; font-size: 9.5px; margin-top: 2px;">Administration Pédagogique</div>
          </div>

        </div>
      </div>
    `;
  }

  return `
    <div class="mouain-official-header" style="margin-bottom: 16px; padding-bottom: 10px; border-bottom: 2.5px double #1e293b; direction: rtl; font-family: 'Cairo', 'Tajawal', Tahoma, Arial, sans-serif;">
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px;">
        
        <!-- Right: Official Hierarchy in Arabic -->
        <div style="flex: 1; text-align: right; font-size: 11px; line-height: 1.5; font-weight: 700; color: #0f172a;">
          <div style="font-size: 13px; font-weight: 900; color: #0f172a;">المملكة المغربية</div>
          <div style="font-size: 11px; font-weight: 800; color: #1e293b;">وزارة التربية الوطنية والتعليم الأولي والرياضة</div>
          <div style="color: #475569; font-weight: 600;">الأكاديمية الجهوية: <span style="font-weight: 800; color: #0f172a;">${info.academy || ''}</span></div>
          <div style="color: #475569; font-weight: 600;">المديرية الإقليمية: <span style="font-weight: 800; color: #0f172a;">${info.directorate || ''}</span></div>
          <div style="color: #a4463f; font-weight: 900; font-size: 12px; margin-top: 2px;">${info.institution || 'مؤسسة تعليمية'}</div>
        </div>

        <!-- Center: Emblem + Framed Title + Academic Year -->
        <div style="flex: 1.3; display: flex; flex-direction: column; align-items: center; text-align: center;">
          <img src="${logoUrl}" alt="شعار المملكة" style="height: 54px; width: auto; object-fit: contain; margin-bottom: 4px;" />
          <div style="background: #f8fafc; border: 1.5px solid #0f172a; padding: 4px 18px; border-radius: 6px; box-shadow: 0 1px 2px rgba(0,0,0,0.06); margin-top: 2px; width: fit-content; max-width: 90%;">
            <h2 style="margin: 0; font-size: 13.5px; font-weight: 900; color: #0f172a; line-height: 1.3;">${title}</h2>
          </div>
          <div style="font-size: 10px; font-weight: 700; color: #a4463f; margin-top: 3px;">
            الموسم الدراسي: ${info.academicYear || '2026/2027'}
          </div>
        </div>

        <!-- Left: Official Amazigh script + Meta -->
        <div style="flex: 1; text-align: left; font-size: 10px; line-height: 1.4; color: #1e3a8a; font-weight: 700;">
          <div style="font-size: 10px; font-weight: 800; letter-spacing: 0.5px;">ⵜⴰⴳⵍⴷⵉⵜ ⵏ ⵍⵎⵖⵔⵉⴱ</div>
          <div style="font-size: 8.5px; font-weight: 700; color: #1e40af; margin-top: 1px;">ⵜⴰⵎⴰⵡⴰⵙⵜ ⵏ ⵓⵙⴳⵎⵉ ⴰⵏⴰⵎⵓⵔ ⴷ ⵓⵙⵙⵍⵎⴷ ⴰⵎⵣⵡⴰⵔⵓ ⴷ ⵓⵏⵏⵓⵕⵥⵎ</div>
          <div style="color: #475569; font-weight: 600; margin-top: 6px; font-size: 10px;">
            تاريخ الإصدار: <span style="font-weight: 800; color: #0f172a; font-family: monospace;">${dateFormatted}</span>
          </div>
          <div style="color: #64748b; font-size: 9.5px; margin-top: 2px;">الإدارة التربوية</div>
        </div>

      </div>
    </div>
  `;
}

export function buildMoroccanAdministrativeFooter(
  schoolInfo?: SchoolInfo,
  language?: 'ar' | 'fr'
): string {
  const info = schoolInfo || getCurrentSchoolInfo();
  const lang =
    language ||
    (typeof document !== 'undefined' && document.documentElement.lang === 'fr' ? 'fr' : 'ar');

  if (lang === 'fr') {
    return `
      <div class="mouain-official-footer" style="margin-top: 24px; padding-top: 10px; border-top: 1px dashed #94a3b8; direction: ltr; font-family: 'Segoe UI', Arial, sans-serif;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; text-align: center; font-size: 11px; font-weight: 800; color: #1e293b;">
          <div style="flex: 1;">
            <div>Signature et cachet du Surveillant Général :</div>
            <div style="color: #64748b; font-weight: 600; font-size: 10px; margin-top: 2px;">${info.supervisorName || '.......................'}</div>
            <div style="height: 40px;"></div>
          </div>
          <div style="flex: 1;">
            <div>Signature et cachet du Chef d'Établissement :</div>
            <div style="color: #64748b; font-weight: 600; font-size: 10px; margin-top: 2px;">${info.directorName || '.......................'}</div>
            <div style="height: 40px;"></div>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="mouain-official-footer" style="margin-top: 24px; padding-top: 10px; border-top: 1px dashed #94a3b8; direction: rtl; font-family: 'Cairo', 'Tajawal', Tahoma, Arial, sans-serif;">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; text-align: center; font-size: 11px; font-weight: 800; color: #1e293b;">
        <div style="flex: 1;">
          <div>توقيع وخاتم الحارس العام للخارجية:</div>
          <div style="color: #64748b; font-weight: 600; font-size: 10px; margin-top: 2px;">${info.supervisorName || '.......................'}</div>
          <div style="height: 40px;"></div>
        </div>
        <div style="flex: 1;">
          <div>توقيع وخاتم رئيس(ة) المؤسسة:</div>
          <div style="color: #64748b; font-weight: 600; font-size: 10px; margin-top: 2px;">${info.directorName || '.......................'}</div>
          <div style="height: 40px;"></div>
        </div>
      </div>
    </div>
  `;
}

export function preparePrintableHtml(sourceNode: HTMLElement, title: string, landscape: boolean): string {
  const cleanNode = clonePrintableNode(sourceNode);
  const info = getCurrentSchoolInfo();
  const isFr = typeof document !== 'undefined' && document.documentElement.lang === 'fr';

  // Check if official header is already present
  const textContent = cleanNode.textContent || '';
  const hasExistingHeader =
    cleanNode.querySelector('.mouain-official-header') !== null ||
    (textContent.includes('المملكة المغربية') && textContent.includes('وزارة التربية الوطنية')) ||
    (textContent.includes('ROYAUME DU MAROC') && textContent.includes('MINISTÈRE DE'));

  const hasExistingFooter =
    cleanNode.querySelector('.mouain-official-footer') !== null ||
    textContent.includes('توقيع وخاتم') ||
    textContent.includes('Signature et cachet');

  let headerHtml = '';
  if (!hasExistingHeader) {
    headerHtml = buildMoroccanAdministrativeHeader(title, {
      landscape,
      schoolInfo: info,
      language: isFr ? 'fr' : 'ar',
    });
  }

  let footerHtml = '';
  if (!hasExistingFooter) {
    footerHtml = buildMoroccanAdministrativeFooter(info, isFr ? 'fr' : 'ar');
  }

  return `
    <div class="mouain-document-wrapper" style="width: 100%; direction: ${isFr ? 'ltr' : 'rtl'}; font-family: ${isFr ? "'Segoe UI', Arial, sans-serif" : "'Cairo', 'Tajawal', Tahoma, Arial, sans-serif"};">
      ${headerHtml}
      <div class="mouain-document-content">
        ${cleanNode.outerHTML}
      </div>
      ${footerHtml}
    </div>
  `;
}

export function detectWideTable(root: HTMLElement): boolean {
  const tables = root.querySelectorAll('table');
  for (const table of Array.from(tables)) {
    if (table.className && /min-w-\[/.test(table.className)) {
      return true;
    }
    const rows = table.querySelectorAll('tr');
    for (const row of Array.from(rows)) {
      let colSpanSum = 0;
      row.querySelectorAll('th, td').forEach((cell) => {
        const span = Number(cell.getAttribute('colspan') || '1') || 1;
        colSpanSum += span;
      });
      if (colSpanSum >= 12) {
        return true;
      }
    }
  }
  return false;
}

export function clonePrintableNode(source: HTMLElement): HTMLElement {
  const clone = source.cloneNode(true) as HTMLElement;

  // Remove interactive/non-printable controls inside clone
  clone.querySelectorAll('.no-print').forEach((el) => el.remove());

  // Sync live form values into the cloned DOM so inputs/selects display chosen text
  const origInputs = source.querySelectorAll('input, select, textarea');
  const clonedInputs = clone.querySelectorAll('input, select, textarea');

  origInputs.forEach((origEl, idx) => {
    const clonedEl = clonedInputs[idx];
    if (!clonedEl) return;

    if (origEl instanceof HTMLInputElement) {
      if (origEl.type === 'checkbox' || origEl.type === 'radio') {
        if (origEl.checked) {
          clonedEl.setAttribute('checked', 'checked');
        } else {
          clonedEl.removeAttribute('checked');
        }
      } else {
        const span = document.createElement('span');
        span.textContent = origEl.value;
        span.className = 'font-bold';
        clonedEl.replaceWith(span);
      }
    } else if (origEl instanceof HTMLSelectElement) {
      const selectedText = origEl.options[origEl.selectedIndex]?.text ?? origEl.value;
      const span = document.createElement('span');
      span.textContent = selectedText;
      span.className = 'font-bold';
      clonedEl.replaceWith(span);
    } else if (origEl instanceof HTMLTextAreaElement) {
      const div = document.createElement('div');
      div.textContent = origEl.value;
      div.className = 'whitespace-pre-wrap';
      clonedEl.replaceWith(div);
    }
  });

  // Expand all scrollable / clipped containers & unstick sticky cells
  clone.querySelectorAll<HTMLElement>('*').forEach((el) => {
    const cls = typeof el.className === 'string' ? el.className : '';
    if (
      el.classList.contains('overflow-y-auto') ||
      el.classList.contains('overflow-x-auto') ||
      el.classList.contains('overflow-auto') ||
      el.classList.contains('overflow-hidden') ||
      /max-h-\[/.test(cls)
    ) {
      el.style.overflow = 'visible';
      el.style.overflowX = 'visible';
      el.style.overflowY = 'visible';
      el.style.maxHeight = 'none';
      el.style.height = 'auto';
    }
    if (el.classList.contains('sticky')) {
      el.style.position = 'static';
      el.style.boxShadow = 'none';
      el.setAttribute('data-print-name-col', '1');
    }
    if (el.tagName === 'TABLE') {
      const t = el as HTMLTableElement;
      const colCount = Array.from(t.querySelectorAll('tr')).reduce((max, r) => {
        const sum = Array.from(r.querySelectorAll('th, td')).reduce(
          (acc, c) => acc + (Number(c.getAttribute('colspan') || '1') || 1),
          0
        );
        return Math.max(max, sum);
      }, 0);
      if (colCount >= 12 || /min-w-\[/.test(cls)) {
        t.setAttribute('data-wide-print-table', '1');
        t.style.minWidth = '0';
        t.style.width = '100%';
      }
    }
  });

  clone.style.overflow = 'visible';
  clone.style.overflowX = 'visible';
  clone.style.overflowY = 'visible';
  clone.style.maxHeight = 'none';
  clone.style.maxWidth = 'none';
  clone.style.width = '100%';
  clone.style.position = 'static';
  clone.style.boxShadow = 'none';

  return clone;
}

function notifyToast(text: string, variant: 'success' | 'info' = 'info') {
  window.dispatchEvent(
    new CustomEvent('app:toast', {
      detail: { text, variant },
    })
  );
}

export function sanitizeFileName(title: string): string {
  return (
    title.replace(/[^\u0600-\u06FFa-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'document'
  );
}

export async function exportElementToPdf(
  element?: HTMLElement | null,
  title = 'وثيقة_إدارية',
  options?: { landscape?: boolean }
): Promise<boolean> {
  const target =
    element ??
    document.querySelector<HTMLElement>('.print-only-area') ??
    document.body;

  if (!target) return false;

  const isLandscape = options?.landscape ?? detectWideTable(target);
  const safeName = sanitizeFileName(title);
  const fullHtml = preparePrintableHtml(target, title, isLandscape);

  // If in Electron desktop app: use native vector PDF generation!
  if (typeof window !== 'undefined' && window.mouainDesktop?.printToPdf) {
    const res = await window.mouainDesktop.printToPdf({
      title,
      landscape: isLandscape,
      html: fullHtml,
    });
    if (res.success && res.filePath) {
      notifyToast(`تم حفظ وثيقة PDF بنجاح في: ${ res.filePath } `, 'success');
      return true;
    } else if (res.canceled) {
      return false;
    }
    notifyToast('تعذر حفظ ملف PDF. يرجى المحاولة مرة أخرى.', 'info');
    return false;
  }

  const cleanNode = clonePrintableNode(target);

  // Build isolated offscreen stage matching exact A4 pixel width
  const stageWidth = isLandscape ? 1140 : 794;
  const stage = document.createElement('div');
  stage.setAttribute('dir', 'rtl');
  stage.style.position = 'fixed';
  stage.style.left = '-99999px';
  stage.style.top = '0';
  stage.style.width = `${ stageWidth } px`;
  stage.style.backgroundColor = '#ffffff';
  stage.style.color = '#0f172a';
  stage.style.padding = isLandscape ? '14px' : '20px';
  stage.style.fontFamily = "'Cairo', 'Tahoma', 'Arial', sans-serif";
  stage.style.zIndex = '-1';

  const scopedStyle = document.createElement('style');
  scopedStyle.textContent = `
  .pdf - stage[data - wide - print - table="1"] {
  width: 100 % !important;
  min - width: 0!important;
  table - layout: fixed!important;
  font - size: 8.5px!important;
}
    .pdf - stage[data - wide - print - table="1"]th,
    .pdf - stage[data - wide - print - table="1"] td {
  padding: 2px 1px!important;
  font - size: 8.5px!important;
  line - height: 1.2!important;
}
    .pdf - stage[data - wide - print - table="1"] thead tr: first - child th: first - child {
  width: 22px!important;
}
    .pdf - stage[data - wide - print - table="1"] thead tr: first - child th[colspan = "2"] {
  width: auto!important;
  min - width: 0!important;
}
    .pdf - stage[data - wide - print - table="1"] thead tr: first - child th: nth - last - child(-n + 3) {
  width: 42px!important;
}
    .pdf - stage[data - wide - print - table="1"][data - print - name - col="1"] {
  width: 92px!important;
  max - width: 92px!important;
  padding: 2px 4px!important;
  white - space: nowrap!important;
  overflow: hidden!important;
  text - overflow: ellipsis!important;
  position: static!important;
}
`;
  stage.className = 'pdf-stage';
  stage.appendChild(scopedStyle);
  stage.appendChild(cleanNode);
  document.body.appendChild(stage);

  try {
    // Allow browser layout & images to settle
    await new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r, 60)));

    let canvas: HTMLCanvasElement;
    try {
      canvas = await toCanvas(stage, {
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        width: stageWidth,
      });
    } catch {
      // Fallback skipping external font embedding if CORS blocks cross-origin stylesheets
      canvas = await toCanvas(stage, {
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        width: stageWidth,
        skipFonts: true,
      });
    }

    const pdf = new jsPDF({
      orientation: isLandscape ? 'l' : 'p',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = isLandscape ? 6 : 8;
    const usableW = pageW - margin * 2;
    const usableH = pageH - margin * 2;

    const imgW = usableW;
    const imgH = (canvas.height * usableW) / canvas.width;

    if (imgH <= usableH) {
      const imgData = canvas.toDataURL('image/png');
      pdf.addImage(imgData, 'PNG', margin, margin, imgW, imgH, undefined, 'FAST');
    } else {
      // Multi-page vertical slicing
      const slicePxHeight = Math.floor((usableH / imgH) * canvas.height);
      let yOffset = 0;
      let pageIndex = 0;

      while (yOffset < canvas.height) {
        const currentSliceHeight = Math.min(slicePxHeight, canvas.height - yOffset);
        const pageCanvas = document.createElement('canvas');
        pageCanvas.width = canvas.width;
        pageCanvas.height = currentSliceHeight;
        const ctx = pageCanvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
          ctx.drawImage(
            canvas,
            0,
            yOffset,
            canvas.width,
            currentSliceHeight,
            0,
            0,
            canvas.width,
            currentSliceHeight
          );
          const sliceImgH = (currentSliceHeight * usableW) / canvas.width;
          if (pageIndex > 0) pdf.addPage();
          pdf.addImage(
            pageCanvas.toDataURL('image/png'),
            'PNG',
            margin,
            margin,
            usableW,
            sliceImgH,
            undefined,
            'FAST'
          );
        }
        yOffset += currentSliceHeight;
        pageIndex++;
      }
    }

    pdf.save(`${ safeName }.pdf`);
    return true;
  } catch {
    notifyToast('تعذر إنشاء ملف PDF. حاول مرة أخرى.', 'info');
    return false;
  } finally {
    document.body.removeChild(stage);
  }
}

export function downloadPrintableDocument(
  element?: HTMLElement | null,
  title = 'وثيقة_للطباعة',
  options?: { landscape?: boolean }
): boolean {
  if (!element && !document.querySelector('.print-only-area')) return false;
  notifyToast('جاري إنشاء ملف PDF...', 'info');
  void exportElementToPdf(element, title, options).then((ok) => {
    if (ok) {
      notifyToast(`تم إنشاء وتحميل ملف «${ sanitizeFileName(title) }.pdf» بنجاح`, 'success');
    }
  });
  return true;
}

export function triggerDirectBrowserPrint(landscape: boolean, documentHtml?: string): boolean {
  let tempStyle = document.getElementById('dynamic-print-page-style') as HTMLStyleElement | null;
  if (!tempStyle) {
    tempStyle = document.createElement('style');
    tempStyle.id = 'dynamic-print-page-style';
    document.head.appendChild(tempStyle);
  }
  tempStyle.textContent = landscape
    ? `@page { size: A4 landscape; margin: 6mm; } `
    : `@page { size: A4 portrait; margin: 10mm; } `;

  // Native Windows Print Dialog in Electron Desktop App
  // Pass the document HTML so Electron prints from a dedicated hidden window
  if (typeof window !== 'undefined' && window.mouainDesktop?.print) {
    const htmlToSend =
      documentHtml ||
      document.querySelector<HTMLElement>('#print-preview-portal .print-preview-sheet')?.innerHTML ||
      '';
    if (!htmlToSend.trim()) {
      notifyToast('تعذر فتح معاينة الطباعة لعدم وجود محتوى للطباعة.', 'info');
      return false;
    }
    void window.mouainDesktop.print({ landscape, html: htmlToSend }).then((success) => {
      if (!success) {
        notifyToast('تعذر تجهيز الطباعة. أعد فتح المعاينة وحاول مرة أخرى.', 'info');
      }
    });
    setTimeout(() => {
      tempStyle?.remove();
    }, 1500);
    return true;
  }

  const isInsideIframe = window.self !== window.top;
  const start = performance.now();

  try {
    window.print();
  } catch {
    // Blocked by iframe sandbox
  }

  const elapsed = performance.now() - start;
  setTimeout(() => {
    tempStyle?.remove();
  }, 1500);

  return !(isInsideIframe && elapsed < 50);
}

export function printDocument(options?: {
  element?: HTMLElement | null;
  title?: string;
  landscape?: boolean;
}): void {
  const title = options?.title || 'وثيقة_إدارية';
  const target =
    options?.element ??
    document.querySelector<HTMLElement>('.print-only-area') ??
    document.body;

  if (!target) return;

  const isWide = options?.landscape ?? detectWideTable(target);
  const htmlToSend = preparePrintableHtml(target, title, isWide);

  window.dispatchEvent(
    new CustomEvent<PrintPreviewPayload>('app:open-print-preview', {
      detail: {
        html: htmlToSend,
        title,
        landscape: isWide,
      },
    })
  );
}

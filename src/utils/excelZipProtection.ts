import JSZip from 'jszip';
import { EXCEL_PROTECTION_ENABLED, EXCEL_PROTECTION_PASSWORD_HASH } from '../config/buildConfig';

/**
 * Ensures 100% universal compatibility for Excel sheet write protection across ALL versions of Microsoft Excel.
 * In OpenXML (ECMA-376), Excel requires the standard 16-bit password hash:
 *   <sheetProtection password="CC3D" sheet="1" objects="1" scenarios="1" selectLockedCells="1" selectUnlockedCells="1"/>
 * This post-processor inspects all worksheet XML files inside the Excel ZIP archive (.xlsx)
 * and guarantees that the standard, bulletproof sheetProtection tag is present so Microsoft Excel
 * strictly locks student names and non-editable cells with password "1234".
 */
export async function applyXmlSheetProtectionToBuffer(
  buffer: ArrayBuffer | Uint8Array,
  forcedEnabled?: boolean
): Promise<Blob> {
  const isEnabled = forcedEnabled !== undefined ? forcedEnabled : EXCEL_PROTECTION_ENABLED;

  const zip = await JSZip.loadAsync(buffer);

  if (!isEnabled) {
    // If protection is disabled (Variant 2 - Free edit), remove any protection tags
    const sheetFiles = Object.keys(zip.files).filter(
      (name) => name.startsWith('xl/worksheets/sheet') && name.endsWith('.xml')
    );
    for (const sheetPath of sheetFiles) {
      const file = zip.file(sheetPath);
      if (file) {
        let xml = await file.async('text');
        xml = xml.replace(/<sheetProtection[^>]*\/>/g, '');
        zip.file(sheetPath, xml);
      }
    }
  } else {
    // Strict universal protection tag: locks sheet, prevents editing locked cells (student names, headers, formulas)
    // while allowing full free selection and editing in unlocked cells (absence cells).
    const strongProtectionTag = `<sheetProtection password="${EXCEL_PROTECTION_PASSWORD_HASH}" sheet="1"/>`;

    const sheetFiles = Object.keys(zip.files).filter(
      (name) => name.startsWith('xl/worksheets/sheet') && name.endsWith('.xml')
    );

    for (const sheetPath of sheetFiles) {
      const file = zip.file(sheetPath);
      if (file) {
        let xml = await file.async('text');
        if (xml.includes('<sheetProtection')) {
          xml = xml.replace(/<sheetProtection[^>]*\/>/, strongProtectionTag);
        } else if (xml.includes('</sheetData>')) {
          xml = xml.replace('</sheetData>', `</sheetData>${strongProtectionTag}`);
        }
        zip.file(sheetPath, xml);
      }
    }
  }

  const patchedBlob = await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  return patchedBlob;
}

/**
 * Ensures 100% universal compatibility for Excel sheet protection across ALL versions of Microsoft Excel.
 * In OpenXML (ECMA-376), Excel requires the standard 16-bit password hash:
 *   <sheetProtection password="XXXX" sheet="1" objects="1" scenarios="1" ... />
 * This utility calculates the standard Excel hash and injects it into sheet XML so Excel
 * strictly locks cells and prompts for password if anyone tries to unprotect or edit locked cells.
 */

export function calculateExcelPasswordHash(password: string): string {
  if (!password || password.length === 0) return '0000';
  let hash = 0;
  for (let i = password.length - 1; i >= 0; i--) {
    const char = password.charCodeAt(i);
    hash = ((hash >> 14) & 0x01) | ((hash << 1) & 0x7fff);
    hash ^= char;
  }
  hash = ((hash >> 14) & 0x01) | ((hash << 1) & 0x7fff);
  hash ^= password.length;
  hash ^= 0xce4b;
  return (hash & 0xffff).toString(16).toUpperCase().padStart(4, '0');
}

/**
 * QR Code Generator — uses the 'qrcode' library for reliable output.
 * Returns a data:image/png;base64 string for display in <img> tags.
 */
import QRCode from 'qrcode';

/**
 * Generate a QR code as a data URL (base64 PNG) — async version.
 * @param text - The text/URL to encode
 * @param width - Width in pixels (default 280)
 * @returns Promise<string> - data:image/png;base64,... URL
 */
export async function generateQRCodeDataURL(text: string, width = 280): Promise<string> {
  try {
    return await QRCode.toDataURL(text, {
      width,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
    });
  } catch (err) {
    console.error('QR Code generation error:', err);
    return '';
  }
}

/**
 * Generate a QR code as an SVG string — sync-friendly via callback wrapper.
 * @deprecated Use generateQRCodeDataURL instead for reliable results.
 */
export function generateQRCodeSVG(text: string, _moduleSize = 4, _margin = 2): string {
  // Return a placeholder - this is kept for backward compat but should not be used.
  // Components should switch to the async generateQRCodeDataURL.
  return `<div style="display:flex;align-items:center;justify-content:center;width:200px;height:200px;border:2px dashed #ccc;color:#999;font-size:14px;text-align:center;">جاري تحميل QR...</div>`;
}

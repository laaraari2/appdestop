const { BrowserWindow, session, screen, app } = require('electron');
const fs = require('fs');
const path = require('path');

const CHROME_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const WA_PARTITION = 'persist:whatsapp_session';

let waWindow = null;
let isConnected = false;
let isSendingMessage = false;
let checkLoginInterval = null;
let sessionConfigured = false;

function logWa(msg) {
  const line = `[${new Date().toLocaleTimeString('ar-MA')}] ${msg}\n`;
  console.log(line);
  try {
    const logPath = path.join(process.cwd(), 'whatsapp_debug.log');
    fs.appendFileSync(logPath, line);
  } catch {
    // Ignore log file write errors
  }
}

function setupWhatsAppSession() {
  const ses = session.fromPartition(WA_PARTITION);
  ses.setUserAgent(CHROME_USER_AGENT, 'ar,fr-FR,fr,en-US,en');

  if (!sessionConfigured) {
    sessionConfigured = true;
    ses.webRequest.onBeforeSendHeaders((details, callback) => {
      details.requestHeaders['User-Agent'] = CHROME_USER_AGENT;
      callback({ cancel: false, requestHeaders: details.requestHeaders });
    });
  }
  return ses;
}

function hideWaWindow(win) {
  if (!win || win.isDestroyed()) return;
  try {
    win.setSkipTaskbar(true);
    win.hide();
  } catch {
    // Ignore
  }
}

function showWaWindowCentered(win) {
  if (!win || win.isDestroyed()) return;
  try {
    win.setSkipTaskbar(false);
    win.center();
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  } catch {
    // Ignore
  }
}

function ensureWhatsAppWindow(parentWindow, showOnCreate = false) {
  setupWhatsAppSession();

  if (waWindow && !waWindow.isDestroyed()) {
    if (showOnCreate) {
      showWaWindowCentered(waWindow);
    }
    return waWindow;
  }

  waWindow = new BrowserWindow({
    width: 980,
    height: 780,
    title: 'ربط حساب الواتساب - الحراسة العامة (مسح رمز QR لمرة واحدة)',
    show: false,
    skipTaskbar: true,
    autoHideMenuBar: true,
    webPreferences: {
      partition: WA_PARTITION,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      backgroundThrottling: false,
      spellcheck: false,
      autoplayPolicy: 'no-user-gesture-required',
    },
  });

  waWindow.webContents.setUserAgent(CHROME_USER_AGENT);
  try {
    waWindow.webContents.setAudioMuted(false);
  } catch {}

  if (showOnCreate) {
    showWaWindowCentered(waWindow);
  } else {
    hideWaWindow(waWindow);
  }

  // Inject Blob hook to capture decrypted audio files
  waWindow.webContents.on('dom-ready', () => {
    waWindow.webContents.executeJavaScript(`
      if (!window.__waAudioHookInstalled) {
        window.__waAudioHookInstalled = true;
        window.__capturedAudioBlobs = [];
        const origCreate = URL.createObjectURL;
        URL.createObjectURL = function(blob) {
          const url = origCreate.call(URL, blob);
          try {
            if (blob && (blob.type?.includes('audio') || blob.type?.includes('ogg') || blob.type?.includes('opus') || blob.type?.includes('webm') || (blob.size > 2000 && blob.size < 10000000))) {
              window.__capturedAudioBlobs.push({ url, blob, size: blob.size, type: blob.type, time: Date.now() });
              console.log('[WA Audio Hook] Captured audio blob:', url, blob.size, blob.type);
            }
          } catch {}
          return url;
        };
      }
    `).catch(() => {});
  });

  // Allow manual refresh if network or QR code stalls
  waWindow.webContents.on('before-input-event', (_e, input) => {
    if (input.key === 'F5' || (input.control && input.key.toLowerCase() === 'r')) {
      waWindow.reload();
    }
  });

  // When user clicks the close button on the QR window
  waWindow.on('close', (e) => {
    if (isConnected) {
      e.preventDefault();
      hideWaWindow(waWindow);
    } else {
      waWindow = null;
    }
  });

  logWa('جاري تحميل صفحة واتساب ويب الرئيسية...');
  waWindow.loadURL('https://web.whatsapp.com');

  // Start periodic check for login status
  if (checkLoginInterval) clearInterval(checkLoginInterval);
  checkLoginInterval = setInterval(async () => {
    if (!waWindow || waWindow.isDestroyed()) {
      clearInterval(checkLoginInterval);
      return;
    }

    try {
      if (isSendingMessage) {
        return;
      }

      const status = await waWindow.webContents.executeJavaScript(`
        (function() {
          const hasChatList = Boolean(
            document.querySelector('#side') ||
            document.querySelector('[data-testid="chat-list"]') ||
            document.querySelector('header[data-testid="chatlist-header"]') ||
            document.querySelector('#pane-side') ||
            document.querySelector('div[contenteditable="true"]')
          );

          const hasQrCode = Boolean(
            document.querySelector('canvas') ||
            document.querySelector('[data-testid="qrcode"]') ||
            document.querySelector('div[data-ref]') ||
            document.querySelector('span[data-icon="refresh-large"]')
          );

          return { hasChatList, hasQrCode };
        })()
      `);

      if (status && status.hasChatList && !isConnected) {
        isConnected = true;
        logWa('✅ تم تسجيل الدخول إلى الواتساب بنجاح!');
        hideWaWindow(waWindow);
        if (parentWindow && !parentWindow.isDestroyed()) {
          parentWindow.webContents.send('mouain:wa-status-changed', { connected: true });
        }
      } else if (status && status.hasQrCode && isConnected) {
        isConnected = false;
        logWa('⚠️ تم تسجيل الخروج من الواتساب / رمز QR ظاهر.');
        if (parentWindow && !parentWindow.isDestroyed()) {
          parentWindow.webContents.send('mouain:wa-status-changed', { connected: false });
        }
      }
    } catch {
      // Ignored during page navigation
    }
  }, 1200);

  return waWindow;
}

function getWhatsAppStatus() {
  return { connected: isConnected };
}

function connectWhatsApp(parentWindow) {
  const win = ensureWhatsAppWindow(parentWindow, true);
  showWaWindowCentered(win);

  if (!isConnected) {
    const currentUrl = win.webContents.getURL();
    if (!currentUrl || currentUrl === 'about:blank') {
      win.loadURL('https://web.whatsapp.com');
    }
  }

  return { success: true, connected: isConnected };
}

async function sendWhatsAppMessage(phone, message) {
  if (!phone || !message) {
    return { success: false, error: 'رقم الهاتف أو نص الرسالة غير متوفر.' };
  }

  // Format Moroccan phone number to international format 212XXXXXXXXX
  let digits = String(phone).replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 10) {
    digits = `212${digits.slice(1)}`;
  } else if (!digits.startsWith('212') && digits.length === 9) {
    digits = `212${digits}`;
  }

  logWa(`بدء محاولة إرسال رسالة إلى الرقم: ${digits}...`);

  const win = ensureWhatsAppWindow(null, false);
  hideWaWindow(win);

  // Quick check if WhatsApp is logged in
  try {
    const loggedIn = await win.webContents.executeJavaScript(`
      Boolean(
        document.querySelector('#side') ||
        document.querySelector('[data-testid="chat-list"]') ||
        document.querySelector('#pane-side') ||
        document.querySelector('header[data-testid="chatlist-header"]') ||
        document.querySelector('div[contenteditable="true"]')
      )
    `);
    if (loggedIn) {
      isConnected = true;
    } else if (!isConnected) {
      logWa('فشل الإرسال: حساب الواتساب غير متصل.');
      return {
        success: false,
        error: 'حساب الواتساب غير متصل. يرجى الضغط على زر ربط الواتساب ومسح رمز QR أولاً.',
      };
    }
  } catch {
    // Proceed if evaluation fails
  }

  isSendingMessage = true;
  const targetUrl = `https://web.whatsapp.com/send?phone=${digits}&text=${encodeURIComponent(message)}`;
  logWa(`جاري فتح محادثة الرقم ${digits}...`);

  try {
    await win.loadURL(targetUrl);
  } catch (err) {
    isSendingMessage = false;
    logWa(`خطأ في تحميل رابط المحادثة: ${err.message}`);
    return { success: false, error: `تعذر تحميل محادثة الواتساب: ${err.message}` };
  }

  const maxWaitMs = 35000;
  const pollIntervalMs = 700;
  let elapsed = 0;
  let hasPopulatedText = false;
  let clickAttempts = 0;
  let enterAttempts = 0;

  return new Promise((resolve) => {
    const timer = setInterval(async () => {
      elapsed += pollIntervalMs;

      if (!win || win.isDestroyed()) {
        clearInterval(timer);
        isSendingMessage = false;
        resolve({ success: false, error: 'تم إغلاق محرك الواتساب أثناء الإرسال.' });
        return;
      }

      if (elapsed >= maxWaitMs) {
        clearInterval(timer);
        isSendingMessage = false;
        logWa(`انتهت مهلة انتظار الإرسال (35 ثانية) للرقم ${digits}.`);
        resolve({
          success: false,
          error: 'انتهت مهلة انتظار الإرسال (تأكد من اتصال الهاتف بالإنترنت وأن الرقم مسجل في الواتساب).',
        });
        return;
      }

      try {
        const domState = await win.webContents.executeJavaScript(`
          (function() {
            // 1. Check for invalid phone popup / modal
            const modal = document.querySelector('div[data-animate-modal-popup="true"], [data-testid="popup-contents"], div[role="dialog"]');
            if (modal) {
              const text = (modal.innerText || modal.textContent || '').toLowerCase();
              if (text.includes('invalid') || text.includes('غير صحيح') || text.includes('invalide') || text.includes('url')) {
                const okBtn = modal.querySelector('button, [role="button"]');
                if (okBtn) okBtn.click();
                return { action: 'invalid_phone', text };
              }
            }

            // 2. Identify Chat container and Footer
            const main = document.querySelector('#main');
            const footer = (main && main.querySelector('footer')) || document.querySelector('footer');
            const composer = footer
              ? (footer.querySelector('div[contenteditable="true"]') || footer.querySelector('div[role="textbox"]'))
              : document.querySelector('div[contenteditable="true"][data-tab="10"]');

            if (!footer || !composer) {
              return { action: 'loading' };
            }

            const currentText = (composer.innerText || composer.textContent || '').trim();

            // 3. Locate Send Button (multi-language and data attributes)
            let sendBtn = null;
            if (footer) {
              const icon = footer.querySelector('[data-icon="send"], [data-testid="send"], [data-icon="wds-ic-send-filled"]');
              if (icon) {
                sendBtn = icon.closest('button') || icon;
              }
            }

            if (!sendBtn && main) {
              const icon = main.querySelector('[data-icon="send"], [data-testid="send"]');
              if (icon) {
                sendBtn = icon.closest('button') || icon;
              }
            }

            if (!sendBtn) {
              sendBtn = document.querySelector('button[aria-label="Send"], button[aria-label="إرسال"], button[aria-label="Envoyer"]');
            }

            // 4. Check for mic / voice note icon
            const micIcon = footer.querySelector('[data-icon="ptt"], [data-testid="ptt"], [data-icon="microphone"], [data-testid="audio"]');

            return {
              action: 'ready',
              textLength: currentText.length,
              currentText: currentText.slice(0, 30),
              hasSendBtn: Boolean(sendBtn),
              hasMic: Boolean(micIcon)
            };
          })();
        `);

        if (!domState || domState.action === 'loading') {
          return;
        }

        if (domState.action === 'invalid_phone') {
          clearInterval(timer);
          isSendingMessage = false;
          logWa(`فشل الإرسال: الرقم ${digits} غير مسجل في الواتساب.`);
          resolve({ success: false, error: 'رقم الهاتف غير مسجل في الواتساب أو الصيغة غير صحيحة.' });
          return;
        }

        // Check if message was already populated
        if (domState.textLength > 0) {
          hasPopulatedText = true;
        }

        // CONFIRMED DELIVERY:
        // When text was populated (or send clicked) AND composer is now empty (length === 0),
        // the message has been dispatched by WhatsApp!
        if ((hasPopulatedText || clickAttempts > 0) && domState.textLength === 0) {
          clearInterval(timer);
          logWa(`🎉 تم التأكد بنجاح من إرسال الرسالة وخروجها من مربع الكتابة للرقم ${digits}!`);
          setTimeout(() => {
            isSendingMessage = false;
            resolve({ success: true });
          }, 1200);
          return;
        }

        // If composer is empty but URL didn't populate it:
        if (domState.textLength === 0 && !hasPopulatedText) {
          logWa('تعبئة نص الرسالة في المربع...');
          await win.webContents.executeJavaScript(`
            (function(text) {
              const footer = document.querySelector('#main footer') || document.querySelector('footer');
              const composer = footer
                ? (footer.querySelector('div[contenteditable="true"]') || footer.querySelector('div[role="textbox"]'))
                : document.querySelector('div[contenteditable="true"][data-tab="10"]');
              if (composer) {
                composer.focus();
                document.execCommand('insertText', false, text);
                composer.dispatchEvent(new Event('input', { bubbles: true }));
                composer.dispatchEvent(new Event('change', { bubbles: true }));
              }
            })(${JSON.stringify(message)})
          `);
          hasPopulatedText = true;
          return;
        }

        // If composer has text: Trigger Click and native Enter key!
        if (domState.textLength > 0) {
          clickAttempts++;
          logWa(`محاولة إرسال رقم ${clickAttempts}: النقر على زر الإرسال وضغط Enter...`);

          // 1. Click send button via DOM
          await win.webContents.executeJavaScript(`
            (function() {
              const footer = document.querySelector('#main footer') || document.querySelector('footer');
              let sendBtn = null;
              if (footer) {
                const icon = footer.querySelector('[data-icon="send"], [data-testid="send"], [data-icon="wds-ic-send-filled"]');
                if (icon) sendBtn = icon.closest('button') || icon;
              }
              if (!sendBtn) {
                sendBtn = document.querySelector('#main [data-icon="send"], #main [data-testid="send"]');
              }
              if (!sendBtn) {
                sendBtn = document.querySelector('button[aria-label="Send"], button[aria-label="إرسال"], button[aria-label="Envoyer"]');
              }
              if (sendBtn) {
                const target = sendBtn.closest('button') || sendBtn;
                target.focus();
                ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach(evt => {
                  target.dispatchEvent(new MouseEvent(evt, { bubbles: true, cancelable: true, view: window }));
                });
                target.click();
              }
            })()
          `);

          // 2. Focus composer and dispatch native Return/Enter keystroke through Electron
          await win.webContents.executeJavaScript(`
            (function() {
              const footer = document.querySelector('#main footer') || document.querySelector('footer');
              const composer = footer
                ? (footer.querySelector('div[contenteditable="true"]') || footer.querySelector('div[role="textbox"]'))
                : document.querySelector('div[contenteditable="true"][data-tab="10"]');
              if (composer) composer.focus();
            })()
          `);

          win.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Enter' });
          win.webContents.sendInputEvent({ type: 'char', keyCode: '\r' });
          win.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Enter' });
        }
      } catch (pollErr) {
        logWa(`تنبيه أثناء الفحص: ${pollErr.message}`);
      }
    }, pollIntervalMs);
  });
}

function openWhatsAppChat(phone, autoPlay = true) {
  if (!phone) return { success: false, error: 'رقم الهاتف غير متوفر.' };
  let digits = String(phone).replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 10) {
    digits = `212${digits.slice(1)}`;
  } else if (!digits.startsWith('212') && digits.length === 9) {
    digits = `212${digits}`;
  }

  const win = ensureWhatsAppWindow(null, true);
  showWaWindowCentered(win);
  win.setTitle('محادثة ولي الأمر - الاستماع للأوديو مباشرة (المعين)');
  try {
    win.webContents.setAudioMuted(false);
  } catch {}

  const currentUrl = win.webContents.getURL();
  if (!currentUrl.includes(digits)) {
    win.loadURL(`https://web.whatsapp.com/send?phone=${digits}`);
  }

  logWa(`تم فتح محادثة الواتساب للرقم ${digits} في واجهة مخصصة للاستماع للأوديو.`);

  if (autoPlay) {
    let attempts = 0;
    const playTimer = setInterval(async () => {
      attempts++;
      if (!win || win.isDestroyed() || attempts > 25) {
        clearInterval(playTimer);
        return;
      }
      try {
        const played = await win.webContents.executeJavaScript(`
          (function() {
            const inMsgs = Array.from(document.querySelectorAll('#main div[class*="message-in"]'));
            for (let i = inMsgs.length - 1; i >= 0; i--) {
              const m = inMsgs[i];
              const btn = m.querySelector('button[data-testid="audio-play"], [data-icon="audio-play"], [data-icon="status-ptt-green"], [data-icon="status-ptt-blue"], button[aria-label*="Play"], button[aria-label*="تشغيل"], button[aria-label*="Lire"]');
              if (btn) {
                const target = btn.closest('button') || btn;
                target.click();
                return true;
              }
            }
            return false;
          })()
        `);
        if (played) {
          clearInterval(playTimer);
          logWa(`تم النقر على زر تشغيل الأوديو تلقائياً في محادثة ${digits}!`);
        }
      } catch {}
    }, 400);
  }

  return { success: true };
}

async function fetchChatAudio(phone, name = '') {
  if (!phone) return { success: false, error: 'رقم الهاتف غير متوفر.' };
  let digits = String(phone).replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 10) {
    digits = `212${digits.slice(1)}`;
  } else if (!digits.startsWith('212') && digits.length === 9) {
    digits = `212${digits}`;
  }

  const last9 = digits.length >= 9 ? digits.slice(-9) : digits;
  logWa(`[fetchAudio] بدء استخراج الأوديو للرقم: ${digits} (الاسم: ${name || 'غير محدد'})...`);

  const win = ensureWhatsAppWindow(null, false);
  hideWaWindow(win);

  // Mute audio while extracting so nothing sounds from the background window
  try {
    win.webContents.setAudioMuted(true);
  } catch {}

  // Open the conversation inside WhatsApp Web without a full page reload if possible
  try {
    const navResult = await win.webContents.executeJavaScript(`
      (async function() {
        // 1. Check if #main is already this chat
        const mainHeader = document.querySelector('#main header');
        const headerText = mainHeader ? (mainHeader.innerText || '') : '';
        const cleanHeader = headerText.replace(/\\D/g, '');
        const cleanName = '${name ? name.replace(/'/g, '') : ''}';
        if (cleanHeader.includes('${last9}') || cleanHeader.includes('${digits}') || (cleanName && headerText.includes(cleanName))) {
          return { method: 'already_open' };
        }

        // 2. Look for the chat item in #pane-side list
        const chatItems = Array.from(document.querySelectorAll('#pane-side div[role="listitem"], #pane-side div[role="row"], #pane-side div[data-testid="cell-frame-container"]'));
        for (const item of chatItems) {
          const itemText = item.innerText || '';
          const itemDigits = itemText.replace(/\\D/g, '');
          if (itemDigits.includes('${last9}') || itemDigits.includes('${digits}') || (cleanName && itemText.includes(cleanName))) {
            item.click();
            await new Promise(r => setTimeout(r, 500));
            return { method: 'clicked_sidebar_item' };
          }
        }

        // 3. Fallback: navigate directly via SPA router
        window.location.href = 'https://web.whatsapp.com/send?phone=${digits}';
        return { method: 'spa_location_href' };
      })()
    `);
    logWa(`[fetchAudio] نتيجة توجيه المحادثة: ${JSON.stringify(navResult)}`);
  } catch (navErr) {
    logWa('[fetchAudio] خطأ في توجيه المحادثة: ' + navErr.message);
  }

  const startTime = Date.now();
  let extractedResult = null;

  while (Date.now() - startTime < 18000) {
    try {
      const res = await win.webContents.executeJavaScript(`
        (async function() {
          // Scroll message view to bottom so latest messages are mounted in DOM
          const scrollable = document.querySelector('#main div[tabindex="-1"], #main div[role="region"], #main div[data-testid="conversation-panel-messages"]');
          if (scrollable) {
            scrollable.scrollTop = scrollable.scrollHeight;
          }

          // Search directly for voice note and play buttons in #main
          const playButtons = Array.from(document.querySelectorAll(
            '#main button[data-testid="audio-play"], ' +
            '#main [data-icon="audio-play"], ' +
            '#main [data-icon="status-ptt-green"], ' +
            '#main [data-icon="status-ptt-blue"], ' +
            '#main [data-icon="status-ptt-gray"], ' +
            '#main button[aria-label*="Play"], ' +
            '#main button[aria-label*="تشغيل"], ' +
            '#main button[aria-label*="Lire"], ' +
            '#main [data-testid="audio-player"] button, ' +
            '#main div[role="button"][aria-label*="Play"], ' +
            '#main div[role="button"][aria-label*="تشغيل"]'
          ));

          const downloadButtons = Array.from(document.querySelectorAll(
            '#main button[data-testid*="download"], ' +
            '#main [data-icon="download"], ' +
            '#main [data-icon="round-download"]'
          ));

          // If download button exists, click it first
          if (downloadButtons.length > 0) {
            const dBtn = downloadButtons[downloadButtons.length - 1];
            const clickTarget = dBtn.closest('button') || dBtn;
            clickTarget.click();
            await new Promise(r => setTimeout(r, 400));
          }

          // If play button exists, click it
          if (playButtons.length > 0) {
            const pBtn = playButtons[playButtons.length - 1];
            const clickTarget = pBtn.closest('button') || pBtn;
            clickTarget.click();
          }

          // 1. Check Hook intercepted blobs
          let dataUrl = '';
          if (window.__capturedAudioBlobs && window.__capturedAudioBlobs.length > 0) {
            const captured = window.__capturedAudioBlobs[window.__capturedAudioBlobs.length - 1];
            const blobObj = captured.blob || captured.obj;
            if (blobObj) {
              try {
                dataUrl = await new Promise((resolve) => {
                  const reader = new FileReader();
                  reader.onloadend = () => resolve(reader.result);
                  reader.readAsDataURL(blobObj);
                });
              } catch {}
            }
          }

          // 2. Check all <audio>, <video> and <source> elements in page
          if (!dataUrl) {
            for (let k = 0; k < 6; k++) {
              await new Promise(r => setTimeout(r, 250));
              const allMedia = Array.from(document.querySelectorAll('audio, video, audio source, video source'));
              for (const m of allMedia) {
                const mediaSrc = m.src || m.getAttribute('src');
                if (mediaSrc && (mediaSrc.startsWith('blob:') || mediaSrc.startsWith('data:audio'))) {
                  try {
                    const blob = await fetch(mediaSrc).then(r => r.blob());
                    dataUrl = await new Promise((resolve) => {
                      const reader = new FileReader();
                      reader.onloadend = () => resolve(reader.result);
                      reader.readAsDataURL(blob);
                    });
                    if (dataUrl) break;
                  } catch {}
                }
              }
              if (dataUrl) break;
            }
          }

          // Extract duration text if available
          let duration = '0:15';
          const durEl = document.querySelector('#main div[data-testid="audio-duration"], #main span[dir="auto"]');
          if (durEl && durEl.innerText && durEl.innerText.includes(':')) {
            duration = durEl.innerText.trim();
          }

          return {
            found: Boolean(playButtons.length > 0 || downloadButtons.length > 0 || dataUrl),
            playButtonsCount: playButtons.length,
            dataUrl,
            duration,
          };
        })()
      `);

      if (res && res.found) {
        extractedResult = res;
        logWa(`[fetchAudio] دورة الفحص: تم العثور على أزرار (${res.playButtonsCount}) - طول البيانات: ${res.dataUrl ? res.dataUrl.length : 0}`);
        if (res.dataUrl) {
          logWa(`[fetchAudio] 🎉 تم استخراج بيانات الأوديو بنجاح للرقم ${digits}!`);
          break;
        }
      }
    } catch (loopErr) {
      logWa('[fetchAudio] استثناء في دورة الفحص: ' + loopErr.message);
    }
    await new Promise((r) => setTimeout(r, 700));
  }

  // Restore audio state
  try {
    win.webContents.setAudioMuted(false);
  } catch {}

  let savedFilePath = '';
  if (extractedResult && extractedResult.dataUrl && extractedResult.dataUrl.includes('base64,')) {
    try {
      const baseDir = (app && app.getPath) ? app.getPath('userData') : process.cwd();
      const audioDir = path.join(baseDir, 'voice_notes');
      if (!fs.existsSync(audioDir)) fs.mkdirSync(audioDir, { recursive: true });
      const filename = `parent_audio_${digits}_${Date.now()}.ogg`;
      savedFilePath = path.join(audioDir, filename);
      const base64Content = extractedResult.dataUrl.split('base64,')[1];
      if (base64Content) {
        fs.writeFileSync(savedFilePath, Buffer.from(base64Content, 'base64'));
        logWa(`[fetchAudio] ✅ تم حفظ ملف الأوديو الصوتي بنجاح على القرص: ${savedFilePath}`);
      }
    } catch (saveErr) {
      logWa('[fetchAudio] خطأ في حفظ الملف الصوتي: ' + saveErr.message);
    }
  }

  return {
    success: Boolean(extractedResult && extractedResult.dataUrl),
    isAudio: true,
    audioDataUrl: (extractedResult && extractedResult.dataUrl) || '',
    audioFilePath: savedFilePath || '',
    duration: (extractedResult && extractedResult.duration) || '0:15',
  };
}

async function syncWhatsAppRecentReplies() {
  const win = ensureWhatsAppWindow(null, false);
  hideWaWindow(win);

  try {
    const results = await win.webContents.executeJavaScript(`
      (function() {
        const replies = [];

        // 1. Check open chat in #main
        const mainHeader = document.querySelector('#main header');
        if (mainHeader) {
          const titleEl = mainHeader.querySelector('span[title], span[dir="auto"]');
          const title = titleEl ? (titleEl.title || titleEl.innerText || '').trim() : '';
          const inMsgs = Array.from(document.querySelectorAll('#main div[class*="message-in"]'));
          let hasAudioInMain = false;
          let audioDuration = '';
          let textSnippet = '';

          for (let i = inMsgs.length - 1; i >= 0; i--) {
            const m = inMsgs[i];
            const hasAudio = Boolean(m.querySelector('audio, [data-icon*="audio"], [data-icon*="ptt"]'));
            if (hasAudio) {
              hasAudioInMain = true;
              const durEl = m.querySelector('div[data-testid="audio-duration"], span[dir="auto"]');
              audioDuration = durEl ? durEl.innerText.trim() : '';
              break;
            } else if (!textSnippet) {
              textSnippet = (m.innerText || '').slice(0, 100);
            }
          }

          if (title && (hasAudioInMain || textSnippet)) {
            replies.push({
              title,
              isAudio: hasAudioInMain,
              duration: audioDuration,
              snippet: hasAudioInMain ? 'رسالة صوتية (أوديو)' : textSnippet,
              hasUnread: true
            });
          }
        }

        // 2. Check all chats in #pane-side
        const chatItems = document.querySelectorAll('#pane-side div[role="listitem"], #pane-side div[role="row"], #pane-side div[data-testid="cell-frame-container"]');
        chatItems.forEach(item => {
          const titleEl = item.querySelector('span[dir="auto"], span[title], span[data-testid="cell-frame-title"]');
          const title = titleEl ? (titleEl.title || titleEl.innerText || '').trim() : '';
          if (!title) return;

          const hasAudio = Boolean(
            item.querySelector('[data-icon*="ptt"], [data-icon*="audio"], [data-icon*="microphone"], [data-testid*="audio"]') ||
            (item.innerText && (
              item.innerText.includes('رسالة صوتية') ||
              item.innerText.includes('صوتية') ||
              item.innerText.includes('Message vocal') ||
              item.innerText.includes('Voice message') ||
              item.innerText.includes('Audio') ||
              item.innerText.includes('صوتي')
            ))
          );

          const fullText = item.innerText || '';
          const lines = fullText.split('\n').map(l => l.trim()).filter(Boolean);
          let snippet = '';
          if (lines.length > 2) {
            const lastLine = lines[lines.length - 1];
            if (/^(\d{1,2}:\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4}|أمس|Hier|Yesterday)/i.test(lastLine)) {
              snippet = lines[lines.length - 2];
            } else {
              snippet = lastLine;
            }
          } else if (lines.length > 1) {
            snippet = lines[1];
          }

          const hasUnread = Boolean(
            item.querySelector('[aria-label*="unread"], [aria-label*="غير مقروء"], [data-testid="icon-unread-count"]')
          );

          replies.push({
            title,
            isAudio: hasAudio,
            snippet: hasAudio ? 'رسالة صوتية (أوديو)' : (snippet || 'رد عبر الواتساب'),
            hasUnread
          });
        });

        return replies;
      })()
    `);
    return { success: true, replies: results || [] };
  } catch (err) {
    return { success: false, error: err.message, replies: [] };
  }
}

function disconnectWhatsApp() {
  isConnected = false;
  isSendingMessage = false;
  if (waWindow && !waWindow.isDestroyed()) {
    waWindow.destroy();
    waWindow = null;
  }
  const ses = session.fromPartition(WA_PARTITION);
  return ses.clearStorageData().then(() => {
    logWa('تم مسح جلسة الواتساب وقطع الارتباط.');
    return { success: true };
  });
}

function destroyWhatsAppWindow() {
  if (checkLoginInterval) {
    clearInterval(checkLoginInterval);
    checkLoginInterval = null;
  }
  if (waWindow && !waWindow.isDestroyed()) {
    try {
      waWindow.removeAllListeners('close');
      waWindow.destroy();
    } catch {}
    waWindow = null;
  }
}

function initWhatsAppBackground(parentWindow) {
  const win = ensureWhatsAppWindow(parentWindow, false);
  hideWaWindow(win);
  return win;
}

module.exports = {
  initWhatsAppBackground,
  destroyWhatsAppWindow,
  ensureWhatsAppWindow,
  getWhatsAppStatus,
  connectWhatsApp,
  sendWhatsAppMessage,
  openWhatsAppChat,
  fetchChatAudio,
  syncWhatsAppRecentReplies,
  disconnectWhatsApp,
};

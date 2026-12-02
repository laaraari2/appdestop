const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('mouainDesktop', {
  isElectron: true,
  getStore: (lang) => ipcRenderer.invoke('mouain:get-store', lang),
  switchLanguage: (lang) => ipcRenderer.invoke('mouain:switch-language', lang),
  getItem: (key) => ipcRenderer.invoke('mouain:get-item', key),
  setItem: (key, value) => ipcRenderer.invoke('mouain:set-item', key, value),
  saveAll: (data, lang) => ipcRenderer.invoke('mouain:save-all', data, lang),
  getPaths: () => ipcRenderer.invoke('mouain:get-paths'),
  openDataFolder: () => ipcRenderer.invoke('mouain:open-data-folder'),
  createBackup: (label) => ipcRenderer.invoke('mouain:create-backup', label),
  listBackups: () => ipcRenderer.invoke('mouain:list-backups'),
  restoreBackup: (fileName) => ipcRenderer.invoke('mouain:restore-backup', fileName),
  getSystemInfo: () => ipcRenderer.invoke('mouain:get-system-info'),
  getLicenseStatus: () => ipcRenderer.invoke('mouain:get-license-status'),
  getHardwareId: () => ipcRenderer.invoke('mouain:get-hardware-id'),
  copyHardwareId: () => ipcRenderer.invoke('mouain:copy-hardware-id'),
  activateByCode: (code) => ipcRenderer.invoke('mouain:activate-by-code', code),
  importLicense: () => ipcRenderer.invoke('mouain:import-license'),
  importRenewal: () => ipcRenderer.invoke('mouain:import-renewal'),
  print: (options) => ipcRenderer.invoke('mouain:print', options),       // options.html, options.landscape
  printSilent: (options) => ipcRenderer.invoke('mouain:print-silent', options),
  getPrinters: () => ipcRenderer.invoke('mouain:get-printers'),
  previewAndPrint: (options) => ipcRenderer.invoke('mouain:preview-and-print', options),
  printToPdf: (options) => ipcRenderer.invoke('mouain:print-to-pdf', options), // options.html, options.title, options.landscape
  sqliteGetSchoolSettings: (lang) => ipcRenderer.invoke('mouain:sqlite-get-school-settings', lang),
  sqliteSaveSchoolSettings: (info, lang) => ipcRenderer.invoke('mouain:sqlite-save-school-settings', info, lang),
  sqliteGetStats: () => ipcRenderer.invoke('mouain:sqlite-get-stats'),
  sqliteBackup: (targetPath) => ipcRenderer.invoke('mouain:sqlite-backup', targetPath),
  waConnect: () => ipcRenderer.invoke('mouain:wa-connect'),
  waGetStatus: () => ipcRenderer.invoke('mouain:wa-status'),
  waSendMessage: (options) => ipcRenderer.invoke('mouain:wa-send-message', options),
  waOpenChat: (phone) => ipcRenderer.invoke('mouain:wa-open-chat', phone),
  waFetchAudio: (phone, name) => ipcRenderer.invoke('mouain:wa-fetch-audio', phone, name),
  waOpenAudioFolder: (filePath) => ipcRenderer.invoke('mouain:wa-open-audio-folder', filePath),
  waSyncReplies: () => ipcRenderer.invoke('mouain:wa-sync-replies'),
  waDisconnect: () => ipcRenderer.invoke('mouain:wa-disconnect'),
  lanGetConfig: () => ipcRenderer.invoke('mouain:lan-get-config'),
  lanSetConfig: (config) => ipcRenderer.invoke('mouain:lan-set-config', config),
  lanTestConnection: (host, port) => ipcRenderer.invoke('mouain:lan-test-connection', host, port),
  onLanStoreUpdated: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('mouain:lan-store-updated', handler);
    return () => ipcRenderer.removeListener('mouain:lan-store-updated', handler);
  },
  onScanReceived: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('mouain:scan-received', handler);
    return () => ipcRenderer.removeListener('mouain:scan-received', handler);
  },
});

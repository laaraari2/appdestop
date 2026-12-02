const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('licenseManager', {
  getDashboard: () => ipcRenderer.invoke('license-manager:get-dashboard'),
  generateProductKey: (input) => ipcRenderer.invoke('license-manager:generate-product-key', input),
  createLicense: (details) => ipcRenderer.invoke('license-manager:create-license', details),
  createRenewal: (details) => ipcRenderer.invoke('license-manager:create-renewal', details),
  setLicenseStatus: (details) => ipcRenderer.invoke('license-manager:set-status', details),
  exportPublicKey: (purpose) => ipcRenderer.invoke('license-manager:export-public-key', purpose),
  exportKeyBackup: (details) => ipcRenderer.invoke('license-manager:export-key-backup', details),
  restoreKeyBackup: (details) => ipcRenderer.invoke('license-manager:restore-key-backup', details),
  createDatabaseBackup: (passphrase) =>
    ipcRenderer.invoke('license-manager:backup-database', passphrase),
  restoreDatabaseBackup: (details) =>
    ipcRenderer.invoke('license-manager:restore-database', details),
  exportCustomersCsv: () => ipcRenderer.invoke('license-manager:export-customers-csv'),
});

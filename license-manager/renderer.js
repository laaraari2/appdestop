const api = window.licenseManager;
const planNames = { trial: 'تجريبي', monthly: 'شهري', annual: 'سنوي', lifetime: 'دائم' };
const statusNames = { active: 'نشط', suspended: 'موقوف', cancelled: 'ملغى' };
let dashboard = { customers: [], licenses: [], events: [], publicKeys: {} };
let toastTimer;

function showToast(message, isError = false) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.toggle('error', isError);
  toast.classList.remove('hidden');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.add('hidden'), 5000);
}

function formatDate(value) {
  if (!value) return 'دائم';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('ar-MA').format(date);
}

function getLicenseStatus(license) {
  if (license.status !== 'active') return license.status;
  if (!license.expires_at) return 'active';
  const remaining = new Date(license.expires_at).getTime() - Date.now();
  if (remaining <= 0) return 'expired';
  if (remaining <= 30 * 24 * 60 * 60 * 1000) return 'expiring';
  return 'active';
}

function statusLabel(status) {
  if (status === 'expired') return 'منتهٍ';
  if (status === 'expiring') return 'ينتهي قريباً';
  return statusNames[status] || status;
}

function renderTable() {
  const query = document.getElementById('searchInput').value.trim().toLocaleLowerCase();
  const filter = document.getElementById('statusFilter').value;
  const rows = dashboard.licenses.filter((license) => {
    const status = getLicenseStatus(license);
    const matchesQuery =
      !query ||
      `${license.institution} ${license.responsible} ${license.device_id} ${license.license_id}`
        .toLocaleLowerCase()
        .includes(query);
    const expiringDays = filter.startsWith('expiring-') ? Number(filter.slice(9)) : 0;
    const remaining = license.expires_at
      ? new Date(license.expires_at).getTime() - Date.now()
      : Number.POSITIVE_INFINITY;
    const matchesFilter =
      filter === 'all' ||
      status === filter ||
      (expiringDays > 0 &&
        license.status === 'active' &&
        remaining > 0 &&
        remaining <= expiringDays * 24 * 60 * 60 * 1000);
    return matchesQuery && matchesFilter;
  });
  const tbody = document.getElementById('licenseRows');
  tbody.replaceChildren();

  for (const license of rows) {
    const status = getLicenseStatus(license);
    const tr = document.createElement('tr');
    const values = [
      [license.institution, license.responsible],
      [license.license_id, license.device_id],
      [planNames[license.plan] || license.plan, `الأجهزة: ${license.max_devices} · التجديدات: ${license.renewal_sequence}`],
      [formatDate(license.expires_at), license.last_renewed_at ? `آخر تجديد: ${formatDate(license.last_renewed_at)}` : ''],
      [statusLabel(status), ''],
    ];

    for (let index = 0; index < values.length; index++) {
      const td = document.createElement('td');
      const primary = document.createElement('span');
      primary.textContent = values[index][0] || '—';
      if (index === 1) primary.className = 'ltr';
      if (index === 4) primary.className = `status status-${status}`;
      td.append(primary);
      if (values[index][1]) {
        const secondary = document.createElement('span');
        secondary.className = `subtext${index === 1 ? ' ltr' : ''}`;
        secondary.textContent = values[index][1];
        td.append(secondary);
      }
      tr.append(td);
    }

    const actions = document.createElement('td');
    const actionGroup = document.createElement('div');
    actionGroup.className = 'row-actions';
    const addAction = (label, action, value, style = 'button-muted') => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `button button-small ${style}`;
      button.textContent = label;
      button.dataset[action] = value;
      actionGroup.append(button);
    };
    if (license.status === 'active' && !['lifetime', 'trial'].includes(license.plan)) {
      addAction('+ يوم', 'renew', license.license_id);
      addAction('+ شهر', 'renew-month', license.license_id);
      addAction('+ سنة', 'renew-year', license.license_id);
    }
    if (license.status === 'active') {
      addAction('إيقاف', 'status-suspend', license.license_id, 'button-danger');
      addAction('إلغاء', 'status-cancel', license.license_id, 'button-danger');
    } else {
      addAction('إعادة تفعيل', 'status-active', license.license_id, 'button-primary');
    }
    actions.append(actionGroup);
    tr.append(actions);
    tbody.append(tr);
  }
}

function renderDashboard() {
  document.getElementById('customerCount').textContent = String(dashboard.customers.length);
  document.getElementById('activeCount').textContent = String(
    dashboard.licenses.filter((license) => getLicenseStatus(license) === 'active').length
  );
  document.getElementById('expiringCount').textContent = String(
    dashboard.licenses.filter((license) => getLicenseStatus(license) === 'expiring').length
  );
  document.getElementById('eventCount').textContent = String(dashboard.events.length);
  document.getElementById('licensePublicKey').textContent = dashboard.publicKeys.license || 'غير متاح';
  document.getElementById('updatePublicKey').textContent = dashboard.publicKeys.update || 'غير متاح';
  const keyError = Object.values(dashboard.keyErrors || {}).filter(Boolean)[0];
  document.getElementById('securityStatus').textContent = keyError
    ? 'استعادة المفتاح مطلوبة'
    : dashboard.safeStorageAvailable
      ? 'تخزين DPAPI مشفر'
      : 'التشفير غير متاح';
  document.getElementById('securityStatus').classList.toggle(
    'error',
    !dashboard.safeStorageAvailable || Boolean(keyError)
  );

  const eventList = document.getElementById('eventList');
  eventList.replaceChildren();
  for (const event of dashboard.events.slice(0, 8)) {
    const li = document.createElement('li');
    const eventDate = formatDate(event.created_at);
    const details = JSON.parse(event.details_json || '{}');
    const summary =
      details.plan && planNames[details.plan]
        ? `${event.event_type} · ${planNames[details.plan]}`
        : event.event_type;
    li.textContent = `${eventDate} — ${summary}`;
    eventList.append(li);
  }
  renderTable();
}

async function refreshDashboard() {
  dashboard = await api.getDashboard();
  renderDashboard();
}

async function runAction(action, successMessage) {
  try {
    const result = await action();
    if (result?.canceled) return;
    showToast(successMessage);
    await refreshDashboard();
  } catch (error) {
    showToast(error instanceof Error ? error.message : String(error), true);
  }
}

document.getElementById('planSelect').addEventListener('change', (event) => {
  document.getElementById('trialDurationField').classList.toggle('hidden', event.target.value !== 'trial');
});

document.getElementById('sourceSelect').addEventListener('change', (event) => {
  document.getElementById('migrationReasonField').classList.toggle('hidden', event.target.value !== 'legacy');
});

document.getElementById('licenseForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const details = {
    institution: form.get('institution'),
    responsible: form.get('responsible'),
    contact: form.get('contact'),
    deviceId: form.get('deviceId'),
    deviceLabel: '',
    plan: form.get('plan'),
    durationDays: Number(form.get('durationDays')),
    startsAt: form.get('startsAt'),
    maxDevices: Number(form.get('maxDevices')),
    source: form.get('source'),
    migrationReason: form.get('migrationReason'),
  };
  void runAction(() => api.createLicense(details), 'تم إصدار ملف الترخيص وتسجيل العملية.');
});

document.getElementById('licenseRows').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const licenseId =
    button.dataset.renew ||
    button.dataset.renewMonth ||
    button.dataset.renewYear ||
    button.dataset.statusSuspend ||
    button.dataset.statusCancel ||
    button.dataset.statusActive;
  if (!licenseId) return;

  if (button.dataset.renew || button.dataset.renewMonth || button.dataset.renewYear) {
    const extension = button.dataset.renew
      ? { unit: 'day', amount: 1 }
      : button.dataset.renewMonth
        ? { unit: 'month', amount: 1 }
        : { unit: 'year', amount: 1 };
    const label = extension.unit === 'day' ? 'يوماً' : extension.unit === 'month' ? 'شهراً' : 'سنة';
    void runAction(
      () => api.createRenewal({ licenseId, extension }),
      `تم إصدار تجديد لمدة ${label} وتسجيل تسلسله.`
    );
    return;
  }

  const status = button.dataset.statusSuspend
    ? 'suspended'
    : button.dataset.statusCancel
      ? 'cancelled'
      : 'active';
  if (status === 'cancelled' && !window.confirm('هل تريد إلغاء هذا الترخيص؟')) return;
  void runAction(() => api.setLicenseStatus({ licenseId, status }), 'تم تحديث حالة الترخيص.');
});

document.getElementById('searchInput').addEventListener('input', renderTable);
document.getElementById('statusFilter').addEventListener('change', renderTable);

document.querySelectorAll('[data-export-public]').forEach((button) => {
  button.addEventListener('click', () => {
    void runAction(
      () => api.exportPublicKey(button.dataset.exportPublic),
      'تم تصدير المفتاح العام فقط.'
    );
  });
});

document.getElementById('exportKeyBackup').addEventListener('click', () => {
  const purpose = document.getElementById('keyPurpose').value;
  const passphrase = document.getElementById('keyPassphrase').value;
  void runAction(
    () => api.exportKeyBackup({ purpose, passphrase }),
    'تم إنشاء نسخة احتياطية مشفرة للمفتاح.'
  );
});

document.getElementById('restoreKeyBackup').addEventListener('click', () => {
  const purpose = document.getElementById('keyPurpose').value;
  const passphrase = document.getElementById('keyPassphrase').value;
  if (
    !window.confirm(
      'قد تُستبدل مفاتيح التهيئة غير المستخدمة. يُرفض الاستبدال إذا كانت النسخة لا تطابق التراخيص المسجلة. متابعة؟'
    )
  ) return;
  void runAction(
    () => api.restoreKeyBackup({ purpose, passphrase }),
    'تم استعادة المفتاح والتحقق من تطابق زوج التوقيع.'
  );
});

document.getElementById('backupDatabase').addEventListener('click', () => {
  const passphrase = document.getElementById('databasePassphrase').value;
  void runAction(
    () => api.createDatabaseBackup(passphrase),
    'تم إنشاء نسخة قاعدة بيانات مشفرة.'
  );
});

document.getElementById('restoreDatabase').addEventListener('click', () => {
  const passphrase = document.getElementById('databasePassphrase').value;
  if (!window.confirm('سيتم استبدال قاعدة مدير التراخيص فقط بعد فحصها، مع حفظ نسخة تلقائية من الحالية. متابعة؟')) {
    return;
  }
  void runAction(
    () => api.restoreDatabaseBackup(passphrase),
    'تم استعادة قاعدة المدير، وحُفظت نسخة تلقائية من القاعدة السابقة.'
  );
});

document.getElementById('exportCustomers').addEventListener('click', () => {
  void runAction(() => api.exportCustomersCsv(), 'تم تصدير بيانات العملاء والتراخيص بصيغة CSV.');
});

// Quick Activation Code Generator
const btnGenerateQuickCode = document.getElementById('btnGenerateQuickCode');
const btnCopyQuickCode = document.getElementById('btnCopyQuickCode');
const quickCodeResultBox = document.getElementById('quickCodeResultBox');
const quickGeneratedCode = document.getElementById('quickGeneratedCode');
const quickPlanDesc = document.getElementById('quickPlanDesc');

if (btnGenerateQuickCode) {
  btnGenerateQuickCode.addEventListener('click', async () => {
    try {
      const planCode = document.getElementById('quickPlanSelect').value;
      const institution = document.getElementById('quickInstitutionInput').value.trim();
      const res = await api.generateProductKey({ planCode, institution });
      if (res.success) {
        quickGeneratedCode.textContent = res.key;
        quickPlanDesc.textContent = `الباقة: ${res.plan.nameAr} · الصلاحية: ${res.plan.durationDays} يوم · المؤسسة: ${res.institution || 'غير محدد'}`;
        quickCodeResultBox.style.display = 'block';
        showToast('تم توليد كود التفعيل بنجاح!');
        void refreshDashboard();
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err), true);
    }
  });
}

if (btnCopyQuickCode) {
  btnCopyQuickCode.addEventListener('click', async () => {
    const text = quickGeneratedCode.textContent.trim();
    if (text) {
      await navigator.clipboard.writeText(text);
      btnCopyQuickCode.textContent = '✅ تم النسخ للحافظة!';
      setTimeout(() => {
        btnCopyQuickCode.textContent = '📋 نسخ الكود للواتساب';
      }, 2000);
      showToast('تم نسخ الكود للحافظة، يمكنك لصقه وإرساله للعميل.');
    }
  });
}

refreshDashboard().catch((error) => {
  showToast(error instanceof Error ? error.message : String(error), true);
});

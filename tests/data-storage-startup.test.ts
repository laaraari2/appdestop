import assert from 'node:assert/strict';
import {
  bootstrapAfterPersistentStore,
  savePersistentItem,
} from '../src/services/dataStorageService';

const diskStore: Record<string, unknown> = {
  schoolInfo: { institution: 'Existing institution' },
  students: [{ id: 'existing-student' }],
  mouain_license_state_v1: { licenseCode: 'legacy-license' },
};
const localValues = new Map<string, string>();

const storage = {
  getItem: (key: string) => localValues.get(key) ?? null,
  setItem: (key: string, value: string) => localValues.set(key, value),
  removeItem: (key: string) => localValues.delete(key),
  clear: () => localValues.clear(),
  key: (index: number) => Array.from(localValues.keys())[index] ?? null,
  get length() {
    return localValues.size;
  },
};

const desktopBridge = {
  isElectron: true,
  getStore: async () => structuredClone(diskStore),
  saveAll: async (values: Record<string, unknown>) => {
    Object.assign(diskStore, values);
    return true;
  },
};

Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
Object.defineProperty(globalThis, 'window', {
  configurable: true,
  value: {
    setTimeout,
    clearTimeout,
    mouainDesktop: desktopBridge,
  },
});

let appStarted = false;
await bootstrapAfterPersistentStore(
  { schoolInfo: 'schoolInfo', students: 'students' },
  () => {
    appStarted = true;
    savePersistentItem('schoolInfo', JSON.parse(localValues.get('schoolInfo')!));
    savePersistentItem('students', JSON.parse(localValues.get('students')!));
    savePersistentItem(
      'mouain_license_state_v1',
      JSON.parse(localValues.get('mouain_license_state_v1')!)
    );
  }
);

assert.equal(appStarted, true);
await new Promise((resolve) => setTimeout(resolve, 450));
assert.deepEqual(diskStore.schoolInfo, { institution: 'Existing institution' });
assert.deepEqual(diskStore.students, [{ id: 'existing-student' }]);
assert.deepEqual(diskStore.mouain_license_state_v1, { licenseCode: 'legacy-license' });

desktopBridge.getStore = async () => {
  throw new Error('simulated unavailable store');
};
let renderedAfterReadFailure = false;
await assert.rejects(
  bootstrapAfterPersistentStore({ schoolInfo: 'schoolInfo' }, () => {
    renderedAfterReadFailure = true;
  })
);
assert.equal(renderedAfterReadFailure, false);

console.log('Passed: persisted data survives startup; failed reads prevent app rendering.');

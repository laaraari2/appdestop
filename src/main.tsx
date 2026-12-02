import { createRoot } from 'react-dom/client';
import App, { STORAGE_KEYS } from './App.tsx';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext';
import { bootstrapAfterPersistentStore } from './services/dataStorageService';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Application root element was not found.');
}

function AppContainer() {
  const { language } = useLanguage();
  return <App key={language} />;
}

const root = createRoot(rootElement);
void bootstrapAfterPersistentStore(STORAGE_KEYS, () =>
  root.render(
    <ErrorBoundary fallbackTitle="حدث خطأ غير متوقع في التطبيق">
      <LanguageProvider>
        <AppContainer />
      </LanguageProvider>
    </ErrorBoundary>
  )
).catch((error: unknown) => {
  console.error('Application startup stopped to protect stored data:', error);
  root.render(
    <div
      dir="rtl"
      className="min-h-screen flex items-center justify-center bg-slate-100 p-6 text-slate-900"
      role="alert"
    >
      <div className="max-w-xl rounded border border-red-300 bg-white p-6 shadow">
        <h1 className="mb-3 text-lg font-extrabold text-red-800">تعذر تحميل بيانات التطبيق بأمان</h1>
        <p className="text-sm leading-7">
          لم يبدأ التطبيق لأن بيانات المؤسسة لم تُحمّل من التخزين. لم تتم متابعة التشغيل لتجنب حفظ
          بيانات افتراضية فوق البيانات الموجودة. احتفظ بنسخة مجلد البيانات واتصل بالدعم الفني.
        </p>
      </div>
    </div>
  );
});

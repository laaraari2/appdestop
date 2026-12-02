import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle, RefreshCw, X } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  public handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-xl shadow-2xl border-2 border-red-500 max-w-lg w-full p-5 space-y-4 text-right">
            <div className="flex items-center gap-3 border-b pb-3 text-red-600">
              <AlertCircle className="w-8 h-8 shrink-0" />
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  {this.props.fallbackTitle || 'حدث خطأ غير متوقع أثناء عرض الصفحة'}
                </h3>
                <p className="text-xs text-red-700">
                  تم إيقاف الانهيار وحماية التطبيق بنجاح
                </p>
              </div>
            </div>

            <div className="bg-slate-100 p-3 rounded-lg border border-slate-300 max-h-40 overflow-y-auto text-left font-mono text-xs text-red-900">
              <strong className="block mb-1 text-slate-700 font-sans text-right">تفاصيل الخطأ:</strong>
              {this.state.error?.message || 'Unknown error'}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t">
              <button
                type="button"
                onClick={this.handleReset}
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 cursor-pointer shadow"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>إعادة المحاولة / إغلاق النافذة</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

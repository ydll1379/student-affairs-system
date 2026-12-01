import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  detail: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      detail: '',
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || '应用出现意外异常';
    let detail = '';

    try {
      const parsed = JSON.parse(error.message) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (parsed && parsed.error) {
        readable = '数据同步或权限校验异常';
        detail = `${parsed.operationType ?? 'operation'} · ${parsed.path ?? ''} · ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }

    return {
      hasError: true,
      message: readable,
      detail,
    };
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-[#F5F5F7] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl border border-black/[0.06] p-8 shadow-sm">
          <div className="w-11 h-11 rounded-2xl bg-[#DC2626]/10 text-[#DC2626] flex items-center justify-center mb-5">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <h2 className="text-xl font-semibold text-[#1D1D1F] tracking-tight">
            {this.state.message}
          </h2>
          <p className="mt-2 text-sm text-[#6E6E73] leading-relaxed">
            {this.state.detail || '请刷新页面或重新登录后再试。如果问题持续，请联系辅导员检查权限配置。'}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0071E3] text-white text-sm font-medium hover:bg-[#0077ED] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>重新加载页面</span>
          </button>
        </div>
      </div>
    );
  }
}

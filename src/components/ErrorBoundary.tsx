import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Ralat paparan tidak dijangka.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Pasum@pps ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh flex items-center justify-center p-4">
          <div className="w-full max-w-sm card-3d rounded-3xl p-6 text-center space-y-4">
            <h1 className="text-lg font-extrabold text-[#0f2942]">
              Pasum@pps mengalami ralat
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[46px] rounded-2xl btn-3d-navy text-sm font-bold"
            >
              Muat Semula Aplikasi
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

/**
 * Phase 5C-2 Hotfix: Per-Window / Surface React ErrorBoundary
 * Prevents any single app runtime error from white-screening the desktop, taskbar, or ChronoDock.
 * Styled authentically for classic ("This program has performed an illegal operation") and modern eras.
 * Zero Unicode emojis — crisp inline SVGs only.
 */
import React from 'react';

export interface WindowErrorBoundaryProps {
  appName?: string;
  era?: string;
  resetKey?: string | number;
  onClose?: () => void;
  children: React.ReactNode;
}

interface WindowErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  retryCount: number;
}

export class WindowErrorBoundary extends React.Component<
  WindowErrorBoundaryProps,
  WindowErrorBoundaryState
> {
  state: WindowErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
    retryCount: 0,
  };

  static getDerivedStateFromError(error: Error): Partial<WindowErrorBoundaryState> {
    return {
      hasError: true,
      errorMessage: error?.message || String(error || 'Unknown runtime error'),
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    // Keep exact diagnostic visible in DevTools without killing the parent shell
    console.error(`[WindowErrorBoundary:${this.props.appName ?? 'app'}]`, error, info.componentStack);
  }

  componentDidUpdate(prevProps: WindowErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  handleReload = (): void => {
    this.setState((prev) => ({
      hasError: false,
      errorMessage: '',
      retryCount: prev.retryCount + 1,
    }));
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return <React.Fragment key={this.state.retryCount}>{this.props.children}</React.Fragment>;
    }

    const era = this.props.era ?? '11';
    const isClassic = era === '1.0' || era === '3.1' || era === '95' || era === 'xp';
    const title = isClassic
      ? 'This program has performed an illegal operation'
      : 'Application Error';

    return (
      <div
        data-testid="window-error-boundary"
        className={`h-full w-full min-h-[160px] flex items-center justify-center p-4 text-xs select-text ${
          isClassic ? 'bg-[#C0C0C0] text-black' : 'bg-[#181A20] text-slate-100'
        }`}
      >
        <div
          className={`w-full max-w-md p-4 space-y-3 border shadow-xl ${
            isClassic
              ? 'bg-[#C0C0C0] border-t-2 border-l-2 border-white border-r-2 border-b-2 border-r-[#404040] border-b-[#404040]'
              : 'bg-[#22252E] border-white/15 rounded-xl'
          }`}
        >
          <div className="flex items-start gap-3">
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              className="shrink-0 mt-0.5"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" fill={isClassic ? '#DC2626' : '#EF4444'} />
              <path d="M8.5 8.5l7 7M15.5 8.5l-7 7" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            <div className="min-w-0 space-y-1">
              <div className="font-bold text-[12.5px]">
                {title}
                {this.props.appName ? ` (${this.props.appName})` : ''}
              </div>
              <div className={`text-[11px] font-mono break-words p-2 border ${
                isClassic ? 'bg-white border-[#808080] text-red-900' : 'bg-black/40 border-white/10 text-rose-300'
              }`}>
                {this.state.errorMessage}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={this.handleReload}
              className={`px-3.5 py-1.5 font-semibold cursor-pointer ${
                isClassic
                  ? 'bg-[#D4D0C8] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] hover:bg-white'
                  : 'rounded-lg bg-sky-600 hover:bg-sky-500 text-white'
              }`}
            >
              Reload App
            </button>
            {this.props.onClose && (
              <button
                type="button"
                onClick={this.props.onClose}
                className={`px-3.5 py-1.5 font-semibold cursor-pointer ${
                  isClassic
                    ? 'bg-[#D4D0C8] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040]'
                    : 'rounded-lg bg-white/10 hover:bg-white/20 text-slate-100'
                }`}
              >
                Close
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
}

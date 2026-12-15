import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected application error occurred.' };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F5EF] dark:bg-[#101B2D] text-[#101B2D] dark:text-[#F4F1EA] flex items-center justify-center p-6">
          <div className="max-w-lg w-full border border-[#101B2D]/15 dark:border-white/15 bg-white dark:bg-[#171A21] rounded-xl p-8">
            <p className="text-xs uppercase tracking-[0.18em] text-[#C6A66B] font-semibold mb-2">
              THE GRANDHAVEN
            </p>
            <h1 className="font-display text-3xl font-semibold mb-3">
              Something interrupted your view
            </h1>
            <p className="text-sm text-[#5C6470] dark:text-[#A0A6B1] mb-6 leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#101B2D] dark:bg-[#C6A66B] text-white dark:text-[#101B2D] text-sm font-medium rounded-lg hover:opacity-90 transition-opacity"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

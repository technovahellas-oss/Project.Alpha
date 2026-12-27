import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Uncaught UI Error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA] px-6">
          <div className="max-w-md w-full border border-[#E4E4E0] bg-white p-8 text-center">
            <h1 className="font-display text-3xl text-[#171717] mb-3">Something went wrong</h1>
            <p className="text-sm text-[#575752] mb-6 leading-relaxed">
              We encountered an unexpected display error. Reloading the page usually resolves it.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 text-sm font-medium bg-[#171717] text-white hover:bg-[#2a2a28] transition-colors"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

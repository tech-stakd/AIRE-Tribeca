import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error) {
    console.error('Application boundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F2EA] text-[#1C1A17] flex items-center justify-center p-6">
          <div className="max-w-lg w-full border border-[#D9CEBC] bg-[#FAF7F2] p-8 space-y-4">
            <h1 className="font-serif text-3xl text-[#1C1A17]">A moment of interruption</h1>
            <p className="text-sm text-[#6E665C] leading-relaxed">
              Something unexpected occurred while displaying this page. You can reload the sanctuary experience below.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#1F3028] text-[#F6F2EA] text-sm font-medium hover:bg-[#15221C] transition-colors cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

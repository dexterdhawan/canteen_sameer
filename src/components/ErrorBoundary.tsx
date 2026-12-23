import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let readable = 'An unexpected issue occurred while loading the view.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed?.error) {
        if (parsed.error.includes('Quota exceeded')) {
          readable =
            'The daily database quota has been reached. Quota resets daily at midnight Pacific.';
        } else if (parsed.error.includes('Missing or insufficient permissions')) {
          readable = 'You do not have permission to view or change this record.';
        } else {
          readable = parsed.error;
        }
      }
    } catch {
      readable = error.message || readable;
    }
    return { hasError: true, message: readable };
  }

  public componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF6F0] text-[#261C15] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#FFFDF9] border border-[#E5DACD] rounded-xl p-8 space-y-5">
            <div className="flex items-center gap-3 text-[#B33A3A]">
              <AlertCircle className="w-6 h-6 shrink-0" />
              <h1 className="font-display text-2xl font-semibold">Unable to load page</h1>
            </div>
            <p className="text-sm text-[#6B5B4E] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#B8502F] text-[#FFFDF9] rounded-lg hover:bg-[#9C4124] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

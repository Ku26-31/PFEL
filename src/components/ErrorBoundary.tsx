import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('AH Academy ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let parsedFriendly = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed?.operationType && parsed?.path) {
          parsedFriendly = `Database ${parsed.operationType} failed on "${parsed.path}": ${parsed.error}`;
        }
      } catch {
        // Keep original message
      }

      return (
        <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E5E3DC] rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-700">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h2 className="font-display text-lg font-medium text-[#171715]">
                Something went wrong in AH Academy
              </h2>
            </div>
            <p className="text-sm text-[#64645E] leading-relaxed break-words">
              {parsedFriendly}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#165B3C] hover:bg-[#0F442C] rounded-lg transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Recover workspace
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

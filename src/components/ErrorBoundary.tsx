import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends React.Component<Props, State> {
  state: State = {
    hasError: false,
    error: null
  };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#f5f2ed] p-6">
          <div className="max-w-md w-full bg-white rounded-[40px] p-12 shadow-2xl text-center space-y-8 border border-[#1a1a1a]/5">
            <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto text-red-500">
              <AlertCircle className="w-10 h-10" />
            </div>
            <div className="space-y-2">
              <h2 className="text-3xl font-serif font-light tracking-tight">Something went wrong</h2>
              <p className="text-[#5A5A40]/60 font-serif italic text-sm">
                We encountered an unexpected error. This might be due to a data mismatch or a temporary connection issue.
              </p>
            </div>
            
            {this.state.error && (
              <div className="bg-[#f5f5f0] p-4 rounded-2xl text-left overflow-auto max-h-32">
                <code className="text-[10px] font-mono text-red-600 break-all">
                  {this.state.error.message}
                </code>
              </div>
            )}

            <button
              onClick={() => window.location.reload()}
              className="w-full flex items-center justify-center gap-3 bg-[#1a1a1a] text-white py-5 px-8 rounded-2xl hover:bg-[#333] transition-all font-bold uppercase tracking-widest text-[10px] shadow-xl"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return (this as any).props.children;
  }
}

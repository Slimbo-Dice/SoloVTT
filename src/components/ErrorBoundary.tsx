import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}
interface State {
  error: Error | null;
}

/** Catches render errors so a crash shows a friendly reload screen, not a blank page. */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('SoloVTT crashed:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-slate-950 p-6 text-center text-slate-200">
          <div className="text-lg font-semibold">Something went wrong</div>
          <div className="max-w-sm break-words text-sm text-slate-400">{this.state.error.message}</div>
          <button
            onClick={() => location.reload()}
            className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white active:bg-sky-500"
          >
            Reload
          </button>
          <div className="max-w-sm text-xs text-slate-500">
            Your boards are saved locally and should still be here after reloading.
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

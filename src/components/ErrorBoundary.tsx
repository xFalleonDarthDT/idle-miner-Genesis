import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App error boundary caught:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#14171c] p-6 text-center text-white">
          <h1 className="font-display text-2xl font-bold text-amber-400">
            Произошёл сбой интерфейса
          </h1>
          <p className="mt-2 max-w-sm text-sm text-stone-300">
            Ваш прогресс в безопасности. Перезагрузите страницу, чтобы продолжить смену.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 min-h-[44px] rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-bold text-[#0f1318]"
          >
            Перезагрузить игру
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertIcon } from './components/Icons';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

/**
 * Last line of defence: if rendering fails for any reason, the visitor sees a
 * calm recovery screen instead of a blank page.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Kept in the console for debugging; nothing is sent anywhere.
    console.error('Company Stories render error:', error, info.componentStack);
  }

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="state-page">
        <main id="main">
          <div className="container state-main state-main-solo">
            <div className="state-icon" aria-hidden="true">
              <AlertIcon size={26} />
            </div>
            <h1 className="state-title">Something went wrong while drawing this page.</h1>
            <p className="state-lead">
              The filing pack may contain a shape this page did not expect. Reloading will bring back the demo
              company.
            </p>
            <details className="error-details">
              <summary>Technical details</summary>
              <pre>{this.state.message}</pre>
            </details>
            <div className="state-actions">
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => {
                  window.location.href = window.location.pathname;
                }}
              >
                Reload the page
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }
}

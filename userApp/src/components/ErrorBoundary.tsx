import { Component, type ErrorInfo, type ReactNode } from 'react';
import { logger } from '@/lib/logger';
import { StatePanel } from './ui/StatePanel';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

const log = logger.child('error-boundary');

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    log.error('Render crashed', { componentStack: info.componentStack }, error);
  }

  private handleReload = () => {
    window.location.reload();
  };

  override render() {
    if (this.state.hasError) {
      return (
        <StatePanel
          fullPage
          icon="help"
          title="Something went wrong"
          message="We hit an unexpected problem. Reloading usually fixes it, and your cart is saved on this device."
          action={{ label: 'Reload', onClick: this.handleReload }}
        />
      );
    }
    return this.props.children;
  }
}

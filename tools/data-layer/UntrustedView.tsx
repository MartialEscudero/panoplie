import { Component, type ReactNode } from 'react';
import { PageScanStatus } from '@/components/PageScanStatus';
import { errorMessage } from '@/utils/error-message';

interface UntrustedViewProps {
  children: ReactNode;
  onRescan: () => void;
}

// The page can falsify what is read in its own world: a wrong answer must not empty the whole panel.
export class UntrustedView extends Component<UntrustedViewProps, { detail: string | null }> {
  override state = { detail: null };

  static getDerivedStateFromError(error: unknown): { detail: string } {
    return { detail: errorMessage(error) };
  }

  override render(): ReactNode {
    const { detail } = this.state;
    return detail === null ? (
      this.props.children
    ) : (
      <PageScanStatus scan={{ status: 'error', detail }} onRescan={this.props.onRescan} />
    );
  }
}

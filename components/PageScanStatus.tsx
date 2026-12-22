import { i18n } from '@/utils/i18n';
import { usePageChange, type PageScan } from '@/utils/use-page-scan';
import { Loader } from './Loader';
import { PageChangeDialog } from './PageChangeDialog';
import './page-scan-status.scss';

interface PageScanStatusProps {
  scan: PageScan<unknown>;
  onRescan: () => void;
  left?: boolean;
}

export function PageScanStatus({ scan, onRescan, left }: PageScanStatusProps) {
  const pageChange = usePageChange(scan, left);

  if (scan.status === 'loading') {
    return (
      <p className="page-scan-status" role="status">
        <Loader label={i18n.t('scan.loading')} />
      </p>
    );
  }
  if (scan.status === 'error') {
    return (
      <div className="page-scan-status page-scan-status--error" role="alert">
        <p className="page-scan-status__title">{i18n.t('scan.errorTitle')}</p>
        <p className="page-scan-status__text">{i18n.t('scan.errorHelp')}</p>
        <p className="page-scan-status__detail">{i18n.t('scan.errorDetail', [scan.detail])}</p>
        <button className="button" type="button" onClick={onRescan}>
          {i18n.t('scan.retry')}
        </button>
      </div>
    );
  }
  return <PageChangeDialog open={pageChange.changed} onClose={pageChange.dismiss} />;
}

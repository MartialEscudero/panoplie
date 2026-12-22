import { ReportPage } from '@/components/ReportPage';
import { renderPage } from '@/components/render-page';
import { readReport, type ReportRead } from '@/utils/report';

// Read once, outside React: reading removes the report, and strict mode runs effects twice.
const report: ReportRead = readReport(new URLSearchParams(location.search).get('id') ?? '').then(
  (value) => ({ report: value }),
  (error: unknown) => ({ error }),
);

renderPage(() => <ReportPage report={report} />);

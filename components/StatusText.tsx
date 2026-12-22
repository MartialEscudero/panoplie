import './status-text.scss';

export interface Status {
  isError: boolean;
  message: string;
}

export function StatusText({ status }: { status: Status | null }) {
  return (
    <p className={status?.isError ? 'status-text status-text--error' : 'status-text'} role="status">
      {status?.message}
    </p>
  );
}

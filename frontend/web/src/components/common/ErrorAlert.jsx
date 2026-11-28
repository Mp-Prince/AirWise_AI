/**
 * Error message alert (UI/UX spec: errors are explicit, with optional retry & dismiss actions).
 */
export default function ErrorAlert({ message = 'Something went wrong.', onRetry, onDismiss }) {
  return (
    <div
      className="alert alert-danger d-flex align-items-start justify-content-between gap-2 mb-3"
      role="alert"
    >
      <div className="d-flex align-items-start gap-2">
        <i className="bi bi-exclamation-triangle-fill flex-shrink-0 mt-1" aria-hidden="true" />
        <div>
          <strong className="d-block">Error</strong>
          <span>{message}</span>
          {onRetry ? (
            <button type="button" className="btn btn-danger btn-sm ms-2" onClick={onRetry}>
              Retry
            </button>
          ) : null}
        </div>
      </div>
      {onDismiss ? (
        <button
          type="button"
          className="btn-close flex-shrink-0"
          onClick={onDismiss}
          aria-label="Close error message"
        />
      ) : null}
    </div>
  );
}

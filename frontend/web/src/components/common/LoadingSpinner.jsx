/**
 * Accessible loading indicator supporting both inline button spinners (`size="sm"`)
 * and centered block spinners (`size="md" | "lg"`).
 */
export default function LoadingSpinner({ label = 'Loading…', size = 'md', className = '' }) {
  if (size === 'sm') {
    return (
      <span
        className={`spinner-border spinner-border-sm ${className}`.trim()}
        role="status"
        aria-hidden="true"
      />
    );
  }

  return (
    <div
      className={`d-flex flex-column align-items-center justify-content-center py-4 ${className}`.trim()}
      role="status"
    >
      <div
        className={`spinner-border text-primary ${size === 'lg' ? '' : 'spinner-border-sm'}`.trim()}
        aria-hidden="true"
      />
      {label ? <span className="text-supporting mt-2">{label}</span> : null}
    </div>
  );
}

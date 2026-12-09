export function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <p className="muted" style={{ margin: 0 }}>{message}</p>
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="state-box">
      <h3 style={{ marginTop: 0, marginBottom: '0.35rem' }}>{title}</h3>
      {description && <p className="muted" style={{ marginTop: 0 }}>{description}</p>}
      {action && <div style={{ marginTop: '1rem' }}>{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="state-box">
      <p className="inline-error" style={{ marginTop: 0, marginBottom: onRetry ? '0.85rem' : 0 }}>
        {message}
      </p>
      {onRetry && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          Try Again
        </button>
      )}
    </div>
  );
}

export function InlineMessage({ type = 'error', message }) {
  if (!message) return null;
  return (
    <p className={type === 'success' ? 'inline-success' : 'inline-error'}>
      {message}
    </p>
  );
}

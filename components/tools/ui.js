'use client';

// Small shared building blocks for tool option panels.
export function Chips({ options, value, onChange }) {
  return (
    <div className="radio-row">
      {options.map((o) => (
        <button key={String(o.value)} type="button"
          className={`chip${value === o.value ? ' active' : ''}`}
          onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, children }) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
    </div>
  );
}

export function ActionBar({ children }) {
  return <div className="action-bar">{children}</div>;
}

export function ProcessButton({ working, onClick, disabled, children }) {
  return (
    <button type="button" className="btn btn-primary btn-big" onClick={onClick} disabled={working || disabled}>
      {working ? 'Working…' : children}
    </button>
  );
}

export function ProNote() {
  return (
    <p style={{ margin: 0, fontSize: '.88rem', color: 'var(--ink-soft)' }}>
      <span className="badge-pro">Pro</span>{' '}
      This is a Pro tool. It is fully working here during the launch preview.
    </p>
  );
}

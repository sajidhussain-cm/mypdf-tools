"use client";

// A labelled switch used across the admin panel (tool on/off, Premium
// flag, featured tier). `tone="accent"` marks the Premium switches.
export default function Toggle({ checked, onChange, label, tone, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className={`padm-switch${checked ? " on" : ""}${tone === "accent" ? " accent" : ""}`}
      onClick={() => onChange(!checked)}
    >
      <span className="padm-switch-knob" />
    </button>
  );
}

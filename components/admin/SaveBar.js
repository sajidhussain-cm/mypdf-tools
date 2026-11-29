"use client";

// Sticky bar at the bottom of every editor: shows whether there are
// unsaved changes, the last save time, and the Save / Undo buttons.
export default function SaveBar({ dirty, saving, savedAt, saveError, onSave, onReset }) {
  return (
    <div className="padm-savebar">
      <div className="padm-savebar-status" aria-live="polite">
        {saveError ? (
          <span className="padm-status-error">{saveError}</span>
        ) : dirty ? (
          <span className="padm-status-dirty">Unsaved changes</span>
        ) : savedAt ? (
          <span className="padm-status-ok">
            Saved ✓ · {savedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </span>
        ) : (
          <span>All changes saved</span>
        )}
      </div>
      <div className="padm-savebar-actions">
        <button type="button" className="padm-btn padm-btn-quiet" onClick={onReset} disabled={!dirty || saving}>
          Undo changes
        </button>
        <button type="button" className="padm-btn padm-btn-primary" onClick={onSave} disabled={!dirty || saving}>
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </div>
  );
}

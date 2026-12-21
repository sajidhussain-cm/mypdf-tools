"use client";
import { useCallback, useEffect, useRef, useState } from "react";

// Loads the settings document from /api/admin/settings, tracks whether
// the local copy differs from the last saved one, and saves it back.
// Every admin editor uses this one hook so they all share the document.
export function useSettings() {
  const [settings, setSettings] = useState(null);
  const [meta, setMeta] = useState(null); // { source, adminPasswordConfigured }
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(null);
  const savedJson = useRef("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/settings")
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load settings.");
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        savedJson.current = JSON.stringify(data.settings);
        setSettings(data.settings);
        setMeta({
          source: data.source,
          adminPasswordConfigured: data.adminPasswordConfigured,
        });
      })
      .catch((e) => active && setLoadError(e.message || "Could not load settings."));
    return () => {
      active = false;
    };
  }, []);

  const dirty = settings !== null && JSON.stringify(settings) !== savedJson.current;

  const save = useCallback(async () => {
    setSaving(true);
    setSaveError("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Save failed.");
      savedJson.current = JSON.stringify(data.settings);
      setSettings(data.settings);
      setMeta((m) => ({ ...(m || {}), source: data.source }));
      setSavedAt(new Date());
    } catch (e) {
      setSaveError(e.message || "Save failed.");
    } finally {
      setSaving(false);
    }
  }, [settings]);

  const reset = useCallback(() => {
    if (savedJson.current) setSettings(JSON.parse(savedJson.current));
    setSaveError("");
  }, []);

  return {
    settings,
    setSettings,
    meta,
    loadError,
    saveError,
    saving,
    savedAt,
    dirty,
    save,
    reset,
  };
}

export const SOURCE_LABELS = {
  supabase: "Supabase database",
  local: "Local file (data/settings.json)",
  defaults: "Built-in defaults — nothing saved yet",
};

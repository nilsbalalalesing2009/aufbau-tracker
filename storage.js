(function () {
  "use strict";

  const STORAGE_KEY = "aufbau-tracker:v1";

  function createEmptyData() {
    return {
      version: 1,
      updatedAt: new Date().toISOString(),
      entries: {}
    };
  }

  function normalizeChecklist(checklist) {
    return Object.assign({
      miniStart: false,
      breakfast: false,
      yfood1: false,
      lunch: false,
      snack: false,
      yfood2: false,
      dinner: false,
      lateSnack: false,
      railSnack: false
    }, checklist || {});
  }

  function normalizeEntry(entry) {
    const clean = Object.assign({
      date: "",
      weightKg: "",
      sportType: "Kein Sport",
      yfoodCount: 0,
      appetite: 3,
      stomach: 3,
      notes: "",
      checklist: {}
    }, entry || {});

    clean.weightKg = clean.weightKg === null || clean.weightKg === undefined ? "" : String(clean.weightKg);
    clean.yfoodCount = Math.max(0, Math.min(2, Number(clean.yfoodCount) || 0));
    clean.appetite = Math.max(1, Math.min(5, Number(clean.appetite) || 3));
    clean.stomach = Math.max(1, Math.min(5, Number(clean.stomach) || 3));
    clean.checklist = normalizeChecklist(clean.checklist);
    return clean;
  }

  function normalizeData(raw) {
    const base = createEmptyData();
    if (!raw || typeof raw !== "object") {
      return base;
    }

    const entries = {};
    const rawEntries = raw.entries && typeof raw.entries === "object" ? raw.entries : {};
    Object.keys(rawEntries).forEach((dateKey) => {
      const entry = normalizeEntry(rawEntries[dateKey]);
      entry.date = entry.date || dateKey;
      if (/^\d{4}-\d{2}-\d{2}$/.test(entry.date)) {
        entries[entry.date] = entry;
      }
    });

    return {
      version: 1,
      updatedAt: raw.updatedAt || base.updatedAt,
      entries
    };
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? normalizeData(JSON.parse(raw)) : createEmptyData();
    } catch (error) {
      console.warn("Aufbau-Tracker: localStorage konnte nicht gelesen werden.", error);
      return createEmptyData();
    }
  }

  function saveData(data) {
    const clean = normalizeData(data);
    clean.updatedAt = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    return clean;
  }

  function getEntry(data, dateKey) {
    const entry = data.entries[dateKey] || { date: dateKey };
    entry.date = dateKey;
    return normalizeEntry(entry);
  }

  function upsertEntry(dateKey, entry) {
    const data = loadData();
    const cleanEntry = normalizeEntry(Object.assign({}, entry, { date: dateKey }));
    data.entries[dateKey] = cleanEntry;
    return saveData(data);
  }

  function parseImport(jsonText) {
    const parsed = JSON.parse(jsonText);
    const normalized = normalizeData(parsed);
    const count = Object.keys(normalized.entries).length;
    if (count === 0) {
      throw new Error("Keine Tagesdaten im JSON gefunden.");
    }
    return normalized;
  }

  function mergeImport(importedData) {
    const current = loadData();
    const next = normalizeData(current);
    Object.keys(importedData.entries).forEach((dateKey) => {
      next.entries[dateKey] = normalizeEntry(importedData.entries[dateKey]);
    });
    return saveData(next);
  }

  function createExportPayload() {
    const data = loadData();
    return {
      app: "Aufbau-Tracker",
      version: 1,
      exportedAt: new Date().toISOString(),
      entries: data.entries
    };
  }

  window.TrackerStorage = {
    STORAGE_KEY,
    createEmptyData,
    normalizeEntry,
    normalizeData,
    loadData,
    saveData,
    getEntry,
    upsertEntry,
    parseImport,
    mergeImport,
    createExportPayload
  };
})();

(function () {
  "use strict";

  const CHECKLIST_ITEMS = [
    { id: "miniStart", title: "06:45 Mini-Start", hint: "Kleiner Start reicht." },
    { id: "breakfast", title: "09:00 Fruehstueck", hint: "Fruehstueckspause nutzen." },
    { id: "yfood1", title: "YFood 1", hint: "Einfacher Kalorienanker." },
    { id: "lunch", title: "11:30 Mittag", hint: "Nicht bis abends schieben." },
    { id: "snack", title: "Snack", hint: "Klein und machbar." },
    { id: "yfood2", title: "YFood 2", hint: "Vor allem an Sporttagen." },
    { id: "dinner", title: "Abendessen", hint: "Ruhig und normal." },
    { id: "lateSnack", title: "Spaet-Snack", hint: "Backup fuer den Tag." },
    { id: "railSnack", title: "Bahn-Snack", hint: "Freitags direkt einplanen.", rail: true }
  ];

  const els = {};
  let data = window.TrackerStorage.loadData();
  let selectedDate = getTodayKey();
  let currentEntry = window.TrackerStorage.getEntry(data, selectedDate);

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    cacheElements();
    selectedDate = getTodayKey();
    els.dateInput.value = selectedDate;
    bindEvents();
    loadEntryForDate(selectedDate);
    registerServiceWorker();
  }

  function cacheElements() {
    els.storageStatus = document.querySelector("#storage-status");
    els.dateInput = document.querySelector("#date-input");
    els.weekdayLabel = document.querySelector("#weekday-label");
    els.dayTitle = document.querySelector("#day-title");
    els.daySummary = document.querySelector("#day-summary");
    els.progressCount = document.querySelector("#progress-count");
    els.dayPlanList = document.querySelector("#day-plan-list");
    els.mondayNote = document.querySelector("#monday-note");
    els.yfoodTargetLabel = document.querySelector("#yfood-target-label");
    els.recommendationList = document.querySelector("#recommendation-list");
    els.checklist = document.querySelector("#checklist");
    els.checklistPercent = document.querySelector("#checklist-percent");
    els.entryForm = document.querySelector("#entry-form");
    els.weightInput = document.querySelector("#weight-input");
    els.sportSelect = document.querySelector("#sport-select");
    els.appetiteInput = document.querySelector("#appetite-input");
    els.appetiteValue = document.querySelector("#appetite-value");
    els.stomachInput = document.querySelector("#stomach-input");
    els.stomachValue = document.querySelector("#stomach-value");
    els.notesInput = document.querySelector("#notes-input");
    els.saveLine = document.querySelector("#save-line");
    els.metricSeven = document.querySelector("#metric-seven");
    els.metricFourteen = document.querySelector("#metric-fourteen");
    els.metricTrend = document.querySelector("#metric-trend");
    els.metricSport = document.querySelector("#metric-sport");
    els.historySeven = document.querySelector("#history-seven");
    els.summaryFourteen = document.querySelector("#summary-fourteen");
    els.nextWeekRecommendation = document.querySelector("#next-week-recommendation");
    els.exportButton = document.querySelector("#export-button");
    els.importFile = document.querySelector("#import-file");
    els.importStatus = document.querySelector("#import-status");
  }

  function bindEvents() {
    document.querySelectorAll(".nav-button").forEach((button) => {
      button.addEventListener("click", () => switchView(button.dataset.view));
    });

    els.dateInput.addEventListener("change", () => {
      loadEntryForDate(els.dateInput.value || getTodayKey());
    });

    els.entryForm.addEventListener("submit", (event) => {
      event.preventDefault();
      saveFormEntry("Eintrag gespeichert.");
    });

    [els.weightInput, els.sportSelect, els.notesInput].forEach((input) => {
      input.addEventListener("change", () => saveFormEntry("Automatisch gespeichert."));
    });

    document.querySelectorAll("input[name='yfood-count']").forEach((input) => {
      input.addEventListener("change", () => saveFormEntry("YFood-Anzahl gespeichert."));
    });

    [els.appetiteInput, els.stomachInput].forEach((input) => {
      input.addEventListener("input", () => {
        syncRangeLabels();
        saveFormEntry("Automatisch gespeichert.");
      });
    });

    els.exportButton.addEventListener("click", exportJson);
    els.importFile.addEventListener("change", importJson);
  }

  function switchView(viewName) {
    document.querySelectorAll(".view").forEach((view) => {
      view.classList.toggle("view-active", view.id === `view-${viewName}`);
    });

    document.querySelectorAll(".nav-button").forEach((button) => {
      button.classList.toggle("nav-active", button.dataset.view === viewName);
    });

    if (viewName === "stats") {
      renderStats();
    }
  }

  function loadEntryForDate(dateKey) {
    selectedDate = dateKey;
    data = window.TrackerStorage.loadData();
    currentEntry = window.TrackerStorage.getEntry(data, selectedDate);

    const plan = window.TrackerRules.getDayPlan(selectedDate);
    if (!data.entries[selectedDate] && plan.defaultSport && currentEntry.sportType === "Kein Sport") {
      currentEntry.sportType = plan.defaultSport;
    }

    renderAll();
  }

  function renderAll() {
    renderDashboard();
    renderChecklist();
    renderForm();
    renderStats();
  }

  function renderDashboard() {
    const plan = window.TrackerRules.getDayPlan(selectedDate);
    const target = window.TrackerRules.getYFoodTarget(selectedDate, currentEntry);
    const completed = window.TrackerRules.getCompletedChecklistCount(currentEntry);
    const percent = Math.round((completed / CHECKLIST_ITEMS.length) * 100);
    const date = parseDateKey(selectedDate);

    els.weekdayLabel.textContent = formatFullDate(date);
    els.dayTitle.textContent = `${plan.title}: ${plan.label}`;
    els.daySummary.textContent = plan.summary;
    els.progressCount.textContent = `${completed}/${CHECKLIST_ITEMS.length}`;
    els.checklistPercent.textContent = `${percent}%`;
    document.documentElement.style.setProperty("--progress", `${percent}%`);

    els.yfoodTargetLabel.textContent = target === 0 ? "YFood optional" : `YFood-Ziel: ${target}x`;
    els.dayPlanList.innerHTML = plan.items
      .map((item) => `<li><span class="dot"></span><span>${escapeHtml(item)}</span></li>`)
      .join("");

    if (plan.special) {
      const now = new Date();
      const beforeNineToday = selectedDate === getTodayKey() && now.getDay() === 1 && now.getHours() < 9;
      els.mondayNote.textContent = beforeNineToday ? `${plan.special} Jetzt zuerst 09:00 absichern.` : plan.special;
      els.mondayNote.classList.remove("hidden");
    } else {
      els.mondayNote.classList.add("hidden");
      els.mondayNote.textContent = "";
    }

    const recommendations = window.TrackerRules.getRecommendations(selectedDate, currentEntry, data);
    els.recommendationList.innerHTML = recommendations
      .map((text) => `<div class="recommendation-item"><span class="dot"></span><span>${highlightRecommendation(text)}</span></div>`)
      .join("");
  }

  function renderChecklist() {
    const isFriday = window.TrackerRules.getDayIndex(selectedDate) === 5;

    els.checklist.innerHTML = CHECKLIST_ITEMS.map((item) => {
      const checked = Boolean(currentEntry.checklist[item.id]);
      const classes = [
        "check-item",
        checked ? "done" : "",
        item.rail && isFriday ? "rail-focus" : ""
      ].filter(Boolean).join(" ");
      const badge = item.rail && isFriday ? '<span class="tiny-badge">Freitag</span>' : "";
      const hint = item.rail && !isFriday ? "Optional, freitags wichtig." : item.hint;

      return `
        <label class="${classes}">
          <input type="checkbox" data-check-id="${item.id}" ${checked ? "checked" : ""}>
          <span class="check-copy">
            <strong>${escapeHtml(item.title)}</strong>
            <span>${escapeHtml(hint)}</span>
          </span>
          ${badge}
        </label>
      `;
    }).join("");

    els.checklist.querySelectorAll("input[type='checkbox']").forEach((input) => {
      input.addEventListener("change", () => {
        currentEntry.checklist[input.dataset.checkId] = input.checked;
        if (input.dataset.checkId === "yfood1" || input.dataset.checkId === "yfood2") {
          currentEntry.yfoodCount = getCheckedYFoodCount();
        }
        persistCurrentEntry("Checkliste gespeichert.");
      });
    });
  }

  function renderForm() {
    els.dateInput.value = selectedDate;
    els.weightInput.value = currentEntry.weightKg || "";
    els.sportSelect.value = currentEntry.sportType || "Kein Sport";
    const yfoodRadio = document.querySelector(`input[name='yfood-count'][value='${currentEntry.yfoodCount}']`);
    if (yfoodRadio) {
      yfoodRadio.checked = true;
    }
    els.appetiteInput.value = currentEntry.appetite;
    els.stomachInput.value = currentEntry.stomach;
    els.notesInput.value = currentEntry.notes || "";
    syncRangeLabels();
  }

  function renderStats() {
    const lastSeven = getDateRange(selectedDate, 7);
    const lastFourteen = getDateRange(selectedDate, 14);
    const entriesSeven = lastSeven.map((dateKey) => window.TrackerStorage.getEntry(data, dateKey));
    const entriesFourteen = lastFourteen.map((dateKey) => window.TrackerStorage.getEntry(data, dateKey));
    const filledSeven = entriesSeven.filter(hasUsefulEntry);
    const filledFourteen = entriesFourteen.filter(hasUsefulEntry);
    const trend = window.TrackerRules.getWeightTrend({ entries: entriesFourteenToMap(entriesFourteen) }, 14);
    const sportDays = filledFourteen.filter((entry) => entry.sportType && entry.sportType !== "Kein Sport").length;

    els.metricSeven.textContent = `${filledSeven.length} Eintraege`;
    els.metricFourteen.textContent = `${filledFourteen.length} Eintraege`;
    els.metricTrend.textContent = trend;
    els.metricSport.textContent = String(sportDays);
    els.nextWeekRecommendation.textContent = window.TrackerRules.getNextWeekRecommendation({ entries: entriesFourteenToMap(entriesFourteen) });

    els.historySeven.innerHTML = entriesSeven.reverse().map(renderHistoryRow).join("");

    const averageChecks = filledFourteen.length
      ? Math.round(filledFourteen.reduce((sum, entry) => sum + window.TrackerRules.getCompletedChecklistCount(entry), 0) / filledFourteen.length)
      : 0;
    const yfoodHits = filledFourteen.filter((entry) => {
      const target = window.TrackerRules.getYFoodTarget(entry.date, entry);
      return Number(entry.yfoodCount) >= target;
    }).length;

    els.summaryFourteen.innerHTML = [
      `Gewichtstrend: ${trend}.`,
      `Durchschnitt Checkliste: ${averageChecks}/${CHECKLIST_ITEMS.length} Punkte pro eingetragenem Tag.`,
      `YFood-Ziel erreicht: ${yfoodHits}/${filledFourteen.length || 0} Tage.`,
      `Sporttage erkannt: ${sportDays}.`
    ].map((text) => `<div class="summary-item"><span class="dot"></span><span>${escapeHtml(text)}</span></div>`).join("");
  }

  function renderHistoryRow(entry) {
    const date = parseDateKey(entry.date);
    const target = window.TrackerRules.getYFoodTarget(entry.date, entry);
    const count = window.TrackerRules.getCompletedChecklistCount(entry);
    const reached = Number(entry.yfoodCount) >= target;
    const hasSport = entry.sportType && entry.sportType !== "Kein Sport";
    const weight = entry.weightKg ? `${entry.weightKg} kg` : "kein Gewicht";

    return `
      <div class="history-row">
        <div class="history-date">${formatShortDate(date)}</div>
        <div class="history-main">
          <strong>${escapeHtml(weight)}</strong>
          <div class="history-meta">
            <span class="meta-chip">${count}/${CHECKLIST_ITEMS.length} Checks</span>
            <span class="meta-chip ${reached ? "ok" : "warn"}">YFood ${entry.yfoodCount}/${target}</span>
            <span class="meta-chip ${hasSport ? "ok" : ""}">${escapeHtml(entry.sportType || "Kein Sport")}</span>
          </div>
        </div>
      </div>
    `;
  }

  function saveFormEntry(message) {
    currentEntry.weightKg = els.weightInput.value.trim().replace(".", ",");
    currentEntry.sportType = els.sportSelect.value;
    currentEntry.yfoodCount = Number(document.querySelector("input[name='yfood-count']:checked")?.value || 0);
    currentEntry.appetite = Number(els.appetiteInput.value);
    currentEntry.stomach = Number(els.stomachInput.value);
    currentEntry.notes = els.notesInput.value.trim();
    persistCurrentEntry(message || "Gespeichert.");
  }

  function persistCurrentEntry(message) {
    data = window.TrackerStorage.upsertEntry(selectedDate, currentEntry);
    currentEntry = window.TrackerStorage.getEntry(data, selectedDate);
    renderAll();
    showSaved(message);
  }

  function showSaved(message) {
    const time = new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    els.saveLine.textContent = `${message} ${time}`;
    els.storageStatus.textContent = "Gespeichert";
    window.setTimeout(() => {
      els.storageStatus.textContent = "Lokal";
    }, 1400);
  }

  function syncRangeLabels() {
    els.appetiteValue.textContent = els.appetiteInput.value;
    els.stomachValue.textContent = els.stomachInput.value;
  }

  function getCheckedYFoodCount() {
    return ["yfood1", "yfood2"].filter((id) => currentEntry.checklist[id]).length;
  }

  function exportJson() {
    const payload = window.TrackerStorage.createExportPayload();
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `aufbau-tracker-export-${getTodayKey()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function importJson(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = window.TrackerStorage.parseImport(String(reader.result || ""));
        const importedDates = Object.keys(imported.entries);
        const overlappingDates = importedDates.filter((dateKey) => data.entries[dateKey]);

        if (overlappingDates.length > 0) {
          const ok = window.confirm(`${overlappingDates.length} vorhandene Datumseintraege werden durch Importdaten ersetzt. Import fortsetzen?`);
          if (!ok) {
            els.importStatus.textContent = "Import abgebrochen.";
            els.importFile.value = "";
            return;
          }
        } else {
          const ok = window.confirm(`${importedDates.length} neue Eintraege importieren?`);
          if (!ok) {
            els.importStatus.textContent = "Import abgebrochen.";
            els.importFile.value = "";
            return;
          }
        }

        data = window.TrackerStorage.mergeImport(imported);
        currentEntry = window.TrackerStorage.getEntry(data, selectedDate);
        els.importStatus.textContent = `${importedDates.length} Eintraege importiert.`;
        els.importFile.value = "";
        renderAll();
      } catch (error) {
        els.importStatus.textContent = `Import fehlgeschlagen: ${error.message}`;
      }
    };
    reader.readAsText(file);
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) {
      els.storageStatus.textContent = "Lokal";
      return;
    }

    if (location.protocol === "file:") {
      els.storageStatus.textContent = "Lokal";
      return;
    }

    navigator.serviceWorker.register("./service-worker.js")
      .then(() => {
        els.storageStatus.textContent = "Offline bereit";
      })
      .catch(() => {
        els.storageStatus.textContent = "Lokal";
      });
  }

  function getTodayKey() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function parseDateKey(dateKey) {
    return window.TrackerRules.parseDateKey(dateKey);
  }

  function getDateRange(endDateKey, days) {
    const end = parseDateKey(endDateKey);
    const dates = [];
    for (let index = days - 1; index >= 0; index -= 1) {
      const date = new Date(end);
      date.setDate(end.getDate() - index);
      dates.push(toDateKey(date));
    }
    return dates;
  }

  function toDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function formatFullDate(date) {
    return date.toLocaleDateString("de-DE", {
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric"
    });
  }

  function formatShortDate(date) {
    return date.toLocaleDateString("de-DE", {
      weekday: "short",
      day: "2-digit",
      month: "2-digit"
    });
  }

  function hasUsefulEntry(entry) {
    return Boolean(
      entry.weightKg ||
      entry.notes ||
      Number(entry.yfoodCount) > 0 ||
      entry.sportType !== "Kein Sport" ||
      window.TrackerRules.getCompletedChecklistCount(entry) > 0
    );
  }

  function entriesFourteenToMap(entries) {
    return entries.reduce((map, entry) => {
      map[entry.date] = entry;
      return map;
    }, {});
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function highlightRecommendation(text) {
    const escaped = escapeHtml(text);
    return escaped.replace(/^([^:]+:|[^-]+-&gt;)/, "<strong>$1</strong>");
  }
})();

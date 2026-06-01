(function () {
  "use strict";

  const DAY_PLANS = {
    0: {
      title: "Sonntag",
      label: "frei / individuell",
      summary: "Ruhiger Tag mit 3 Mahlzeiten. YFood optional, wenn Essen schwerfaellt.",
      items: ["frei/individuell", "0-1x YFood", "3 Mahlzeiten als Basis"],
      defaultSport: "Kein Sport"
    },
    1: {
      title: "Montag",
      label: "Unterricht + Laufen",
      summary: "Unterricht bis 15:00, danach Laufen. Plane 2x YFood oder einen Extra-Snack ein.",
      items: ["Unterricht bis 15:00", "danach Laufen", "Empfehlung: 2x YFood"],
      defaultSport: "Laufen",
      special: "Montag-Sonderfall: Wenn vor 09:00 kein Vorrat da ist, starte erst in der Fruehstueckspause und hole dort direkt Fruehstueck + Getraenk."
    },
    2: {
      title: "Dienstag",
      label: "Unterricht + Halle",
      summary: "Unterricht bis 14:30, danach Sporthalle/BFT/Volleyball. YFood je nach Intensitaet planen.",
      items: ["Unterricht bis 14:30", "Sporthalle/BFT/Volleyball", "Empfehlung: 1-2x YFood je nach Intensitaet"],
      defaultSport: "Sporthalle/BFT"
    },
    3: {
      title: "Mittwoch",
      label: "Unterricht + Laufen",
      summary: "Unterricht bis 15:00, danach Laufen. 2x YFood hilft, den Tag stabil abzudecken.",
      items: ["Unterricht bis 15:00", "danach Laufen", "Empfehlung: 2x YFood"],
      defaultSport: "Laufen"
    },
    4: {
      title: "Donnerstag",
      label: "Unterricht ohne Sport",
      summary: "Unterricht bis 15:30, kein Sport. 1x YFood reicht als einfache Absicherung.",
      items: ["Unterricht bis 15:30", "kein Sport", "Empfehlung: 1x YFood"],
      defaultSport: "Kein Sport"
    },
    5: {
      title: "Freitag",
      label: "Dienst + Bahn",
      summary: "Dienst bis 11:00, danach Heimfahrt/Bahn. Bahn-Snack direkt einplanen.",
      items: ["Dienst bis 11:00", "Heimfahrt/Bahn", "Empfehlung: 1x YFood + Bahn-Snack"],
      defaultSport: "Kein Sport"
    },
    6: {
      title: "Samstag",
      label: "frei / individuell",
      summary: "Freier Tag. 3 Mahlzeiten als Basis, YFood optional, wenn der Appetit niedrig ist.",
      items: ["frei/individuell", "0-1x YFood", "3 Mahlzeiten als Basis"],
      defaultSport: "Kein Sport"
    }
  };

  function parseDateKey(dateKey) {
    const parts = String(dateKey).split("-").map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function getDayIndex(dateKey) {
    return parseDateKey(dateKey).getDay();
  }

  function getDayPlan(dateKey) {
    return DAY_PLANS[getDayIndex(dateKey)];
  }

  function getYFoodTarget(dateKey, entry) {
    const day = getDayIndex(dateKey);
    const sport = entry && entry.sportType ? entry.sportType : "";

    if (day === 1 || day === 3) {
      return 2;
    }

    if (day === 2) {
      return sport === "Sporthalle/BFT" ? 2 : 1;
    }

    if (day === 4 || day === 5) {
      return 1;
    }

    return 0;
  }

  function getCompletedChecklistCount(entry) {
    const checklist = entry && entry.checklist ? entry.checklist : {};
    return Object.values(checklist).filter(Boolean).length;
  }

  function getSortedEntries(data) {
    const entries = data && data.entries ? data.entries : {};
    return Object.keys(entries)
      .sort()
      .map((dateKey) => entries[dateKey])
      .filter(Boolean);
  }

  function getWeightMeasurements(data) {
    return getSortedEntries(data)
      .map((entry) => ({
        date: entry.date,
        weight: Number(String(entry.weightKg).replace(",", "."))
      }))
      .filter((item) => Number.isFinite(item.weight) && item.weight > 0);
  }

  function isWeightFallingOverThree(data) {
    const lastThree = getWeightMeasurements(data).slice(-3);
    if (lastThree.length < 3) {
      return false;
    }

    return lastThree[0].weight > lastThree[1].weight && lastThree[1].weight > lastThree[2].weight;
  }

  function getWeightTrend(data, days) {
    const measurements = getWeightMeasurements(data).slice(-(days || 14));
    if (measurements.length < 2) {
      return "stabil";
    }

    const first = measurements[0].weight;
    const last = measurements[measurements.length - 1].weight;
    const diff = last - first;

    if (diff >= 0.25) {
      return "hoch";
    }
    if (diff <= -0.25) {
      return "runter";
    }
    return "stabil";
  }

  function getRecommendations(dateKey, entry, data) {
    const day = getDayIndex(dateKey);
    const checklist = entry.checklist || {};
    const recommendations = [];

    if (day === 1 || day === 3) {
      recommendations.push("Lauftag -> 2x YFood oder Extra-Snack einplanen.");
    }

    if (day === 2 && entry.sportType === "Sporthalle/BFT") {
      recommendations.push("Bei hartem Sport 2x YFood sinnvoll.");
    }

    if (day === 5) {
      recommendations.push("Bahn-Snack nicht vergessen, nicht bis zuhause warten.");
    }

    if (isWeightFallingOverThree(data)) {
      recommendations.push("Gewicht faellt ueber 3 Messungen: zusaetzlichen Snack oder YFood pruefen.");
    }

    if (!checklist.lunch && getCompletedChecklistCount(entry) > 0) {
      recommendations.push("Mittag ausgelassen: abends Spaet-Snack fest einplanen.");
    }

    if (Number(entry.stomach) <= 2) {
      recommendations.push("Magen niedrig: kleinere Portionen und mehr Fluessigkalorien nutzen.");
    }

    if (Number(entry.appetite) <= 2) {
      recommendations.push("Appetit niedrig: YFood, Kakao, Milchreis oder Joghurt statt grosse Mahlzeit.");
    }

    if (recommendations.length === 0) {
      recommendations.push("Stabil bleiben: kleine, regelmaessige Slots zaehlen mehr als perfekte Tage.");
    }

    return recommendations;
  }

  function getNextWeekRecommendation(data) {
    const entries = getSortedEntries(data)
      .filter((entry) => Boolean(
        entry.weightKg ||
        entry.notes ||
        Number(entry.yfoodCount) > 0 ||
        entry.sportType !== "Kein Sport" ||
        getCompletedChecklistCount(entry) > 0
      ))
      .slice(-14);
    if (entries.length < 3) {
      return "Starte mit 3-4 ehrlichen Tageslogs. Danach erkennt die App, ob Snack, YFood oder Routine der beste Hebel ist.";
    }

    const trend = getWeightTrend(data, 14);
    const sportDays = entries.filter((entry) => entry.sportType && entry.sportType !== "Kein Sport").length;
    const lowAppetiteDays = entries.filter((entry) => Number(entry.appetite) <= 2).length;
    const missedLunchDays = entries.filter((entry) => entry.checklist && !entry.checklist.lunch).length;

    if (trend === "runter") {
      return "Naechste Woche jeden Lauf- und Hallentag mit 2x YFood oder Extra-Snack absichern. Ziel ist ruhig, nicht perfekt.";
    }

    if (missedLunchDays >= 4) {
      return "Naechste Woche Mittag als festen Slot schuetzen. Wenn es eng wird, direkt Spaet-Snack oder fluessige Alternative einplanen.";
    }

    if (lowAppetiteDays >= 4) {
      return "Naechste Woche einfache Optionen sichtbar halten: YFood, Kakao, Milchreis, Joghurt. Kleine Portionen sind ein valider Start.";
    }

    if (sportDays >= 4) {
      return "Viele Sporttage erkannt. Plane an Sporttagen vorab 1 Extra-Slot ein, damit der Abend nicht alles auffangen muss.";
    }

    if (trend === "hoch") {
      return "Der Trend geht hoch. Behalte die aktuellen Basis-Slots bei und sichere vor allem Montag, Mittwoch und Freitag ab.";
    }

    return "Trend stabil. Fuer die naechste Woche reichen klare Basics: Fruehstueck, Mittag, Abendessen plus YFood nach Tageslogik.";
  }

  window.TrackerRules = {
    DAY_PLANS,
    parseDateKey,
    getDayIndex,
    getDayPlan,
    getYFoodTarget,
    getCompletedChecklistCount,
    getSortedEntries,
    getWeightMeasurements,
    isWeightFallingOverThree,
    getWeightTrend,
    getRecommendations,
    getNextWeekRecommendation
  };
})();

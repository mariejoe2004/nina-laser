import { beirutDayKey } from "./time.js";

export const FEEDS = [
  { sport: "Football", path: "soccer/uefa.champions", competition: "UEFA Champions League" },
  { sport: "Football", path: "soccer/uefa.europa", competition: "UEFA Europa League" },
  { sport: "Football", path: "soccer/uefa.europa.conf", competition: "UEFA Conference League" },
  { sport: "Football", path: "soccer/eng.1", competition: "Premier League" },
  { sport: "Football", path: "soccer/esp.1", competition: "La Liga" },
  { sport: "Football", path: "soccer/ita.1", competition: "Serie A" },
  { sport: "Football", path: "soccer/ger.1", competition: "Bundesliga" },
  { sport: "Football", path: "soccer/fra.1", competition: "Ligue 1" },
  { sport: "Football", path: "soccer/ksa.1", competition: "Saudi Pro League" },
  { sport: "Football", path: "soccer/tur.1", competition: "Turkish Super Lig" },
  { sport: "Basketball", path: "basketball/nba", competition: "NBA" },
  { sport: "Tennis", path: "tennis/atp", competition: "ATP" },
  { sport: "Tennis", path: "tennis/wta", competition: "WTA" },
  { sport: "Formula 1", path: "racing/f1", competition: "Formula 1" },
  { sport: "MMA", path: "mma/ufc", competition: "UFC" },
  { sport: "Ice Hockey", path: "hockey/nhl", competition: "NHL" },
];

export const SPORT_ORDER = [
  "Football",
  "Basketball",
  "Tennis",
  "Formula 1",
  "MMA",
  "Ice Hockey",
];

const SESSION_NAMES = {
  FP1: "Practice 1",
  FP2: "Practice 2",
  FP3: "Practice 3",
  Qual: "Qualifying",
  Sprint: "Sprint",
  Race: "Race",
};

function looksLikeForeignClock(text) {
  return /\b(AM|PM|ET|EST|EDT|CT|PT)\b|\d{1,2}\/\d{1,2}/.test(text || "");
}

function statusFrom(type = {}) {
  const name = type.name || "";
  if (/POSTPONED/i.test(name)) return { key: "postponed", label: "Postponed" };
  if (/CANCEL/i.test(name)) return { key: "postponed", label: "Cancelled" };
  if (type.state === "in") {
    const detail = type.shortDetail || type.detail || "";
    return {
      key: "live",
      label: detail && !looksLikeForeignClock(detail) ? detail : "Live",
    };
  }
  if (type.state === "post") return { key: "final", label: "Final" };
  return { key: "upcoming", label: "Upcoming" };
}

function personName(competitor) {
  return (
    competitor?.team?.displayName ||
    competitor?.athlete?.displayName ||
    competitor?.athlete?.shortName ||
    competitor?.roster?.displayName ||
    "TBD"
  );
}

function sideFrom(competitor) {
  return {
    name: personName(competitor),
    logo:
      competitor?.team?.logo ||
      competitor?.athlete?.flag?.href ||
      competitor?.roster?.athletes?.[0]?.flag?.href ||
      "",
    score: competitor?.score ?? "",
    winner: Boolean(competitor?.winner),
    homeAway: competitor?.homeAway || "",
  };
}

function setSummary(competitors) {
  const sets = competitors?.[0]?.linescores;
  if (!sets?.length || competitors.length < 2) return "";
  return sets
    .map((set, index) => {
      const other = competitors[1].linescores?.[index]?.value;
      if (set?.value == null || other == null) return null;
      return `${set.value}–${other}`;
    })
    .filter(Boolean)
    .join("  ");
}

function collectCompetitions(event) {
  if (event.groupings?.length) {
    return event.groupings.flatMap((group) =>
      (group.competitions || []).map((competition) => ({
        competition,
        group: group.grouping?.displayName || "",
      }))
    );
  }
  return (event.competitions || []).map((competition) => ({
    competition,
    group: "",
  }));
}

function sessionLabel(competition) {
  const abbr = competition.type?.abbreviation || "";
  return SESSION_NAMES[abbr] || "";
}

export function normalizeScoreboard(feed, data, beirutDay) {
  const matches = [];

  for (const event of data.events || []) {
    for (const item of collectCompetitions(event)) {
      const competition = item.competition;
      const start = competition.startDate || competition.date || event.date;
      if (!start) continue;
      if (beirutDayKey(start) !== beirutDay) continue;

      const sides = (competition.competitors || [])
        .map(sideFrom)
        .filter((side) => side.name && side.name !== "TBD")
        .sort((a, b) => Number(b.homeAway === "home") - Number(a.homeAway === "home"))
        .slice(0, 2);
      const session = sessionLabel(competition);
      if (!session && sides.length < 2) continue;

      const title = session || feed.sport === "Tennis" ? event.name || "" : "";
      const cardName =
        title || session || / at /i.test(event.name || "") ? "" : event.name || "";
      const detailParts = [
        item.group,
        session,
        feed.sport === "MMA" ? competition.type?.abbreviation || "" : "",
        cardName,
        competition.venue?.fullName ||
          event.venue?.fullName ||
          event.venues?.[0]?.fullName ||
          "",
      ].filter(Boolean);

      matches.push({
        id: `${feed.path}:${competition.id || event.id}:${start}`,
        sport: feed.sport,
        competition: feed.competition,
        title,
        detail: detailParts.join(" · "),
        start,
        timeValid: competition.timeValid !== false,
        status: statusFrom(competition.status?.type || event.status?.type),
        sides: feed.sport === "Formula 1" ? [] : sides,
        sets: feed.sport === "Tennis" ? setSummary(competition.competitors || []) : "",
      });
    }
  }

  return matches;
}

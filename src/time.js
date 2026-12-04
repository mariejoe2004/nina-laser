export const BEIRUT = "Asia/Beirut";

export function beirutDayKey(value) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: BEIRUT,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(value instanceof Date ? value : new Date(value));
}

export function todayInBeirut(now = new Date()) {
  return beirutDayKey(now);
}

export function addDays(ymd, days) {
  const [year, month, day] = ymd.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function compactDate(ymd) {
  return ymd.replaceAll("-", "");
}

function dateAtBeirutNoon(ymd) {
  const [year, month, day] = ymd.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, 10, 0, 0));
}

export function formatLongDate(ymd) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: BEIRUT,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(dateAtBeirutNoon(ymd));
}

export function formatKickoff(iso) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: BEIRUT,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));
}

export function formatClock(now = new Date()) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: BEIRUT,
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(now);
}

export function beirutOffset(now = new Date()) {
  const part = new Intl.DateTimeFormat("en-US", {
    timeZone: BEIRUT,
    timeZoneName: "shortOffset",
  })
    .formatToParts(now)
    .find((item) => item.type === "timeZoneName");
  return (part?.value || "GMT+2").replace("GMT", "UTC");
}

export function beirutHour(iso) {
  const hour = new Intl.DateTimeFormat("en-GB", {
    timeZone: BEIRUT,
    hour: "2-digit",
    hourCycle: "h23",
  })
    .formatToParts(new Date(iso))
    .find((part) => part.type === "hour");
  return Number(hour?.value ?? 0);
}

export const DAY_PARTS = [
  { id: "overnight", label: "After midnight", from: 0, to: 6 },
  { id: "morning", label: "Morning", from: 6, to: 12 },
  { id: "afternoon", label: "Afternoon", from: 12, to: 17 },
  { id: "evening", label: "Evening", from: 17, to: 24 },
];

export function dayPart(iso) {
  const hour = beirutHour(iso);
  return DAY_PARTS.find((part) => hour >= part.from && hour < part.to) || DAY_PARTS[0];
}

export function dayRelation(ymd, today) {
  if (ymd === today) return "Today";
  if (ymd === addDays(today, -1)) return "Yesterday";
  if (ymd === addDays(today, 1)) return "Tomorrow";
  return "";
}

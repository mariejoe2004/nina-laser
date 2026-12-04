import { useEffect, useMemo, useState } from "react";
import { loadMatches } from "./api.js";
import { SPORT_ORDER } from "./normalize.js";
import {
  addDays,
  beirutOffset,
  DAY_PARTS,
  dayPart,
  dayRelation,
  formatClock,
  formatKickoff,
  formatLongDate,
  todayInBeirut,
} from "./time.js";
import "./styles.css";

function Logo({ src, name }) {
  const [hidden, setHidden] = useState(false);
  if (!src || hidden) {
    return <span className="mark">{name.slice(0, 1)}</span>;
  }
  return <img src={src} alt="" onError={() => setHidden(true)} />;
}

function MatchCard({ match }) {
  const showScore = match.status.key === "live" || match.status.key === "final";
  const teamSport = ["Football", "Basketball", "Ice Hockey"].includes(match.sport);
  const label =
    match.sport === match.competition
      ? match.sport
      : `${match.sport} · ${match.competition}`;

  return (
    <article className={`match ${match.status.key}`}>
      <div className="when">
        <time dateTime={match.start}>
          {match.timeValid ? formatKickoff(match.start) : "Time TBC"}
        </time>
        <span className={`status ${match.status.key}`}>{match.status.label}</span>
      </div>
      <div className="match-body">
        <p className="competition">{label}</p>
        {match.title && <h3>{match.title}</h3>}
        {match.sides.length > 0 && (
          <ul className="sides">
            {match.sides.map((side) => (
              <li key={`${side.homeAway}-${side.name}`} className={side.winner ? "winner" : ""}>
                <Logo src={side.logo} name={side.name} />
                <span className="side-name">
                  {side.name}
                  {teamSport && side.homeAway === "home" && <span className="home-tag">Home</span>}
                </span>
                {showScore && side.score !== "" && side.score != null && (
                  <strong className="score">{side.score}</strong>
                )}
              </li>
            ))}
          </ul>
        )}
        {match.sets && <p className="sets">{match.sets}</p>}
        {match.detail && <p className="detail">{match.detail}</p>}
      </div>
    </article>
  );
}

export default function App() {
  const today = todayInBeirut();
  const [day, setDay] = useState(today);
  const [matches, setMatches] = useState([]);
  const [phase, setPhase] = useState("loading");
  const [warning, setWarning] = useState("");
  const [sport, setSport] = useState("All");
  const [query, setQuery] = useState("");
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    let first = true;

    const run = () => {
      if (first) setPhase("loading");
      first = false;
      loadMatches(day).then((result) => {
        if (!active) return;
        setMatches(result.matches);
        setWarning(
          result.failedJobs > 0
            ? "A few competitions did not load. Everything else for this day is listed."
            : ""
        );
        const allFailed = result.matches.length === 0 && result.failedJobs === result.jobCount;
        setPhase(allFailed ? "error" : "ready");
      });
    };

    run();
    const timer = setInterval(run, 90000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [day]);

  const relation = dayRelation(day, today);
  const sports = SPORT_ORDER.filter((name) => matches.some((match) => match.sport === name));
  const liveCount = matches.filter((match) => match.status.key === "live").length;

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return matches.filter((match) => {
      if (sport !== "All" && match.sport !== sport) return false;
      if (!needle) return true;
      const haystack = [
        match.sport,
        match.competition,
        match.title,
        match.detail,
        ...match.sides.map((side) => side.name),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [matches, query, sport]);

  const groups = DAY_PARTS.map((part) => ({
    ...part,
    matches: visible.filter((match) => dayPart(match.start).id === part.id),
  })).filter((group) => group.matches.length > 0);

  function selectDay(next) {
    setDay(next);
    setSport("All");
    setQuery("");
    setPhase("loading");
  }

  return (
    <div className="page">
      <header className="top">
        <div>
          <p className="eyebrow">Lebanon · Asia/Beirut</p>
          <h1>Match Day</h1>
          <p className="date-line">
            {relation && <span className="relation">{relation}</span>}
            {formatLongDate(day)}
          </p>
        </div>
        <div className="clock" aria-live="polite">
          <span>Beirut now</span>
          <strong>{formatClock(now)}</strong>
          <span>{beirutOffset(now)}</span>
        </div>
      </header>

      <section className="controls">
        <div className="day-switch">
          <button type="button" onClick={() => selectDay(addDays(day, -1))}>
            Previous
          </button>
          <button type="button" className="today" onClick={() => selectDay(today)}>
            Today
          </button>
          <button type="button" onClick={() => selectDay(addDays(day, 1))}>
            Next
          </button>
        </div>
        <label className="date-field">
          <span>Pick a day</span>
          <input
            type="date"
            value={day}
            onChange={(event) => selectDay(event.target.value)}
          />
        </label>
        <label className="search-field">
          <span>Find a team or event</span>
          <input
            type="search"
            value={query}
            placeholder="Milan, NBA, qualifying…"
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </section>

      <div className="summary">
        <p>
          {phase === "loading"
            ? "Checking the card…"
            : visible.length === matches.length
              ? `${matches.length} ${matches.length === 1 ? "event" : "events"} on this Beirut day`
              : `${visible.length} shown · ${matches.length} on this Beirut day`}
          {phase !== "loading" && liveCount > 0 && sport === "All" && !query && (
            <span className="live-count">{liveCount} live</span>
          )}
        </p>
        {warning && phase === "ready" && <p className="warning">{warning}</p>}
      </div>

      {sports.length > 0 && (
        <div className="sports" role="tablist" aria-label="Sports">
          <button
            type="button"
            className={sport === "All" ? "on" : ""}
            onClick={() => setSport("All")}
          >
            All
          </button>
          {sports.map((name) => (
            <button
              key={name}
              type="button"
              className={sport === name ? "on" : ""}
              onClick={() => setSport(name)}
            >
              {name}
            </button>
          ))}
        </div>
      )}

      <main>
        {phase === "loading" && (
          <p className="empty">Gathering football, basketball, tennis, Formula 1, UFC, and hockey.</p>
        )}
        {phase === "error" && (
          <p className="empty">
            The fixture list could not be loaded. Check the connection and try again.
          </p>
        )}
        {phase === "ready" && groups.length === 0 && (
          <p className="empty">
            {query
              ? "Nothing matches that search on this day."
              : "No matches from the covered competitions on this day. Check the next day — evening kickoffs in Europe and late NBA games move with the Beirut clock."}
          </p>
        )}
        {phase !== "loading" &&
          groups.map((group) => (
            <section key={group.id} className="sport-block">
              <h2>
                {group.label}
                <span>{group.matches.length}</span>
              </h2>
              <div className="list">
                {group.matches.map((match) => (
                  <MatchCard key={match.id} match={match} />
                ))}
              </div>
            </section>
          ))}
      </main>

      <footer>
        Times use the Asia/Beirut clock. Covered competitions: Champions League, Europa League,
        Conference League, Premier League, La Liga, Serie A, Bundesliga, Ligue 1, Saudi Pro League,
        Turkish Super Lig, NBA, ATP, WTA, Formula 1, UFC, and NHL.
      </footer>
    </div>
  );
}

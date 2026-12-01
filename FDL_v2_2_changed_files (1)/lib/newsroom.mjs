import { analyzeSeason } from "./analysis.mjs";
import { verifySeason, group } from "./engine.mjs";
const fixed = (x) => Number(x).toFixed(2);
export function packet({
  active,
  season: s,
  players,
  verifiedAt,
  reportWeek: w,
}) {
  if (
    String(s.league.season) !== String(active) ||
    !verifiedAt ||
    !Number.isFinite(Date.parse(verifiedAt))
  )
    throw Error("Unverified snapshot identity or timestamp");
  if (
    w !== (s.finalWeek ?? s.completed) ||
    Object.keys(s.weeks).some((k) => +k > w)
  )
    throw Error("Use the frozen final-week backup");
  verifySeason(s);
  s = structuredClone(s); // The existing analytics annotate rows with optimal totals.
  const a = analyzeSeason(s, players),
    names = Object.fromEntries(s.teams.map((t) => [t.roster_id, t.team_name]));
  const pn = (k) => players[k]?.[0] || String(k),
    rows = s.weeks[w];
  const previous =
    w > 1 && w <= 14
      ? analyzeSeason(
          {
            ...s,
            completed: w - 1,
            weeks: Object.fromEntries(
              Object.entries(s.weeks).filter(([k]) => +k < w),
            ),
          },
          players,
        )
      : null;
  const teams = a.arr.map((t) => ({
    id: t.id,
    name: names[t.id],
    priorPower: previous?.stats[t.id]?.powerRank ?? null,
    record: t.record,
    pf: fixed(t.pf),
    pa: fixed(t.pa),
    power: t.powerRank,
    expected: fixed(t.expected),
    wins: t.w,
    ties: t.t,
    ppg: fixed(t.ppg),
    history: t.weekly,
  }));
  const games = group(rows).map((pair) =>
    pair.map((r) => ({
      id: r.roster_id,
      name: names[r.roster_id],
      points: fixed(r.points),
      stars: r.starters
        .map((k, i) => [pn(k), r.starters_points[i]])
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3),
    })),
  );
  const bench = rows
    .flatMap((r) =>
      Object.entries(r.players_points)
        .filter(([k]) => !r.starters.includes(k))
        .map(([k, p]) => [pn(k), names[r.roster_id], p]),
    )
    .sort((a, b) => b[2] - a[2])
    .slice(0, 6);
  const upcoming =
      s.schedule[w + 1] ||
      [...(s.bracket || []), ...(s.losers || [])]
        .filter((g) => w >= 14 && w < 17 && g.r === w - 13 && g.t1 && g.t2)
        .map((g) => [g.t1, g.t2]),
    picks = s.picks.filter((p) => +p.season === +s.league.season + 1);
  const rosterDesk = s.teams.map((team) => {
    const t = a.stats[team.roster_id],
      r = s.rosters.find((x) => x.roster_id === team.roster_id),
      row = rows.find((x) => x.roster_id === team.roster_id);
    return {
      id: t.id,
      weeklyOptimal: fixed(row._opt),
      actual: fixed(row.points),
      seasonMaxPF: fixed(t.maxpf),
      usedFAAB: r.settings.waiver_budget_used ?? null,
      starterMVP: [pn(t.mvp[0]), fixed(t.mvp[1])],
      roster: r.players.map(pn),
    };
  });
  const odds = forecast(teams, s.schedule, w);
  return {
    year: s.league.season,
    week: w,
    league: s.league.league_id,
    verifiedAt,
    rosterDesk,
    teams,
    games,
    bench,
    leaders: rows
      .flatMap((r) =>
        r.starters
          .map((k, i) => [pn(k), names[r.roster_id], r.starters_points[i]])
          .filter((x) => x[0] !== "0"),
      )
      .sort((a, b) => b[2] - a[2])
      .slice(0, 6),
    upcoming,
    picks,
    odds,
    bracket: s.bracket,
    consolationBracket: s.losers,
    trades: s.trades.filter((t) => +t.leg === w),
    adds: s.moves.adds
      .filter((t) => +t.week === w)
      .map((t) => [names[t.roster_id], pn(t.player_id), t.faab_bid]),
    drops: s.moves.drops
      .filter((t) => +t.week === w)
      .map((t) => [names[t.roster_id], pn(t.player_id)]),
  };
}
function forecast(teams, schedule, w) {
  if (w >= 14) return null;
  const remaining = Array.from(
    { length: 14 - w },
    (_, i) => schedule[w + i + 1],
  );
  if (remaining.some((p) => p?.length !== 6 || new Set(p.flat()).size !== 12))
    throw Error("Incomplete remaining schedule");
  let seed = 317;
  const random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const hits = Object.fromEntries(teams.map((t) => [t.id, [0, 0]]));
  for (let n = 0; n < 5000; n++) {
    const state = Object.fromEntries(
      teams.map((t) => [t.id, { ...t, w: t.wins + t.ties / 2, p: +t.pf }]),
    );
    for (const pairs of remaining)
      for (const ids of pairs) {
        const [a, b] = ids.map((i) => state[i]),
          draw = (t) => t.history[Math.floor(random() * t.history.length)],
          x = draw(a),
          y = draw(b);
        a.p += x;
        b.p += y;
        a.w += x === y ? 0.5 : +(x > y);
        b.w += x === y ? 0.5 : +(y > x);
      }
    Object.values(state)
      .sort((a, b) => b.w - a.w || b.p - a.p || a.id - b.id)
      .slice(0, 6)
      .forEach((t, i) => {
        hits[t.id][0]++;
        if (i < 2) hits[t.id][1]++;
      });
  }
  return Object.fromEntries(
    Object.entries(hits).map(([k, v]) => [
      k,
      v.map((x) => (x / 50).toFixed(1) + "%"),
    ]),
  );
}
export function assignments(p) {
  return [
    "lead",
    ...p.games.map((_, i) => "game" + i),
    "awards",
    "race",
    ...p.teams.map((t) => "beat" + t.id),
    ...p.upcoming.map((_, i) => "preview" + i),
    "offseason",
    "draft",
    "editorial",
  ];
}
export function validate(p, copy) {
  const seen = new Set();
  for (const key of assignments(p)) {
    const a = copy[key];
    if (
      !a ||
      typeof a.title !== "string" ||
      !a.title.trim() ||
      a.title.length > 110 ||
      typeof a.body !== "string" ||
      a.body.trim().split(/\s+/).length <
        (key === "lead" || key === "editorial" ? 80 : 22) ||
      a.body.length > (key === "lead" || key === "editorial" ? 2200 : 1150) ||
      seen.has(a.body)
    )
      throw Error("Copy desk hold: " + key);
    seen.add(a.body);
  }
  return copy;
}

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { packet, validate } from "../lib/newsroom.mjs";
import { printIssue } from "../lib/press.mjs";
import { runDesk } from "../lib/editor-job.mjs";
import { weeklyCycle, deskWindow, signature } from "../lib/weekly-cycle.mjs";
const read = (f) =>
  JSON.parse(fs.readFileSync("editorial/week12/" + f + ".json"));
const backup = read("backup-reconstruction"),
  facts = read("packet"),
  copy = read("copy");
const fresh = () => structuredClone(backup);
function store() {
  const map = new Map();
  return {
    map,
    get: async (k) => map.get(k),
    getMetadata: async (k) => map.has(k),
    setJSON: async (k, v, o) => {
      if (o?.onlyIfNew && map.has(k)) return { modified: false };
      map.set(k, v);
      return { modified: true };
    },
    set: async (k, v, o) => {
      if (o?.onlyIfNew && map.has(k)) return { modified: false };
      map.set(k, v);
      return { modified: true };
    },
  };
}
test("frozen Week 12 packet reproduces from reconciled post-publication snapshot", () => {
  assert.deepEqual(packet(fresh()), facts);
  const rows = read("matchups"),
    official = read("rosters");
  for (const r of rows) {
    const t = facts.games.flat().find((x) => x.id === r.roster_id);
    assert.equal(+t.points, r.points);
    const partner = rows.find((x) => x.matchup_id === r.matchup_id && x !== r);
    assert.ok(
      facts.games.some(
        (g) =>
          g.some((x) => x.id === r.roster_id) &&
          g.some((x) => x.id === partner.roster_id),
      ),
    );
  }
  for (const t of facts.teams) {
    const s = official.find((r) => r.roster_id === t.id).settings;
    assert.equal(t.wins, s.wins);
    assert.equal(t.pf, (s.fpts + s.fpts_decimal / 100).toFixed(2));
  }
  assert.equal(facts.games.length, 6);
  assert.equal(facts.teams.length, 12);
  assert.equal(facts.upcoming.length, 6);
  assert.equal(facts.trades.length, 0);
  assert.equal(facts.adds.length, 4);
  assert.equal(facts.drops.length, 5);
  assert.equal(facts.games[1][0].points, "246.64");
  assert.equal(facts.leaders[0][0], "Jahmyr Gibbs");
});
test("prior edition movement, upcoming schedule and all three rounds", () => {
  assert.equal(facts.teams.find((t) => t.id === 8).priorPower, 4);
  assert.equal(facts.teams.find((t) => t.id === 8).power, 3);
  const raw = read("matchups_13");
  for (const ids of facts.upcoming) {
    assert.equal(
      ...ids.map((i) => raw.find((r) => r.roster_id === i).matchup_id),
    );
  }
  const traded = read("traded_picks");
  assert.equal(facts.picks.length, 36);
  for (const p of facts.picks) {
    const match = traded.find(
      (r) =>
        r.season === p.season &&
        r.round === p.round &&
        r.roster_id === p.original_roster_id,
    );
    assert.equal(
      p.current_owner_roster_id,
      match?.owner_id ?? p.original_roster_id,
    );
  }
});
test("incomplete, contradictory and future facts hold the issue", () => {
  let b = fresh();
  b.season.weeks[13] = b.season.weeks[12];
  assert.throws(() => packet(b), /frozen/);
  b = fresh();
  b.season.weeks[12].pop();
  assert.throws(() => packet(b));
  b = fresh();
  b.season.rosters[0].settings.fpts++;
  assert.throws(() => packet(b), /reconcile/);
});
test("nine pages, six previews and no executable team or model HTML", () => {
  const c = structuredClone(copy);
  c.lead.title = "<script>alert(1)</script>";
  const html = printIssue(facts, c, "review");
  assert.ok(html.includes("&lt;script&gt;"));
  assert.ok(!html.includes("<script>"));
  assert.equal(html.split("<section>").length - 1, 9);
  delete c.preview5;
  assert.throws(() => validate(facts, c), /preview5/);
  assert.throws(() => validate(facts, { ...copy, beat2: copy.beat1 }), /hold/);
});
test("only the current final week is eligible and historical archive triggers no paid calls", async () => {
  assert.ok(deskWindow(new Date("2026-12-01T12:15:00Z")));
  assert.ok(!deskWindow(new Date("2026-12-01T11:45:00Z")));
  const s = store();
  await weeklyCycle(
    s,
    { active: "2026", seasons: { 2026: backup.season } },
    new Date("2026-12-01T13:00:00Z"),
    {},
    () => assert.fail(),
  );
  assert.equal(s.map.size, 0);
});
test("API failure or uncertain timeout is held, re-entry never bills again", async () => {
  process.env.OPENAI_API_KEY = "mock";
  try {
    for (const error of [new Error("timeout"), null]) {
      const s = store();
      let calls = 0;
      const request = async () => {
        calls++;
        if (error) throw error;
        return new Response(null, { status: 429 });
      };
      await assert.rejects(runDesk(s, fresh(), "draft", request));
      await runDesk(s, fresh(), "draft", request);
      assert.equal(calls, 1);
      assert.equal(s.map.get("editorial/2026-12/status").state, "held");
      assert.equal(s.map.get("reports/2026-week-12.html"), undefined);
    }
  } finally {
    delete process.env.OPENAI_API_KEY;
  }
});
test("reviewed draft remains private until publisher releases it", async () => {
  process.env.OPENAI_API_KEY = "mock";
  try {
    const expanded = structuredClone(copy);
    for (const [k,a] of Object.entries(expanded)) if (/^(game|beat|preview)/.test(k)) a.body += " " + Array(65).fill("fixture").join(" ");
    const s = store(),
      queue = [
        expanded,
        { pass: true, reasons: [], reviewedKeys: Object.keys(copy) },
      ];
    const request = async () =>
      Response.json({
        status: "completed",
        output: [
          {
            content: [
              { type: "output_text", text: JSON.stringify(queue.shift()) },
            ],
          },
        ],
      });
    await Promise.all([
      runDesk(s, fresh(), "draft", request, async () => new Uint8Array()),
      runDesk(s, fresh(), "draft", request, async () => new Uint8Array()),
    ]);
    assert.equal(queue.length, 0);
    assert.equal(
      s.map.get("editorial/2026-12/ready").signature,
      signature(facts),
    );
    assert.ok(!s.map.has("reports/2026-week-12.html"));
  } finally {
    delete process.env.OPENAI_API_KEY;
  }
});
import { revise } from "../lib/corrections.mjs";
test("correction stage preserves exact original and backup, approval switches one version, rollback restores original", async () => {
  const s = store(),
    original = "exact original from Blob, including whitespace\n",
    id = "2026-week-12",
    key = "reports/" + id + ".html",
    args = { year: "2026", w: 12 };
  s.getWithMetadata = async (k) =>
    s.map.has(k) ? { data: s.map.get(k), etag: "sample" } : null;
  await s.set(key, original);
  await s.setJSON("backups/" + id + ".json", fresh());
  const result = await revise(s, {
    ...args,
    action: "stage",
    copyData: copy,
    label: "Revised December 1, 2026",
  });
  assert.equal(s.map.get(key), original);
  assert.ok([...s.map.values()].filter((v) => v === original).length === 2);
  await assert.rejects(
    revise(s, { ...args, action: "approve", approvedDigest: "a".repeat(64) }),
  );
  await revise(s, {
    ...args,
    action: "approve",
    approvedDigest: result.digest,
  });
  assert.equal(s.map.get("editorial/2026-12/published").digest, result.digest);
  await revise(s, { ...args, action: "rollback" });
  assert.equal(s.map.get("editorial/2026-12/published").digest, null);
  assert.equal(s.map.get(key), original);
  assert.deepEqual(s.map.get("backups/" + id + ".json"), backup);
});
test("Tuesday press time publishes a prepared issue once, holds changed facts", async () => {
  const now = new Date("2026-12-08T13:00:00Z"),
    early = new Date("2026-12-08T12:45:00Z");
  const b = fresh();
  b.season.league.season = "2027";
  b.active = "2027";
  const next = {
    active: "2027",
    seasons: { 2027: b.season },
    players: b.players,
    verifiedAt: b.verifiedAt,
  };
  const env = { FDL_EDITORIAL_PRODUCTION: "yes", EDITOR_MODE: "auto" },
    root = "editorial/2027-12",
    pub = "reports/2027-week-12.html";
  const { createHash } = await import("node:crypto");
  for (const changed of [false, true]) {
    const s = store();
    await s.setJSON(root + "/ready", {
      signature: signature(packet(b)),
      digest: createHash("sha256").update("reviewed").digest("hex"),
    });
    await s.set(root + "/preview.html", "reviewed");
    await weeklyCycle(s, next, early, env);
    assert.ok(!s.map.has(pub));
    if (changed) {
      let other = structuredClone(next);
      other.seasons["2027"].teams[0].team_name += " amended";
      await assert.rejects(weeklyCycle(s, other, now, env), /Source changed/);
      assert.ok(!s.map.has(pub));
    } else {
      await weeklyCycle(s, next, now, env);
      await weeklyCycle(s, next, now, env);
      assert.equal(s.map.get(pub), "reviewed");
    }
  }
});

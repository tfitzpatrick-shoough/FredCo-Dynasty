import { reportDue, eastern } from "./engine.mjs";
import { packet } from "./newsroom.mjs";
import { createHash } from "node:crypto";
export function deskWindow(now) {
  const d = eastern(now);
  return reportDue(now) || (d.weekday === "Tue" && +d.hour === 7);
}
export function signature(p) {
  const { verifiedAt, ...facts } = p;
  return createHash("sha256").update(JSON.stringify(facts)).digest("hex");
}
export async function weeklyCycle(
  s,
  next,
  now,
  env = process.env,
  request = fetch,
) {
  if (!deskWindow(now)) return;
  const year = next.active,
    v = next.seasons[year],
    week = v.finalWeek ?? v.completed;
  if (!week || +year < 2026 || (+year === 2026 && week <= 12)) return;
  const id = year + "-week-" + String(week).padStart(2, "0"),
    root = "editorial/" + year + "-" + week;
  if (await s.getMetadata("reports/" + id + ".html")) return;
  const backup = {
    active: year,
    season: v,
    players: next.players,
    verifiedAt: next.verifiedAt,
    reportWeek: week,
  };
  await s.setJSON(root + "/input", backup, { onlyIfNew: true });
  if (reportDue(now))
    await s.setJSON("backups/" + id + ".json", backup, { onlyIfNew: true });
  const ready = await s.get(root + "/ready", { type: "json" });
  if (
    ready &&
    reportDue(now) &&
    env.EDITOR_MODE === "auto" &&
    env.FDL_EDITORIAL_PRODUCTION === "yes"
  ) {
    const frozen = await s.get("backups/" + id + ".json", { type: "json" });
    if (
      signature(packet(frozen)) !== ready.signature ||
      signature(packet(backup)) !== ready.signature
    )
      throw Error("Source changed after writing; review required");
    const html = await s.get(root + "/preview.html");
    if (
      !html ||
      createHash("sha256").update(html).digest("hex") !== ready.digest
    )
      throw Error("Staged preview changed");
    await s.set("reports/" + id + ".html", html, { onlyIfNew: true });
    await s.setJSON(root + "/status", { state: "published" });
    return;
  }
  if (ready || (await s.getMetadata(root + "/attempt"))) return;
  if (
    !env.EDITOR_TRIGGER ||
    !["draft", "auto"].includes(env.EDITOR_MODE) ||
    env.FDL_EDITORIAL_PRODUCTION !== "yes"
  ) {
    await s.setJSON(root + "/status", { state: "awaiting manual edition" });
    return;
  }
  const r = await request(
    new URL(
      "/.netlify/functions/editor-background",
      "https://fredco-dynasty2024.netlify.app",
    ),
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.EDITOR_TRIGGER,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ year, week }),
      signal: AbortSignal.timeout(4000),
    },
  );
  if (!r.ok) throw Error("Worker HTTP " + r.status);
}

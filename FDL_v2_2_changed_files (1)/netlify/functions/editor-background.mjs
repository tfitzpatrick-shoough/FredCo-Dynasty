import { store } from "../../lib/store.mjs";
import { runDesk } from "../../lib/editor-job.mjs";
import { deskWindow } from "../../lib/weekly-cycle.mjs";
export default async (req) => {
  if (
    req.method !== "POST" ||
    !process.env.EDITOR_TRIGGER ||
    req.headers.get("authorization") !== "Bearer " + process.env.EDITOR_TRIGGER
  )
    return new Response(null, { status: 403 });
  if (process.env.FDL_EDITORIAL_PRODUCTION !== "yes" || !deskWindow(new Date()))
    return;
  const s = store(),
    { year, week } = await req.json(),
    current = await s.get("current", { type: "json" });
  if (
    year !== current?.active ||
    week !==
      (current.seasons[year].finalWeek ?? current.seasons[year].completed) ||
    (+year === 2026 && week <= 12)
  )
    return;
  const id = year + "-week-" + String(week).padStart(2, "0");
  if (await s.getMetadata("reports/" + id + ".html")) return;
  const b = await s.get("editorial/" + year + "-" + week + "/input", {
    type: "json",
  });
  try {
    if (!b) throw Error("Frozen editorial input missing");
    await runDesk(s, b, process.env.EDITOR_MODE);
  } catch (e) {
    await s.setJSON("editorial/" + year + "-" + week + "/status", {
      state: "held",
      reason: e.message,
    });
    throw e;
  }
};

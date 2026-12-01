// Run locally after linking the production site. No public write route.
import { getStore } from "@netlify/blobs";
import { revise } from "../lib/corrections.mjs";
import fs from "node:fs";
import { signature } from "../lib/weekly-cycle.mjs";
import { packet } from "../lib/newsroom.mjs";

const [action, year, weekText, copyFile, label] = process.argv.slice(2),
  w = Number(weekText);
if (
  !["inspect", "stage", "approve", "rollback"].includes(action) ||
  !/^20\d\d$/.test(year) ||
  !Number.isInteger(w) ||
  w < 1 ||
  w > 17
)
  throw Error("Use stage, approve or rollback, then year and week");
const s = getStore({
  name: "fdl-hq-v2",
  siteID: process.env.NETLIFY_SITE_ID,
  token: process.env.NETLIFY_AUTH_TOKEN,
  consistency: "strong",
});

if (action === "inspect") {
  const root = "editorial/" + year + "-" + w,
    id = year + "-week-" + String(w).padStart(2, "0");
  const b =
    (await s.get("backups/" + id + ".json", { type: "json" })) ||
    (await s.get(root + "/input", { type: "json" }));
  if (!b) throw Error("No frozen issue input available");
  fs.writeFileSync("desk-packet.json", JSON.stringify(packet(b), null, 2));
  const c = await s.get(root + "/copy", { type: "json" });
  if (c) fs.writeFileSync("desk-copy.json", JSON.stringify(c, null, 2));
  console.log(
    "Status:",
    await s.get(root + "/status"),
    "Review:",
    await s.get(root + "/audit"),
  );
} else {
  if (
    action === "stage" &&
    year === "2026" &&
    w === 12 &&
    copyFile.replaceAll("\\", "/").endsWith("editorial/week12/copy.json")
  ) {
    const b = await s.get("backups/2026-week-12.json", { type: "json" });
    if (
      !b ||
      signature(packet(b)) !==
        signature(JSON.parse(fs.readFileSync("editorial/week12/packet.json")))
    )
      throw Error(
        "Frozen facts differ from the reviewed reconstruction. Run inspect, reconcile differences, and stage edited copy under a new filename.",
      );
  }
  const result = await revise(s, {
    action,
    year,
    w,
    copyData: action === "stage" ? JSON.parse(fs.readFileSync(copyFile)) : null,
    approvedDigest: copyFile,
    label,
  });
  if (result) {
    fs.writeFileSync("staged-" + result.digest + ".html", result.html);
    console.log("Review staged HTML. Approval digest:", result.digest);
  }
}

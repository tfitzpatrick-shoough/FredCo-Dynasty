import { createHash } from "node:crypto";
import { packet } from "./newsroom.mjs";
import { printIssue } from "./press.mjs";
export async function revise(
  s,
  { action, year, w, copyData, approvedDigest, label },
) {
  const id = year + "-week-" + String(w).padStart(2, "0"),
    root = "editorial/" + year + "-" + w,
    hash = (x) => createHash("sha256").update(x).digest("hex");
  const original = await s.get("reports/" + id + ".html"),
    backup = await s.get("backups/" + id + ".json", { type: "json" });
  if (year === "2026" && w === 12 && !original)
    throw Error("Original Week 12 HTML missing; inspect the production store");
  if (!backup) throw Error("Immutable data backup missing");
  const pointer = await s.getWithMetadata(root + "/published", {
    type: "json",
  });
  async function select(digest) {
    const event = {
      digest,
      previous: pointer?.data?.digest || null,
      at: new Date().toISOString(),
      action,
    };
    await s.setJSON(root + "/events/" + event.at + "-" + action, event, {
      onlyIfNew: true,
    });
    const result = await s.setJSON(root + "/published", event, {
      ...(pointer ? { onlyIfMatch: pointer.etag } : { onlyIfNew: true }),
    });
    if (!result.modified)
      throw Error(
        "Concurrent change. Inspect current version before retrying.",
      );
  }
  if (action === "stage") {
    if (!label)
      throw Error(
        "Supply the original publication date and actual correction date label",
      );
    const p = packet(backup),
      copy = copyData,
      html = printIssue(p, copy, label),
      digest = hash(html);
    if (original)
      await s.set(root + "/versions/" + hash(original), original, {
        onlyIfNew: true,
      });
    await s.set(root + "/versions/" + digest, html, { onlyIfNew: true });
    await s.setJSON(
      root + "/review/" + digest,
      {
        original: original ? hash(original) : null,
        backup: hash(JSON.stringify(backup)),
        at: new Date().toISOString(),
        copy,
      },
      { onlyIfNew: true },
    );
    return { digest, html };
  } else if (action === "approve") {
    const digest = approvedDigest;
    if (!/^[a-f0-9]{64}$/.test(digest || ""))
      throw Error("Supply the reviewed digest");
    const audit = await s.get(root + "/review/" + digest, { type: "json" }),
      html = await s.get(root + "/versions/" + digest);
    if (
      !html ||
      hash(html) !== digest ||
      !audit ||
      audit.backup !== hash(JSON.stringify(backup)) ||
      audit.original !== (original ? hash(original) : null)
    )
      throw Error("Original, staged issue or backup changed");
    if (!original) {
      const added = await s.set("reports/" + id + ".html", html, {
        onlyIfNew: true,
      });
      if (!added.modified)
        throw Error("Another edition won publication; review again");
    } else if (pointer?.data?.digest !== digest) await select(digest);
    await s.setJSON(root + "/copy", audit.copy);
  } else {
    if (!original || !pointer?.data?.digest)
      throw Error("No active correction to roll back");
    const previous = pointer.data.previous || null;
    await select(previous);
    const prior = previous
      ? await s.get(root + "/review/" + previous, { type: "json" })
      : null;
    await s.setJSON(root + "/copy", prior?.copy || {});
  }
}

import { store, reportKey } from "../../lib/store.mjs";
import { parseSpecial, specialKey } from "../../lib/specials.mjs";
export default async (req) => {
  if (req.method !== "GET")
    return new Response("Method not allowed", { status: 405 });
  const url = new URL(req.url);
  if (url.searchParams.has("special")) {
    const plan = parseSpecial(url.searchParams.get("special"));
    if (!plan) return new Response("Invalid special edition", { status: 400 });
    const html = await store().get(specialKey(plan.id));
    if (!html)
      return new Response("Special edition not published yet.", {
        status: 404,
      });
    return new Response(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-cache, must-revalidate",
        "Content-Disposition": `${url.searchParams.get("download") === "1" ? "attachment" : "inline"}; filename="Sunday-Scroll-${plan.id}.html"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
  const year = url.searchParams.get("year"),
    week = Number(url.searchParams.get("week"));
  if (
    !/^20\d{2}$/.test(year || "") ||
    !Number.isInteger(week) ||
    week < 1 ||
    week > 17
  )
    return new Response("Invalid season or week", { status: 400 });
  const s = store(),
    id = year + "-" + week,
    pointer = await s.get("editorial/" + id + "/published", { type: "json" });
  const html =
    (pointer?.digest &&
      (await s.get("editorial/" + id + "/versions/" + pointer.digest))) ||
    (await s.get(reportKey(year, week)));
  if (!html) return new Response("Report not published yet.", { status: 404 });
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-cache, must-revalidate",
      "Content-Disposition": `${url.searchParams.get("download") === "1" ? "attachment" : "inline"}; filename="Sunday-Scroll-${year}-Week-${week}.html"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
};

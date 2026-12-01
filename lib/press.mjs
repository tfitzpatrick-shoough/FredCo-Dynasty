import { validate } from "./newsroom.mjs";
const esc = (v) =>
  String(v ?? "").replace(
    /[<>&"']/g,
    (c) =>
      ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const table = (heads, rows) =>
  "<table><thead><tr>" +
  heads.map((x) => "<th>" + esc(x) + "</th>").join("") +
  "</tr></thead><tbody>" +
  rows
    .map(
      (r) =>
        "<tr>" + r.map((x) => "<td>" + esc(x) + "</td>").join("") + "</tr>",
    )
    .join("") +
  "</tbody></table>";
export function printIssue(p, copy, date) {
  validate(p, copy);
  const story = (k, caption = "") =>
    "<article><h3>" +
    esc(copy[k].title) +
    "</h3>" +
    (caption ? '<div class="caption">' + esc(caption) + "</div>" : "") +
    "<p>" +
    esc(copy[k].body) +
    "</p></article>";
  const nm = (id) => p.teams.find((t) => t.id === id)?.name || "Pending";
  const box = (g) =>
    table(
      ["Franchise", "Final", "Leading starter", "Points"],
      g.map((t) => [t.name, t.points, ...t.stars[0]]),
    );
  const all = p.games.flat().sort((a, b) => +b.points - a.points);
  const graphic =
    '<div class="race">' +
    all
      .map(
        (t) =>
          "<div><span>" +
          esc(t.name) +
          '</span><i style="width:' +
          Math.max(0, (100 * t.points) / all[0].points) +
          '%"></i><b>' +
          esc(t.points) +
          "</b></div>",
      )
      .join("") +
    "</div>";
  const pages = [];
  const page = (section, title, body) =>
    pages.push(
      '<section><div class="folio">Frederick, Maryland <span>' +
        esc(date) +
        "</span> Week " +
        esc(p.week) +
        "</div><header>The Sunday Scroll</header><small>" +
        esc(section) +
        "</small><h2>" +
        esc(title) +
        "</h2>" +
        body +
        "<footer>INDEPENDENT COVERAGE OF THE FREDERICK DYNASTY LEAGUE <b>" +
        String(pages.length + 1).padStart(2, "0") +
        "</b></footer></section>",
    );
  page(
    "The front page • Sports desk",
    copy.lead.title,
    '<p class="lead">' +
      esc(copy.lead.body) +
      "</p><h4>The week in twelve scores</h4>" +
      graphic + '<h4>Inside this edition</h4><div class="teasers">' +
      [['The game ball',copy.awards.title],['The playoff desk',copy.race.title],['The back page',copy.editorial.title]].map(([label,title])=>'<div><small>'+esc(label)+'</small><strong>'+esc(title)+'</strong></div>').join('')+'</div>', 
  );
  for (let i = 0; i < p.games.length; i += 3)
    page(
      "Around the league",
      i===0?"The Sunday scorebook":"The rest of the scorebook",
      p.games
        .slice(i, i + 3)
        .map((g, j) => box(g) + story("game" + (i + j)))
        .join(""),
    );
  page(
    "Awards & the benchwarmer hall of shame",
    "The game balls and the clipboard",
    story("awards") +
      table(["Weekly starter leaders", "Franchise", "Points"], p.leaders) +
      "<h4>The bench register</h4>" +
      table(["Non-starter", "Franchise", "Points"], p.bench) +
      "<aside>Recorded non-starter points. Historical lock, reserve and taxi eligibility can limit any lineup comparison.</aside>",
  );
  page(
    "Standings • Dynasty power rankings • Playoff watch",
    "Who gets a chair?",
    table(
      [
        "Seed",
        "Franchise",
        "W–L–T",
        "PF",
        "Power (prior)",
        "Exp W",
        "Playoffs",
        "Bye",
      ],
      p.teams.map((t, i) => [
        i + 1,
        t.name,
        [t.wins, t.record.length - t.wins - t.ties, t.ties].join("–"),
        t.pf,
        t.power + " (" + (t.priorPower ?? "—") + ")",
        t.expected,
        ...(p.odds?.[t.id] || ["—", "—"]),
      ]),
    ) +
      story("race") +
      "<aside>Power ranks blend season all-play (60%) and the last three weeks (40%). Expected wins compare every weekly score with the other eleven. Forecasts use 5,000 seeded draws from each team’s scoring history, remaining opponents, then record and PF. No injury adjustment. Rounded endpoints do not establish a clinch.</aside>",
  );
  for (let i = 0; i < 12; i += 6)
    page(
      "The front office • Franchise files",
      i ? "The chasing six" : "Inside the top six",
      '<div class="columns">' +
        p.teams
          .slice(i, i + 6)
          .map((t) =>
            story(
              "beat" + t.id,
              "Season PF " +
                t.pf +
                "  •  Last four " +
                t.record.slice(-4).split("").join(" "),
            ),
          )
          .join("") +
        "</div>",
    );
  page(
    "Looking ahead • Forecasts are editorial judgments",
    p.week === 17 ? "The winter desk" : "Next Sunday’s business",
    '<div class="columns">' +
      p.upcoming
        .map((g, i) =>
          story(
            "preview" + i,
            "Points per game · " +
              g.map((id) => nm(id).trim()+" "+p.teams.find((t) => t.id === id)?.ppg).join(" / "),
          ),
        )
        .join("") +
      "</div>" +
      story("offseason"),
  );
  const maxpf = id => Number(p.rosterDesk.find(r=>r.id===id)?.seasonMaxPF);
  const draft = [...p.teams.slice(6).sort((a,b)=>maxpf(a.id)-maxpf(b.id)), ...p.teams.slice(0,6).reverse()]
    .map((t, i) => [
      i + 1,
      t.name,
      ...[1, 2, 3].map((r) =>
        nm(
          p.picks.find((x) => x.original_roster_id === t.id && x.round === r)
            ?.current_owner_roster_id,
        ),
      ),
    ]);
  page(
    "Rookie draft central • Opinion",
    "Tomorrow’s owners",
    table(["Slot*", "Original", "First", "Second", "Third"], draft) +
      "<aside>*Provisional: current non-playoff teams sorted by Max PF; playoff slots illustrated by reverse seed until playoff finish.</aside>" +
      story("draft") +
      story("editorial") +
      "<aside>Sources: Sleeper league " +
      esc(p.league) +
      ", verified through Week " +
      esc(p.week) +
      " as of " +
      esc(p.verifiedAt) +
      ". Franchise names follow the weekly ledger. Reporting, awards and forecasts are desk judgments.</aside>",
  );
  return (
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Sunday Scroll | ' +
    esc(p.year) +
    " Week " +
    esc(p.week) +
    "</title><style>" +
    css +
    '</style><nav><a href="https://fredco-dynasty2024.netlify.app/">League HQ</a><button type="button" onclick="window.print()">Print / Save as PDF</button></nav><main>' +
    pages.join("") +
    "</main></html>"
  );
}
const css = `*{box-sizing:border-box}nav{max-width:820px;margin:12px auto;display:flex;justify-content:space-between;align-items:center;padding:0 12px;font:14px Arial}nav a{color:#463626}button{font:inherit;background:#292b27;color:white;border:0;padding:8px 12px;cursor:pointer}body{margin:0;background:#dcd8cf;color:#201f1b;font:16px/1.42 Georgia,serif}section{background:#faf8f1;position:relative;margin:20px auto;padding:30px 38px 50px;max-width:820px;min-height:930px}.folio,footer,small,h4,aside,table,.race{font-family:Arial,sans-serif}.folio,footer{border-block:1px solid;display:flex;justify-content:space-between;padding:5px 0;font-size:10px;letter-spacing:.05em}header{font:bold 36px/.98 Georgia;text-align:center;border-bottom:4px double;padding:8px}main>section:first-child header{font-size:clamp(42px,8vw,77px)}small,h4{display:block;font-weight:bold;text-transform:uppercase;letter-spacing:.12em;color:#393939}small{margin-top:14px}h2{font:bold 40px/1 Georgia;margin:8px 0 15px}h3{font: bold 23px/1.08 Georgia;margin:8px 0}p{margin:5px 0 12px}.lead{font-size:21px}.lead:first-letter{float:left;font-size:56px;line-height:.86;margin-right:5px}.caption{font: bold 10px/1.4 Arial;color:#444;letter-spacing:.03em;margin:5px 0}article{border-top:2px solid;padding:5px 0}.columns{display:grid;grid-template-columns:1fr 1fr;gap:8px 20px}.columns article{min-width:0}table{width:100%;border-collapse:collapse;font-size:12px;margin:8px 0}tr{border-bottom:1px solid #cac5b9}td,th{padding:5px 3px;text-align:left}th{background:#292b27;color:white}aside{font-size:12px;background:#ede7d9;padding:10px}.teasers{display:grid;grid-template-columns:repeat(3,1fr);border-block:2px solid;padding:7px 0;gap:10px}.teasers small{margin:0}.teasers strong{display:block;font: bold 17px Georgia}.race>div{display:grid;grid-template-columns: minmax(125px,32%) 1fr 50px;align-items:center;font-size:12px;padding:3px;border-bottom:1px solid #ddd}.race i{height:9px;background:#444}.race b{text-align:right}footer{position:absolute;bottom:16px;left:38px;right:38px}.folio span{text-align:center}@media(max-width:620px){section{min-height:0;padding:16px 12px 45px;margin:8px 0}.columns{display:block}table{font-size:10px;overflow-wrap:anywhere}h2{font-size:30px}.folio{flex-wrap:wrap;gap:3px}.lead{font-size:18px}footer{left:12px;right:12px}}@page{size:letter;margin:0}@media print{nav{display:none}body{background:white;font-size:10pt;line-height:1.25}section{margin:0;min-height:0;height:10.95in;max-width:none;padding:.30in .40in .48in;break-after:page}main>section:first-child header{font-size:38pt}section small{margin-top:8px}h3{font-size:15pt;margin:5px 0}p{margin:3px 0 7px}td,th{padding:3px 2px}table{margin:5px 0}article{padding:3px 0}.columns{gap:5px 16px}section:last-child{break-after:auto}.lead{font-size:13pt}header{font-size:25pt}h2{font-size:23pt;margin:5px 0 9px}article,tr{break-inside:avoid}table{font-size:9pt}footer{bottom:.23in}*{print-color-adjust:exact}}`;

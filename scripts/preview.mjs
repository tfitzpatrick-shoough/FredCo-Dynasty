import fs from "node:fs";
import { printIssue } from "../lib/press.mjs";
const [packet, copy, output, date] = process.argv.slice(2);
if (!date)
  throw Error(
    "Supply packet.json copy.json output.html and the issue date label",
  );
fs.writeFileSync(
  output,
  printIssue(
    ...[packet, copy].map((f) => JSON.parse(fs.readFileSync(f))),
    date,
  ),
);

// VERSION is the single source of the version. This writes it into package.json,
// package-lock.json and the playground manifest, or with --check fails if one of them differs.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const version = readFileSync(`${root}VERSION`, "utf8").trim();
const check = process.argv.includes("--check");

if (!/^\d+\.\d+\.\d+$/.test(version)) {
  console.error(`VERSION is not MAJOR.MINOR.PATCH: '${version}'`);
  process.exit(1);
}

let stale = 0;
for (const file of ["package.json", "package-lock.json", "playground/playground.json"]) {
  const path = `${root}${file}`;
  const manifest = JSON.parse(readFileSync(path, "utf8"));
  // The lockfile repeats the version in the entry of the root package.
  const holders = [manifest, manifest.packages?.[""]].filter(Boolean);
  const wrong = holders.find((holder) => holder.version !== version);
  if (!wrong) continue;
  if (check) {
    console.error(`${file} says ${wrong.version}, but VERSION says ${version}. Run: task version:sync`);
    stale += 1;
    continue;
  }
  for (const holder of holders) holder.version = version;
  writeFileSync(path, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`${file}: ${version}`);
}
if (stale > 0) process.exit(1);

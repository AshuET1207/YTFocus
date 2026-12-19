import AdmZip from "adm-zip";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const dist = join(root, "dist");

const fail = (msg: string): never => {
  console.error(`\n✗ ${msg}\n`);
  process.exit(1);
};

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const manifestPath = join(dist, "manifest.json");
if (!existsSync(manifestPath)) fail("dist/manifest.json not found. Did the build run?");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));

// Never ship a dev build: it loads its code from the dev server.
const files = walk(dist).filter((f) => !relative(dist, f).startsWith(".vite"));
for (const f of files) {
  if (/\.(js|html|json)$/.test(f) && /localhost:5173/.test(readFileSync(f, "utf8"))) {
    fail(`${relative(root, f)} points at the dev server. Run "npm run build", not "npm run dev".`);
  }
}
for (const icon of Object.values<string>(manifest.icons ?? {})) {
  if (!existsSync(join(dist, icon))) fail(`Icon missing from dist: ${icon}`);
}

const zip = new AdmZip();
for (const f of files) {
  const rel = relative(dist, f).split("\\").join("/");
  const dirInZip = rel.includes("/") ? rel.slice(0, rel.lastIndexOf("/") + 1) : "";
  zip.addFile(dirInZip + rel.split("/").pop(), readFileSync(f));
}

mkdirSync(join(root, "release"), { recursive: true });
const out = join(root, "release", `yt-study-v${manifest.version}.zip`);
zip.writeZip(out);
console.log(`\n✓ ${relative(root, out)}  (${files.length} files, ${(statSync(out).size / 1024).toFixed(0)} KB)`);
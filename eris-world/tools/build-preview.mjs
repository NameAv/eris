// Builds the claude.ai preview of Eris World into eris-world/preview/: the same page, but
// loading three.js from a CDN (an artifact page can't use the vendored copy). The preview
// has no server, so it runs as the in-browser demo.
//   node tools/build-preview.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "public"), out = path.join(root, "preview");
const THREE = "https://cdn.jsdelivr.net/npm/three@0.170.0";

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const files = [];
for (const f of fs.readdirSync(src)) {
  if (!/\.(js|html|css|json)$/.test(f)) continue;
  let text = fs.readFileSync(path.join(src, f), "utf8");
  if (f === "index.html") {
    const local = /"three":"\.\/vendor\/three\.module\.js","three\/addons\/":"\.\/vendor\/addons\/"/;
    if (!local.test(text)) throw new Error("index.html's import map changed: update build-preview.mjs");
    text = text.replace(local, `"three":"${THREE}/build/three.module.min.js","three/addons/":"${THREE}/examples/jsm/"`);
  }
  fs.writeFileSync(path.join(out, f), text);
  files.push(f);
}
console.log(files.map(f => path.join(out, f)).join("\n"));

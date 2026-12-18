// Before each build or dev start, exports the Sola Scriptura studies into ./content
// with ../tools/export_studies.py (same publish rules as the public sola.scriptura.N
// sites). Projects/sola.scriptura stays the one master copy; ./content is generated
// and not kept in git. Where that folder is not present (for example on Vercel),
// the existing ./content is used.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "content");
const src = process.env.WISEMAN_STUDIES_SRC || path.resolve(root, "..", "..", "sola.scriptura");
const exporter = path.resolve(root, "..", "tools", "export_studies.py");

if (fs.existsSync(path.join(src, "tools", "build.py")) && fs.existsSync(exporter)) {
  execFileSync("python3", [exporter, out, src], { stdio: "inherit" });
} else if (fs.existsSync(path.join(out, "studies.json"))) {
  console.log("copy-content: sola.scriptura not found; using the existing ./content");
} else {
  console.error(`copy-content: no studies found. Expected ${src} (or set WISEMAN_STUDIES_SRC), or a ./content folder.`);
  process.exit(1);
}

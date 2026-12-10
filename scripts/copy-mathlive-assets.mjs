// Copies MathLive's fonts and sounds into public/ so the maths input can load them.
// Runs after pnpm install; works on Windows, macOS and Linux.
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
// mathlive does not export package.json, so walk up from its main file
let root = dirname(require.resolve("mathlive"));
while (!existsSync(join(root, "package.json"))) root = dirname(root);
const target = join(process.cwd(), "public", "mathlive");
mkdirSync(target, { recursive: true });
for (const dir of ["fonts", "sounds"]) {
  const from = join(root, dir);
  if (existsSync(from)) cpSync(from, join(target, dir), { recursive: true });
}
console.log("MathLive-Schriften nach public/mathlive kopiert.");

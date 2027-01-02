// The whole sample report offered on the front page, made by the same code that makes everybody's.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
execFileSync("node", ["make.ts", fileURLToPath(new URL("../public/book/sample.pdf", import.meta.url)), "0", "full"], { cwd: fileURLToPath(new URL("../../../packages/report/", import.meta.url)) });

// Use the same app-owned identity in development and production builds.
import { execFileSync } from "node:child_process";
const mode = process.argv[2];
if (!["dev", "build"].includes(mode)) throw Error("Use dev or build.");
const sha = execFileSync("git", ["rev-parse", "HEAD"], {
  encoding: "utf8",
}).trim();
const run = (...args) =>
  execFileSync("pnpm", ["exec", "cf", ...args], {
    stdio: "inherit",
    env: { ...process.env, SHOWCASE_BUILD_SHA: sha },
  });
if (mode === "dev") run("dev", ...process.argv.slice(3));
else {
  run("build", "--mode", "production");
  run("deploy", "--dry-run", "--mode", "production");
}

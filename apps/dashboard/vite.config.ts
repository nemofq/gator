import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { defineConfig } from "vite";

/** Provider icons ship with the catalog: catalog/icons/<id>.png is served as /icons/<id>.png. */
const ICONS = new URL("../../catalog/icons/", import.meta.url);

/** The commit this build is of, for the footer in Settings. A copy updated by scripts/update.mjs
    names the upstream commit in its last commit's subject. Empty without git. */
const commit = (() => {
  try {
    const [hash, subject] = execFileSync("git", ["log", "-1", "--format=%h%n%s"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).split("\n");
    return /^Update to nemofq\/gator ([0-9a-f]+)$/.exec(subject)?.[1] ?? hash;
  } catch {
    return "";
  }
})();

export default defineConfig({
  define: { __BUILD__: JSON.stringify({ commit, time: Date.now() }) },
  build: { modulePreload: { polyfill: false } },
  plugins: [
    {
      name: "catalog-icons",
      generateBundle() {
        if (!existsSync(ICONS)) return;
        for (const file of readdirSync(ICONS).filter((f) => f.endsWith(".png")))
          this.emitFile({
            type: "asset",
            fileName: `icons/${file}`,
            source: readFileSync(new URL(file, ICONS)),
          });
      },
    },
  ],
});

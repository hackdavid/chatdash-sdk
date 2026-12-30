import { defineConfig } from "tsup";

// A single-file executable (the stdio bridge), not a library: ESM only, no d.ts,
// with the shebang added as a banner so the published bin is directly runnable.
export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  target: "node18",
  clean: true,
  sourcemap: false,
  minify: false,
  dts: false,
  banner: { js: "#!/usr/bin/env node" },
});

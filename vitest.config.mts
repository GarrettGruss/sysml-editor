import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Agent worktrees under .claude/ hold stale copies of the tests.
    // Full DoDAF generation and parser tests take several seconds on GitHub runners;
    // the 5 s default timed out run6, run8 and dispatch2 on CI.
    testTimeout: 30_000,
    setupFiles: ["src/agent-tools/validate-outputs.setup.ts"],
    exclude: [...configDefaults.exclude, ".claude/**", "test/integration/**", "test/page/**"],
  },
});

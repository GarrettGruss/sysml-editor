import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Agent worktrees under .claude/ hold stale copies of the tests.
    setupFiles: ["src/agent-tools/validate-outputs.setup.ts"],
    exclude: [...configDefaults.exclude, ".claude/**", "test/integration/**"],
  },
});

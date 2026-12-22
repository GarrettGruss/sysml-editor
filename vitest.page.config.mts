import { defineConfig } from "vitest/config";

// The page test drives a real browser: `npm run test:page`. Left out of `npm test`, which runs where no browser is installed.
export default defineConfig({ test: { include: ["test/page/**/*.page.test.ts"], testTimeout: 60_000, hookTimeout: 120_000, fileParallelism: false } });

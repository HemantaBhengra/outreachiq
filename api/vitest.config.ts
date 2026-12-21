import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    setupFiles: ["./src/tests/setup.ts"],
    // Integration suites share a local PostgreSQL schema; serialize files to avoid
    // one fixture's cleanup deleting another suite's records mid-test.
    fileParallelism: false,
  },
});

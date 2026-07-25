import path from "node:path";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  test: {
    environment: "jsdom",
    pool: "threads",
    maxWorkers: 4,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary", "html"],
      include: [
        "src/application/workspace/workspace-reducer.ts",
        "src/application/overview/**/*.ts",
        "src/domain/analytics/**/*.ts",
        "src/domain/experiments/**/*.ts",
        "src/domain/ingest/**/*.ts",
        "src/domain/reviews/**/*.ts",
        "src/infrastructure/storage/browser-workspace-repository.ts",
        "src/infrastructure/storage/indexeddb.ts",
        "src/infrastructure/storage/migrations.ts",
        "src/infrastructure/ai/request-guard.ts",
        "src/lib/backup.ts",
        "src/lib/ai-privacy.ts",
        "src/lib/dashboard-generator.ts",
        "src/lib/share.ts",
        "src/lib/starter-bundles.ts",
        "src/lib/tracker-designer.ts",
        "src/lib/tracker-templates.ts",
        "src/lib/widget-query.ts",
      ],
      exclude: ["src/**/*.d.ts", "src/**/index.ts"],
      thresholds: {
        lines: 80,
        functions: 80,
        statements: 80,
        branches: 70,
      },
    },
  },
});

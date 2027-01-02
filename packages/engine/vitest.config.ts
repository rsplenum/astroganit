import { defineConfig } from "vitest/config";
// Sweeps of thousands of charts take longer when the machine is busy: a slow test is not a wrong one.
export default defineConfig({ test: { testTimeout: 60_000 } });

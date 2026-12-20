// Vitest config: runs every test in tests/.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // 20 s, not the default 5: search is slow on purpose until you fix it, and shared lab machines are slower
  test: { include: ['tests/**/*.test.ts'], testTimeout: 20_000 },
});

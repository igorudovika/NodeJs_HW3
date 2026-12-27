import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    clearMocks: true,
    env: {
      JWT_SECRET: 'test_secret_key_for_vitest_123456',
      ALLOWED_ORIGINS: 'http://localhost:3000',
    },
  },
});

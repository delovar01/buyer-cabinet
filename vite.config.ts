import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// На GitHub Pages сайт живёт в подпапке /<repo>/, поэтому базовый путь
// приходит из окружения. Локально и в тестах это корень.
const base = process.env.BASE_PATH ?? '/'

export default defineConfig({
  base,
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test-setup.ts',
    include: ['src/**/*.test.{ts,tsx}'],
  },
})

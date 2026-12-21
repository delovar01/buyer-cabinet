import { defineConfig, devices } from '@playwright/test'

// Тесты гоняются по собранной версии (vite preview), а не по dev-серверу:
// так проверяется ровно то, что уедет на хостинг.
// E2E_BASE_URL позволяет прогнать те же сценарии по живому сайту.
const externalBaseUrl = process.env.E2E_BASE_URL
const port = 4173
// Локально можно взять уже установленный Chrome (PW_CHANNEL=chrome),
// если загрузка браузеров Playwright недоступна. В CI переменная не задана.
const channel = process.env.PW_CHANNEL
// Сборка с BASE_PATH (как на GitHub Pages) и preview отдают сайт по тому же подпути.
const basePath = process.env.BASE_PATH ?? '/'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: externalBaseUrl ?? `http://localhost:${port}${basePath}`,
    trace: 'retain-on-failure',
  },
  webServer: externalBaseUrl
    ? undefined
    : {
        command: `npm run preview -- --port ${port} --strictPort`,
        url: `http://localhost:${port}${basePath}`,
        reuseExistingServer: !process.env.CI,
      },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 900 }, channel },
    },
    { name: 'mobile', use: { ...devices['Pixel 7'], channel } },
    // самый узкий телефон, на котором страница должна жить без горизонтальной прокрутки
    { name: 'phone-320', use: { ...devices['Pixel 7'], viewport: { width: 320, height: 640 }, channel } },
    // Safari на iPhone: движок WebKit. Локально, когда браузеры Playwright недоступны
    // и тесты идут через установленный Chrome (PW_CHANNEL), этот проект пропускается.
    ...(channel ? [] : [{ name: 'iphone', use: { ...devices['iPhone 13'] } }]),
  ],
})

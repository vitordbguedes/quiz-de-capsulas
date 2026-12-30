import { defineConfig, devices } from "@playwright/test";

const address = "http://127.0.0.1:4173/quiz-de-capsulas/";
// Num ambiente com o Chromium já instalado, aponte para ele em vez de baixar outro.
const executablePath = process.env.CHROMIUM_PATH;
const launchOptions = executablePath ? { executablePath } : {};

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: "list",
  use: { baseURL: address, launchOptions, trace: "retain-on-failure" },
  projects: [
    { name: "computador", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "celular", use: { ...devices["Pixel 7"] } },
    // Os mesmos caminhos no motor do Safari, que move todo navegador do iPhone, e no do Firefox.
    // Precisa baixar os dois: npx playwright install webkit firefox.
    ...(process.env.CI || process.env.TODOS_OS_NAVEGADORES
      ? [
          { name: "iphone", testIgnore: /cena/, use: { ...devices["iPhone 15"], launchOptions: {} } },
          { name: "iphone-deitado", testMatch: /toque/, use: { ...devices["iPhone 15 landscape"], launchOptions: {} } },
          {
            name: "firefox",
            testIgnore: /cena/,
            use: {
              ...devices["Desktop Firefox"],
              viewport: { width: 412, height: 915 },
              hasTouch: true,
              launchOptions: { firefoxUserPrefs: { "ui.primaryPointerCapabilities": 1 } },
            },
          },
        ]
      : []),
  ],
  webServer: {
    command: "npm run preview -- --port 4173 --host 127.0.0.1",
    url: address,
    reuseExistingServer: !process.env.CI,
  },
});

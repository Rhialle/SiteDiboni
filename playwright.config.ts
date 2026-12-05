import { defineConfig, devices } from "@playwright/test"

// Valores falsos e públicos: o site fala com o Mercado Pago e o Resend de mentira, nunca com os de verdade.
export const SERVICOS_DE_TESTE = {
  RESEND_API_URL: "http://localhost:3005",
  RESEND_API_KEY: "teste-falso",
  MERCADO_PAGO_API_URL: "http://localhost:3005",
  MERCADO_PAGO_ACCESS_TOKEN: "teste-falso",
  MERCADO_PAGO_WEBHOOK_SECRET: "segredo-de-teste",
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
}

// Os testes de tela usam o mesmo banco local, então rodam um de cada vez.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://localhost:3000",
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        // Câmera falsa (fase 2.2): o botão Câmera abre um vídeo de teste, sem pedir permissão.
        launchOptions: { args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] },
      },
    },
  ],
  webServer: [
    {
      // Mercado Pago de mentira (fase 3.2): pagamentos, avisos e devoluções dos testes.
      command: "node e2e/apoio/mercado-pago-falso.mjs",
      url: "http://localhost:3005/",
      reuseExistingServer: !process.env.CI,
      env: { MERCADO_PAGO_WEBHOOK_SECRET: SERVICOS_DE_TESTE.MERCADO_PAGO_WEBHOOK_SECRET },
    },
    {
      // No CI o build já foi feito no passo anterior.
      command: process.env.CI ? "npm run start" : "npm run build && npm run start",
      url: "http://localhost:3000/entrar",
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      env: SERVICOS_DE_TESTE,
    },
  ],
})

import type { Page, Route } from "@playwright/test";

const APPLICATION_ORIGIN = process.env.APP_ORIGIN ?? "http://127.0.0.1:3000";
const applicationUrl = new URL(APPLICATION_ORIGIN);

export async function continueWithApprovedOrigin(route: Route) {
  const response = await route.fetch({
    headers: {
      ...route.request().headers(),
      host: applicationUrl.host,
      origin: applicationUrl.origin,
    },
  });
  await route.fulfill({ response });
}

export async function installApprovedOriginForwarding(page: Page) {
  await page.route("**/api/**", continueWithApprovedOrigin);
}

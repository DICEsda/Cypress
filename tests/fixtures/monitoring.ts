import { test as base } from '@playwright/test';
import type { ConsoleLog, NetworkRequest } from '../../lib/types/test-results';

/**
 * Extended test fixture that captures console logs and network requests
 * during test execution and attaches them for the custom reporter.
 */
export const test = base.extend<{
  captureMonitoring: void;
}>({
  captureMonitoring: [
    async ({ page }, use, testInfo) => {
      const consoleLogs: ConsoleLog[] = [];
      const networkRequests: NetworkRequest[] = [];

      // Capture console messages
      page.on('console', (msg) => {
        const type = msg.type();
        if (['log', 'error', 'warn', 'info', 'debug'].includes(type)) {
          consoleLogs.push({
            type: type as ConsoleLog['type'],
            message: msg.text().substring(0, 500),
            timestamp: Date.now(),
          });
        }
      });

      // Capture network requests (XHR/Fetch only, skip static assets)
      page.on('requestfinished', async (request) => {
        const resourceType = request.resourceType();
        if (resourceType !== 'xhr' && resourceType !== 'fetch') return;

        const url = request.url();
        // Skip noise URLs
        if (/sentry|mixpanel|google-analytics|hotjar|intercom|refiner|transifex/i.test(url)) return;

        try {
          const response = await request.response();
          const timing = request.timing();
          networkRequests.push({
            method: request.method(),
            url,
            status: response?.status() || 0,
            duration:
              timing.responseEnd > 0 ? Math.round(timing.responseEnd - timing.requestStart) : 0,
            timestamp: Date.now(),
          });
        } catch {
          // Request may have been aborted
        }
      });

      // Run the test
      await use();

      // After test: attach collected data for the custom reporter
      await testInfo.attach('console-logs', {
        body: JSON.stringify(consoleLogs),
        contentType: 'application/json',
      });
      await testInfo.attach('network-requests', {
        body: JSON.stringify(networkRequests),
        contentType: 'application/json',
      });

      // On failure, capture DOM state
      if (testInfo.status === 'failed') {
        try {
          const html = await page.locator('body').innerHTML();
          await testInfo.attach('dom-state', {
            body: html.substring(0, 5000),
            contentType: 'text/html',
          });
        } catch {
          /* page may be closed */
        }
      }
    },
    { auto: true },
  ],
});

export { expect } from '@playwright/test';

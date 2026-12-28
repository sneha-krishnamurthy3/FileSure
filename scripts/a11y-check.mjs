/**
 * Accessibility scan with axe-core against the local dev/preview server.
 * Usage: node scripts/a11y-check.mjs [baseUrl]
 */
import { chromium } from 'playwright-core';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const axePath = require.resolve('axe-core/axe.min.js');
const base = process.argv[2] ?? 'http://127.0.0.1:5173/';
const chrome = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await chromium.launch({ executablePath: chrome, headless: true });
let total = 0;

async function scan(label, url, viewport, action) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  if (action) await action(page);
  await page.addScriptTag({ path: axePath });
  const results = await page.evaluate(async () => {
    // eslint-disable-next-line no-undef
    const result = await axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'] },
    });
    return result.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      nodes: violation.nodes.slice(0, 4).map((node) => ({
        target: node.target.join(' '),
        summary: node.failureSummary?.split('\n')[1] ?? node.failureSummary,
      })),
    }));
  });
  console.log(`\n[${label}] violations: ${results.length}`);
  for (const violation of results) {
    console.log(`- ${violation.id} (${violation.impact}): ${violation.help}`);
    for (const node of violation.nodes) console.log(`    ${node.target} :: ${node.summary}`);
  }
  total += results.length;
  await context.close();
}

const desktop = { width: 1440, height: 1000 };
const mobile = { width: 390, height: 844 };
await scan('demo desktop', base, desktop);
await scan('demo mobile', base, mobile);
await scan('clean', `${base}?pack=clean`, desktop);
await scan('empty', `${base}?pack=empty`, desktop);
await scan('wrong', `${base}?pack=wrong`, desktop);
await scan('malformed', `${base}?pack=malformed`, mobile);
await scan('large', `${base}?pack=large`, desktop);
await scan('dialog desktop', base, desktop, async (page) => {
  await page.locator('.topbar-actions .btn-ghost').click();
});
await scan('dialog mobile', base, mobile, async (page) => {
  await page.locator('.topbar-actions .btn-ghost').click();
});

await browser.close();
console.log(`\nTotal violations: ${total}`);
process.exit(total === 0 ? 0 : 1);

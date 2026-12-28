/**
 * End-to-end browser checks against the local dev/preview server.
 * Uses the system Chrome (CHROME_PATH to override). Run:
 *   npm run dev            (in another terminal)
 *   npm run qa:browser     (BASE_URL defaults to http://127.0.0.1:5173/)
 */
import { chromium } from 'playwright-core';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:5173/';
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
let failures = 0;

function check(condition, label, extra = '') {
  if (condition) {
    console.log(`  PASS  ${label}`);
  } else {
    failures += 1;
    console.log(`  FAIL  ${label}${extra ? ` â€” ${extra}` : ''}`);
  }
}

async function openPage(viewport, url = BASE) {
  const context = await browser.newContext({ viewport, acceptDownloads: true });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(350);
  return { context, page, errors };
}

async function noOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}

/* ---------------- 1. Packs at desktop and mobile ---------------- */
for (const viewport of [
  { name: 'desktop', width: 1440, height: 1000 },
  { name: 'mobile', width: 390, height: 844 },
  { name: 'small', width: 360, height: 740 },
]) {
  console.log(`\n[${viewport.name} ${viewport.width}px]`);
  const { context, page, errors } = await openPage({ width: viewport.width, height: viewport.height });

  // Demo
  check((await page.locator('h1').innerText()).includes('Kaveri Cold Chain'), 'demo company renders');
  check((await page.locator('.finding-card').count()) === 8, 'demo shows 8 finding cards');
  check((await page.locator('.year-card').count()) === 6, 'demo shows 6 year cards');
  check((await page.locator('.year-chip.is-selected').innerText()).includes('FY25'), 'latest year chip is selected');
  const selectedChipVisible = await page.evaluate(() => {
    const rail = document.querySelector('.year-rail');
    const chip = rail?.querySelector('.year-chip.is-selected');
    if (!rail || !chip) return false;
    const r = rail.getBoundingClientRect();
    const c = chip.getBoundingClientRect();
    return c.left >= r.left - 2 && c.right <= r.right + 2;
  });
  check(selectedChipVisible, 'selected year chip is scrolled into view in its rail');
  check(await noOverflow(page), 'no horizontal page overflow');
  check(errors.length === 0, 'no console/page errors', errors.join(' | '));

  // Filters
  await page.locator('.filter-chip', { hasText: 'Flagged' }).click();
  check((await page.locator('.finding-card').count()) === 2, 'flagged filter shows 2 cards');
  await page.locator('.filter-chip', { hasText: 'Compliance' }).click();
  check((await page.locator('.finding-card').count()) === 1, 'compliance filter shows 1 card');
  await page.locator('.filter-chip', { hasText: 'All' }).click();
  check((await page.locator('.finding-card').count()) === 8, 'all filter restores 8 cards');

  // Filing list expand
  await page.locator('.filings-section .show-more-btn').click();
  check((await page.locator('.filing-item').count()) === 21, 'show more reveals all 21 raw filings');
  const firstFiling = page.locator('.filing-item').first();
  await firstFiling.locator('summary').click();
  check(await firstFiling.evaluate((el) => el.open), 'filing row opens');
  check((await firstFiling.locator('pre').count()) === 1, 'filing row shows raw payload JSON');

  // Chart / timeline selection
  const firstBar = page.locator('.chart-card-revenue .chart-col').first();
  await firstBar.scrollIntoViewIfNeeded();
  await firstBar.click();
  await page.waitForTimeout(650);
  check((await page.locator('#year-2019').getAttribute('class')).includes('is-selected'), 'clicking the FY20 bar selects the FY20 timeline card');
  check((await page.locator('.chart-card-revenue .readout-fy').innerText()) === 'FY 2019-20', 'chart readout switches to FY 2019-20');

  // Data table
  await page.locator('.data-table summary').click();
  check((await page.locator('.data-table tbody tr').count()) === 6, 'data table lists 6 years including the gap');
  check((await page.locator('.data-table tbody tr.is-missing-row').count()) === 1, 'missing year is explicitly marked in table');

  await context.close();
}

/* ---------------- 2. Edge-case samples ---------------- */
console.log('\n[samples]');
{
  const { context, page } = await openPage({ width: 1280, height: 900 });
  await page.locator('.topbar-actions .btn-ghost').click();
  check(await page.locator('dialog.modal').evaluate((el) => el.open), 'Load JSON opens the dialog');
  check((await page.locator('.sample-chip').count()) === 5, 'dialog lists 5 test packs');
  await page.locator('.sample-chip', { hasText: 'Clean company' }).click();
  await page.waitForSelector('.finding-list, .clean-bill');
  check(page.url().includes('pack=clean'), 'sample updates URL to ?pack=clean');
  check((await page.locator('h1').innerText()).includes('Malabar Spice'), 'clean sample company renders');
  check((await page.locator('.clean-bill').count()) === 1, 'clean sample shows the all-clear state');
  check((await page.locator('.section-deck').count()) === 4, 'clean sample renders all four sections');
  check((await page.locator('body').innerText()).includes('No data problems found in this pack.'), 'clean sample copy visible');
  await context.close();
}
{
  const { context, page } = await openPage({ width: 1280, height: 900 }, `${BASE}?pack=empty`);
  check((await page.locator('h1').innerText()).includes('No filings'), 'empty pack shows empty state');
  check((await page.locator('.state-title').innerText()).includes('No filings in this pack'), 'empty state title');
  check((await page.locator('.state-lead').innerText()).includes('Sundaram Logistics'), 'empty state names company');
  await context.close();
}
{
  const { context, page } = await openPage({ width: 1280, height: 900 }, `${BASE}?pack=wrong`);
  check((await page.locator('.state-title').innerText()).includes("doesn't look like a filing pack"), 'wrong-shape title');
  check((await page.locator('.problem-list li').count()) >= 4, 'wrong-shape lists field problems');
  check((await page.locator('.problem-list').innerText()).includes('filings[0].srn'), 'wrong-shape shows field path');
  await page.screenshot({ path: join(tmpdir(), 'qa-wrong.png') });
  await context.close();
}
{
  const { context, page } = await openPage({ width: 390, height: 844 }, `${BASE}?pack=malformed`);
  check((await page.locator('.state-title').innerText()).includes("couldn't read that file"), 'malformed JSON error title');
  check((await page.locator('.state-lead').innerText()).includes('line 9, column 5'), 'malformed JSON message has line and column');
  check((await page.locator('.error-details').count()) === 1, 'malformed JSON has technical details');
  await context.close();
}
{
  const { context, page, errors } = await openPage({ width: 1280, height: 900 }, `${BASE}?pack=large`);
  check((await page.locator('h1').innerText()).includes('Shri Venkateshwara'), 'long company name renders');
  check((await page.locator('.year-card').count()) === 8, 'long pack shows latest 8 year cards first');
  check((await page.locator('.year-chip').count()) === 24, 'long pack rail has 24 years');
  check((await page.locator('.show-more-years, .years-section .show-more-btn').innerText()).includes('16 earlier years'), 'long pack offers to reveal 16 earlier years');
  check((await page.locator('.clean-bill').count()) === 1, 'long pack shows zero findings');
  check(await noOverflow(page), 'long pack has no horizontal overflow');
  check(errors.length === 0, 'long pack has no console errors', errors.join(' | '));
  const bars = await page.locator('.chart-card-revenue .chart-col').count();
  check(bars === 24, 'long pack charts all 24 years');
  await page.locator('.years-section .show-more-btn').click();
  check((await page.locator('.year-card').count()) === 24, 'long pack reveals earlier year cards on request');
  await page.locator('.chart-card-revenue .chart-col').first().scrollIntoViewIfNeeded();
  await page.locator('.chart-card-revenue .chart-col').first().click();
  await page.waitForTimeout(700);
  check((await page.locator('#year-2001').getAttribute('class')).includes('is-selected'), 'clicking hidden FY02 bar selects its year card');
  await page.locator('.filings-section .show-more-btn').scrollIntoViewIfNeeded();
  await page.locator('.filings-section .show-more-btn').click();
  check((await page.locator('.filing-item').count()) === 33, 'long filing list loads in batches of 25');
  await context.close();
}

/* ---------------- 3. Download and upload ---------------- */
console.log('\n[download & upload]');
{
  const { context, page, errors } = await openPage({ width: 1280, height: 900 });
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('.hero-actions .btn-primary').click(),
  ]);
  const path = await download.path();
  const downloaded = readFileSync(path, 'utf8');
  const source = readFileSync(join(process.cwd(), 'public/data/filings.json'), 'utf8');
  check(download.suggestedFilename() === 'kaveri-cold-chain-filings.json', 'demo download uses a clear filename');
  check(downloaded === source, 'downloaded JSON is byte-for-byte the raw filings file');

  // Upload via the dialog's file input
  await page.locator('.topbar-actions .btn-ghost').click();
  await page.locator('dialog.modal input[type=file]').setInputFiles(join(process.cwd(), 'public/samples/clean.json'));
  await page.waitForSelector('.clean-bill');
  check((await page.locator('h1').innerText()).includes('Malabar Spice'), 'uploading a file builds its story');
  check(!page.url().includes('pack='), 'upload clears the sample query parameter');
  check((await page.locator('.source-tag').innerText()).toLowerCase().includes('imported file'), 'uploaded state is labelled Imported file');
  const [download2] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('.topbar-actions .btn-primary').click(),
  ]);
  const downloaded2 = readFileSync(await download2.path(), 'utf8');
  check(downloaded2 === readFileSync(join(process.cwd(), 'public/samples/clean.json'), 'utf8'), 'uploaded download returns the original uploaded bytes');
  check(download2.suggestedFilename() === 'clean.json', 'uploaded download keeps the original file name');

  // Empty file
  await page.locator('.topbar-actions .btn-ghost').click();
  await page.locator('dialog.modal input[type=file]').setInputFiles({ name: 'empty.json', mimeType: 'application/json', buffer: Buffer.alloc(0) });
  await page.waitForSelector('.state-title');
  check((await page.locator('.state-title').innerText()).includes('This file is empty'), 'zero-byte file gets a friendly empty-file error');

  // Oversized file (just over 5 MB)
  await page.locator('.topbar-actions .btn-ghost').click();
  await page.locator('dialog.modal input[type=file]').setInputFiles({
    name: 'huge.json',
    mimeType: 'application/json',
    buffer: Buffer.alloc(5 * 1024 * 1024 + 100, 32),
  });
  await page.waitForSelector('.state-title');
  check((await page.locator('.state-title').innerText()).includes('too large'), 'oversized file is rejected before parsing');
  check(errors.length === 0, 'upload flow has no console errors', errors.join(' | '));
  await context.close();
}

/* ---------------- 4. Dialog focus and escape ---------------- */
console.log('\n[dialog accessibility]');
{
  const { context, page } = await openPage({ width: 1280, height: 900 });
  await page.locator('.topbar-actions .btn-ghost').click();
  check(await page.locator('dialog.modal').evaluate((el) => el.open), 'dialog opens');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  check(!(await page.locator('dialog.modal').evaluate((el) => el.open)), 'Escape closes the dialog');
  await context.close();
}

await browser.close();
console.log(failures === 0 ? '\nAll browser checks passed.' : `\n${failures} browser check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);


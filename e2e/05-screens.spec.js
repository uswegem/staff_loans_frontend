// Visual check of the changed screens in English and Swahili, light and dark (D-93,
// D-94, D-96). Saves screenshots to test-results/screens for review; the assertions
// check that the language and theme apply and that the switches persist.
// Run on its own: npx playwright test e2e/05-screens.spec.js

import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { as, attachPayslip, continueButton, openFromQueue } from './helpers';

const OUT = path.resolve('test-results', 'screens');
fs.mkdirSync(OUT, { recursive: true });
const shot = (page, name, opts = {}) => page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: true, ...opts });

const MODES = [
  { lang: 'en', theme: 'light' },
  { lang: 'sw', theme: 'light' },
  { lang: 'en', theme: 'dark' },
  { lang: 'sw', theme: 'dark' },
];

async function choose(page, { lang, theme }) {
  await page.getByRole('button', { name: lang === 'sw' ? 'Kiswahili' : 'English' }).click();
  const toDark = page.getByRole('button', { name: /Switch to dark mode|Badili kwenda hali ya giza/ });
  const toLight = page.getByRole('button', { name: /Switch to light mode|Badili kwenda hali ya mwanga/ });
  if (theme === 'dark' && (await toDark.count())) await toDark.click();
  if (theme === 'light' && (await toLight.count())) await toLight.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  await expect(page.locator('html')).toHaveAttribute('lang', lang);
}

test.describe.configure({ mode: 'serial' });

test('sign-in screen in both languages and themes, desktop and phone', async ({ browser }) => {
  for (const m of MODES) {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto('/login');
    await choose(page, m);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(m.lang === 'sw' ? 'Mfumo wa Maombi ya Mikopo ya Wafanyakazi' : 'Staff Loan Application System');
    // One support wording on the panel and below the form (UX review #31).
    await expect(page.getByText(m.lang === 'sw' ? 'Umesahau nenosiri? Wasiliana na Dawati la Huduma za TEHAMA.' : 'Forgot your password? Contact the IT Service Desk.', { exact: false })).toHaveCount(2);
    await shot(page, `login-${m.lang}-${m.theme}`);
    await page.setViewportSize({ width: 390, height: 844 });
    await shot(page, `login-${m.lang}-${m.theme}-phone`);
    // The choice survives a refresh.
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', m.theme);
    await expect(page.locator('html')).toHaveAttribute('lang', m.lang);
    await context.close();
  }
});

test('profile, reports and staff screens in both languages and themes', async ({ browser }) => {
  for (const m of MODES) {
    // Rehema's profile is incomplete, so the validation states show.
    const rehema = await as(browser, 'LFB0596');
    await choose(rehema, m);
    await rehema.goto('/profile');
    await expect(rehema.getByRole('heading', { level: 1 })).toHaveText(m.lang === 'sw' ? 'Wasifu wangu' : 'My profile');
    await shot(rehema, `profile-personal-${m.lang}-${m.theme}`);
    await rehema.getByRole('combobox', { name: /^(Region|Mkoa)/ }).click();
    await shot(rehema, `profile-region-open-${m.lang}-${m.theme}`, { fullPage: false });
    await rehema.keyboard.press('Escape');
    await rehema.getByRole('tab', { name: m.lang === 'sw' ? /Taarifa za benki/ : /Bank details/ }).click();
    await shot(rehema, `profile-bank-${m.lang}-${m.theme}`);
    await rehema.context().close();

    // Reports (Head of Risk holds the reports view).
    const daniel = await as(browser, 'LFB0067');
    await choose(daniel, m);
    await daniel.goto('/reports');
    await daniel.getByRole('tab', { name: m.lang === 'sw' ? 'Kichujio cha Ripoti' : 'Report Filter' }).click();
    await expect(daniel.getByRole('heading', { name: /RP-05/ })).toContainText(m.lang === 'sw' ? 'Kichujio cha Ripoti' : 'Report Filter');
    await expect(daniel.getByRole('table')).toBeVisible();
    await shot(daniel, `reports-${m.lang}-${m.theme}`);
    await daniel.context().close();

    // People and Culture: the staff form with phone fields, and a dialog.
    const grace = await as(browser, 'LFB0051');
    await choose(grace, m);
    await grace.goto('/staff/new');
    await expect(grace.getByRole('heading', { level: 1 })).toHaveText(m.lang === 'sw' ? 'Ongeza mfanyakazi' : 'Add a staff member');
    await shot(grace, `staff-new-${m.lang}-${m.theme}`);
    await grace.goto('/staff');
    await expect(grace.getByRole('table')).toBeVisible();
    await shot(grace, `staff-list-${m.lang}-${m.theme}`);
    await grace.context().close();
  }
});

test('the account keeps the choice for the next sign-in', async ({ browser }) => {
  const first = await as(browser, 'LFB0412');
  await choose(first, { lang: 'sw', theme: 'dark' });
  await first.context().close();
  // A new browser (no saved preference) signs in and gets the account's choice.
  const again = await as(browser, 'LFB0412');
  await expect(again.locator('html')).toHaveAttribute('lang', 'sw');
  await expect(again.locator('html')).toHaveAttribute('data-theme', 'dark');
  await shot(again, 'home-sw-dark');
  await choose(again, { lang: 'en', theme: 'light' });
  await again.context().close();
});

test('loan details step: calm on open, errors after Continue, estimate once filled', async ({ browser }) => {
  const daniel = await as(browser, 'LFB0067');
  // The earlier tests leave the account in another language and theme; this one reads English.
  await choose(daniel, { lang: 'en', theme: 'light' });
  await daniel.goto('/apply');
  await daniel.getByRole('radio', { name: /^Personal Loan/ }).click();
  await expect(daniel).toHaveURL(/\/apply\/[0-9a-f]{24}/);
  await expect(daniel.getByText('Upload your latest payslip to calculate your eligible loan amount.')).toBeVisible();
  await expect(daniel.getByText(/will appear here once you enter your loan amount/)).toBeVisible();
  await expect(daniel.getByText('Enter the amount you want to borrow.')).toHaveCount(0);
  await expect(daniel.getByRole('alert')).toHaveCount(0);
  await expect(daniel.getByLabel('Amount')).toHaveAttribute('aria-invalid', 'false');
  await expect(daniel.getByLabel('Amount')).toHaveValue('300,000,000');
  await shot(daniel, 'apply-details-open');

  // Explicitly clear the defaults to exercise mandatory-field validation.
  await daniel.getByLabel('Amount').fill('');
  await daniel.getByLabel('Tenor (months)').fill('');
  await continueButton(daniel).click();
  await expect(daniel.getByText('Fill in the required fields.')).toBeVisible();
  await expect(daniel.getByText('Enter the amount you want to borrow.')).toBeVisible();
  await expect(daniel.getByText('Say what the loan is for.')).toBeVisible();
  await shot(daniel, 'apply-details-continue');

  await attachPayslip(daniel, 'LFB0067');
  await daniel.getByLabel('Amount').fill('5000000');
  await daniel.getByLabel('Tenor (months)').fill('24');
  const tenorSlider = daniel.getByRole('slider', { name: 'Tenor slider' });
  await expect(tenorSlider).toHaveAttribute('aria-valuenow', '24');
  await tenorSlider.press('ArrowRight');
  await expect(daniel.getByLabel('Tenor (months)')).toHaveValue('25');
  const rail = tenorSlider.locator('xpath=ancestor::*[contains(@class,"MuiSlider-root")]').locator('.MuiSlider-rail');
  const bounds = await rail.boundingBox();
  if (!bounds) throw new Error('Tenor slider rail is not visible');
  await daniel.mouse.click(bounds.x + bounds.width * 0.65, bounds.y + bounds.height / 2);
  const mouseTenor = await tenorSlider.getAttribute('aria-valuenow');
  expect(Number(mouseTenor)).toBeGreaterThan(25);
  await expect(daniel.getByLabel('Tenor (months)')).toHaveValue(mouseTenor);
  await daniel.getByLabel('Tenor (months)').fill('24');
  await daniel.getByLabel('Purpose of the loan').fill('Solar installation at home');
  await expect(daniel.getByText('Say what the loan is for.')).toHaveCount(0);
  await expect(daniel.getByText('Total to repay')).toBeVisible();

  // The reported case: an amount over the product maximum is flagged by the API, and the
  // message goes as soon as the amount is corrected, without pressing Continue again.
  await daniel.getByLabel('Amount').fill('350000000');
  await expect(daniel.getByText('Fix this before you continue')).toBeVisible({ timeout: 10_000 });
  await expect(daniel.getByText(/The maximum for Personal Loan is TZS 300,000,000/)).toBeVisible();
  await shot(daniel, 'apply-details-over-maximum');
  await daniel.getByLabel('Amount').fill('5000000');
  await expect(daniel.getByText(/The maximum for Personal Loan/)).toHaveCount(0, { timeout: 10_000 });
  await expect(daniel.getByText('Fix this before you continue')).toHaveCount(0);
  await expect(daniel.getByText('Checking your changes…')).toHaveCount(0);
  await shot(daniel, 'apply-details-filled');
  await daniel.setViewportSize({ width: 390, height: 844 });
  await shot(daniel, 'apply-details-filled-phone');

  // Cancellation asks for confirmation; Playwright dismisses dialogs unless accepted.
  daniel.once('dialog', (dialog) => dialog.accept());
  await daniel.getByRole('button', { name: 'Cancel application' }).click();
  await expect(daniel).toHaveURL(/\/$/);
  await daniel.context().close();
});

test('review, staff details and staff upload after D-99 and D-100, in both languages and themes', async ({ browser }) => {
  for (const m of MODES) {
    // Credit Analyst: identity only, the four outcomes, no notes; no explanation cards.
    const juma = await as(browser, 'LFB0233');
    await choose(juma, { lang: 'en', theme: 'light' });
    await openFromQueue(juma, 'SL-2026-00028');
    await choose(juma, m);
    await expect(juma.getByText('Not shared with the Credit Analyst')).toHaveCount(0);
    await expect(juma.getByText('Identity details for the credit bureau check')).toHaveCount(0);
    await expect(juma.getByLabel(/Appraisal note|Maelezo ya tathmini/)).toHaveCount(0);
    await juma.getByRole('combobox', { name: /Outcome|Matokeo/ }).click();
    await expect(juma.getByRole('option')).toHaveText(m.lang === 'sw' ? ['Hatari Ndogo', 'Hatari ya Wastani', 'Hatari Kubwa', 'Hakuna Kumbukumbu'] : ['Low Risk', 'Average Risk', 'High Risk', 'No Record Found']);
    await shot(juma, `review-credit-${m.lang}-${m.theme}`, { fullPage: false });
    await juma.keyboard.press('Escape');
    await juma.context().close();

    // Head of People and Culture: an application decided before D-99 keeps its outcome and note.
    const grace = await as(browser, 'LFB0051');
    await choose(grace, { lang: 'en', theme: 'light' });
    await openFromQueue(grace, 'SL-2026-00025');
    await choose(grace, m);
    await expect(grace.getByText(m.lang === 'sw' ? /^Safi, / : /^Clear, /)).toBeVisible();
    await expect(grace.getByText('Bureau check on name, mobile and NIDA only: clear.')).toBeVisible();
    await expect(grace.getByText(m.lang === 'sw' ? /umethibitishwa kutoka kwenye hati ya mshahara/ : /confirmed from the attached payslip/)).toBeVisible();
    await shot(grace, `review-hr-${m.lang}-${m.theme}`);

    // Staff details: probation end and retirement date worked out, no salary.
    await grace.goto('/staff');
    await grace.getByRole('row', { name: /Neema Mushi/ }).getByRole('link').click();
    await expect(grace.getByRole('heading', { level: 1 })).toHaveText('Neema Mushi');
    await expect(grace.getByText(m.lang === 'sw' ? 'Zimekokotolewa' : 'Worked out', { exact: true })).toBeVisible();
    await expect(grace.getByText('12 Jul 2049')).toBeVisible();
    await expect(grace.getByLabel(/Probation end date/)).toHaveCount(0);
    await shot(grace, `staff-detail-${m.lang}-${m.theme}`);

    // Staff upload: the eight columns.
    await grace.goto('/staff/import');
    await expect(grace.getByText(m.lang === 'sw' ? /Safu: Jina la kwanza/ : /Columns: First name, Surname, NIDA/)).toBeVisible();
    await shot(grace, `staff-upload-${m.lang}-${m.theme}`, { fullPage: false });
    await grace.context().close();
  }
});

test('Room from the payslip on apply and review, in both languages and themes (D-101)', async ({ browser }) => {
  const LINES = [{ label: 'Staff Loan - Personal', amount: 150000 }, { label: 'Staff Loan', amount: 70000 }];
  for (const m of MODES) {
    const daniel = await as(browser, 'LFB0067');
    await choose(daniel, { lang: 'en', theme: 'light' });
    await daniel.goto('/apply');
    await daniel.getByRole('radio', { name: /^Personal Loan/ }).click();
    await expect(daniel).toHaveURL(/\/apply\/[0-9a-f]{24}/);
    await attachPayslip(daniel, 'LFB0067', { lfbLines: LINES });
    await daniel.getByLabel('Amount').fill('5000000');
    await daniel.getByLabel('Tenor (months)').fill('24');
    await choose(daniel, m);
    // The payslip shows a Personal Loan deduction, so top-up starts ticked, saying why.
    const topUp = daniel.getByRole('checkbox', { name: m.lang === 'sw' ? /nyongeza|ongeza/i : /This tops up an existing staff loan/ });
    await expect(topUp).toBeChecked();
    await expect(daniel.getByText(m.lang === 'sw' ? /Imewekewa alama kwa sababu hati yako ya mshahara inaonyesha makato ya Staff Loan - Personal/ : 'Ticked because your payslip shows a Staff Loan - Personal deduction for this product. Untick it if this is a separate loan.')).toBeVisible();
    // A separate loan: unticked, every payslip deduction counts.
    await topUp.uncheck();
    await daniel.getByText(m.lang === 'sw' ? /Jinsi kikomo chako/ : 'How your limit is worked out').click();
    await expect(daniel.getByText(m.lang === 'sw' ? 'Toa makato ya hati ya mshahara' : 'Less payslip deductions', { exact: true })).toBeVisible();
    await expect(daniel.getByText(m.lang === 'sw' ? 'Ukiondoa mikopo iliyo kwenye mfumo huu ambayo bado haijaonekana kwenye hati ya mshahara' : 'Less loans in this system not yet on the payslip')).toBeVisible();
    await expect(daniel.getByText('−220,000')).toBeVisible();
    await shot(daniel, `room-new-${m.lang}-${m.theme}`);

    // A top-up of the Personal Loan line on the payslip, with no Staff Loans record.
    await topUp.check();
    await expect(daniel.getByText(m.lang === 'sw' ? /Unaongeza makato ya hati ya mshahara Staff Loan - Personal/ : /Topping up the payslip deduction Staff Loan - Personal/)).toBeVisible();
    await expect(daniel.getByText('−70,000')).toBeVisible();
    await shot(daniel, `room-topup-${m.lang}-${m.theme}`);
    daniel.once('dialog', (dialog) => dialog.accept());
    await daniel.getByRole('button', { name: m.lang === 'sw' ? /Ghairi ombi/ : 'Cancel application' }).click();
    await expect(daniel).toHaveURL(/\/$/);
    await daniel.context().close();

    // A reviewer sees the same steps on an application already submitted.
    const grace = await as(browser, 'LFB0051');
    await choose(grace, { lang: 'en', theme: 'light' });
    await openFromQueue(grace, 'SL-2026-00025');
    await choose(grace, m);
    await grace.getByText(m.lang === 'sw' ? 'Ukokotoaji hatua kwa hatua' : 'Step-by-step calculation').click();
    await expect(grace.getByText(m.lang === 'sw' ? 'Kinachopatikana kila mwezi: rejesho ambalo mwombaji anaweza kumudu' : 'Available each month: the instalment the applicant can afford')).toBeVisible();
    await shot(grace, `room-review-${m.lang}-${m.theme}`);
    await grace.context().close();
  }
});

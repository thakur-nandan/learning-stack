import { test, expect } from '@playwright/test';

const PAGE = 'rl/fundamentals/ppo/';

test('read marker, open questions and notes persist across reloads and show on the dashboard', async ({ page }) => {
	await page.goto(PAGE);
	await expect(page.locator('.paper-card')).toBeVisible();
	await expect(page.locator('.katex').first()).toBeVisible();

	// Status: both controls (top card + bottom bar) stay in sync and persist.
	await page.locator('.paper-card button[data-value="read"]').click();
	await expect(page.locator('.status-bar button[data-value="read"]')).toHaveAttribute('aria-checked', 'true');

	// Open questions: hints are collapsed; mark two questions as answerable.
	const q1 = page.locator('.oq-q').nth(0);
	await expect(q1.locator('.oq-covers ul')).toBeHidden();
	await q1.locator('.oq-covers summary').click();
	await expect(q1.locator('.oq-covers ul')).toBeVisible();
	await q1.locator('.oq-done').click();
	await page.locator('.oq-q').nth(1).locator('.oq-done').click();
	await expect(page.locator('.oq-count')).toContainText('2/');
	await page.locator('.oq-q').nth(1).locator('.oq-done').click();
	await expect(page.locator('.oq-count')).toContainText('1/');

	// Notes autosave.
	await page.locator('ls-notes textarea').fill('compare with GRPO clip');
	await expect(page.locator('.ls-saved')).toHaveText('Saved');

	await page.reload();
	await expect(page.locator('.paper-card button[data-value="read"]')).toHaveAttribute('aria-checked', 'true');
	await expect(page.locator('.oq-q').nth(0)).toHaveClass(/is-done/);
	await expect(page.locator('ls-notes textarea')).toHaveValue('compare with GRPO clip');

	// Dashboard reflects the stored progress.
	await page.goto('start/progress/');
	const rlCard = page.locator('.dash-card', { has: page.locator('.dc-name', { hasText: /^Reinforcement Learning$/ }) });
	await expect(rlCard).toContainText(/\b1\/\d+ read\b/);
	await expect(page.locator('.dash-table tbody tr').filter({ hasText: 'Proximal Policy' })).toContainText(/\b1\/\d/);

	// Reset clears the self-check.
	await page.goto(PAGE);
	await page.locator('.oq-reset').click();
	await expect(page.locator('.oq-count')).toHaveText('');
	await expect(page.locator('.oq-q.is-done')).toHaveCount(0);
});

test('skip goes to the next page, marks an unread item skipped, and never downgrades read', async ({ page }) => {
	await page.goto(PAGE);
	const skip = page.locator('ls-skip a:visible').first();
	const nextHref = await skip.getAttribute('href');
	await skip.click();
	await expect(page).toHaveURL(new RegExp(`${nextHref}$`));

	await page.goto(PAGE);
	await expect(page.locator('.paper-card button[data-value="skipped"]')).toHaveAttribute('aria-checked', 'true');
	await page.goto('start/progress/');
	const rlCard = page.locator('.dash-card', { has: page.locator('.dc-name', { hasText: /^Reinforcement Learning$/ }) });
	await expect(rlCard).toContainText('1 skipped');

	await page.goto(PAGE);
	await page.locator('.paper-card button[data-value="read"]').click();
	await page.locator('ls-skip a:visible').first().click();
	await page.goto(PAGE);
	await expect(page.locator('.paper-card button[data-value="read"]')).toHaveAttribute('aria-checked', 'true');
});

test('splash home page has no skip bar', async ({ page }) => {
	await page.goto('');
	await expect(page.locator('ls-skip')).toHaveCount(0);
});

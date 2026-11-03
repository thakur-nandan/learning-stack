import { defineConfig } from '@playwright/test';

export default defineConfig({
	testDir: './tests',
	timeout: 30_000,
	use: { baseURL: 'http://localhost:4329/learning-stack/' },
	webServer: {
		command: 'npx astro preview --port 4329',
		url: 'http://localhost:4329/learning-stack/',
		reuseExistingServer: true,
		timeout: 60_000,
	},
});

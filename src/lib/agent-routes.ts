// Vercel routes for AI assistants, which the adapter has no options for, so they're added to the routing it wrote
import type { AstroIntegration } from 'astro';
import fs from 'node:fs/promises';

const vary = { Vary: 'Accept' };
// Browsers never ask for Markdown, so they keep getting the HTML pages
const wantsMarkdown = [{ type: 'header', key: 'accept', value: '.*text/markdown.*' }];

export const agentRoutes = (): AstroIntegration => ({
	name: 'pocket-id-agent-routes',
	hooks: {
		'astro:build:done': async () => {
			const file = '.vercel/output/config.json';
			const config = JSON.parse(await fs.readFile(file, 'utf8'));

			// The landing page is a static file, so its rules have to come before Vercel looks for one
			const filesystem = config.routes.findIndex(
				(route: { handle?: string }) => route.handle === 'filesystem'
			);
			config.routes.splice(
				filesystem,
				0,
				{ src: '^/$', headers: vary, continue: true },
				{ src: '^/$', has: wantsMarkdown, dest: '/index.md' },
				// The path newer clients look for the AI Catalog at
				{ src: '^/\\.well-known/ard\\.json$', dest: '/.well-known/ai-catalog.json' }
			);

			// The adapter's last route answers every unknown address with the HTML not-found page
			config.routes.splice(
				-1,
				0,
				{ src: '^/.*$', headers: vary, continue: true },
				{ src: '^/.*$', has: wantsMarkdown, dest: '/404.md', status: 404 }
			);

			await fs.writeFile(file, JSON.stringify(config, null, '\t'));
		}
	}
});

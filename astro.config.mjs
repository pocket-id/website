// @ts-check
import starlight from '@astrojs/starlight';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, envField } from 'astro/config';
import { agentRoutes } from './src/lib/agent-routes.ts';
import { clientExamples } from './src/lib/client-example.ts';
import { sharedHead } from './src/sharedHead.ts';
import { sidebar } from './src/sidebar.ts';

const site = 'https://pocket-id.org';

export default defineConfig({
	site,
	trailingSlash: 'never',
	// Pages stay prerendered, the adapter only serves the server islands for the landing page numbers and the sponsor list
	adapter: vercel(),
	// Permanent redirects for moved pages, which the adapter writes into Vercel's routing
	redirects: {
		'/docs': { status: 308, destination: '/docs/introduction' },
		'/sponsors': { status: 308, destination: '/docs/helping-out/sponsors' },
		'/sitemap.xml': { status: 308, destination: '/sitemap-index.xml' },
		'/llms-small.txt': { status: 308, destination: '/llms-full.txt' },
		'/docs/advanced/nginx-reverse-proxy': { status: 308, destination: '/docs/setup/reverse-proxy' },
		// Addresses of the SvelteKit site that search engines still have indexed
		'/docs/changelog': { status: 308, destination: '/changelog' },
		'/api.md': { status: 308, destination: '/docs/api' },
		// Pages that the v3 rewrite merged into others
		'/docs/configuration/allowed-groups': {
			status: 308,
			destination: '/docs/setup/connect-an-app#who-can-sign-in'
		},
		'/docs/configuration/appdashboard': {
			status: 308,
			destination: '/docs/guides/clients#show-the-app-on-my-apps'
		},
		'/docs/configuration/analytics': { status: 308, destination: '/docs/advanced/hardening' },
		// Pages named after OIDC clients before they became clients
		'/docs/guides/oidc-clients': { status: 308, destination: '/docs/guides/clients' },
		'/docs/guides/oidc-client-authentication': {
			status: 308,
			destination: '/docs/guides/client-authentication'
		},
		'/docs/advanced/custom-keys': { status: 308, destination: '/docs/advanced/hardening' },
		'/docs/setup/data-export-import': { status: 308, destination: '/docs/setup/backups' },
		'/docs/setup/migrate-to-v1': { status: 308, destination: '/docs/setup/upgrade-to-v3' },
		'/docs/setup/major-releases/migrate-v1': {
			status: 308,
			destination: '/docs/setup/upgrade-to-v3'
		},
		'/docs/setup/major-releases/migrate-v2': {
			status: 308,
			destination: '/docs/setup/upgrade-to-v3'
		},
		'/docs/advanced/mcp': { status: 308, destination: '/docs/guides/mcp' },
		// Pingvin Share is archived and lives on as the fork Pingvin Share X
		'/docs/client-examples/pingvin': {
			status: 308,
			destination: '/docs/client-examples/pingvin-share-x'
		}
	},
	env: {
		schema: {
			// Optional, raises the GitHub API rate limit for the stats on the landing page
			GITHUB_TOKEN: envField.string({ context: 'server', access: 'secret', optional: true }),
			// Classic tokens with the read:user scope of each maintainer, without which the sponsors page shows no sponsor list
			SPONSORS_GITHUB_TOKEN_STONITH404: envField.string({
				context: 'server',
				access: 'secret',
				optional: true
			}),
			SPONSORS_GITHUB_TOKEN_KMENDELL: envField.string({
				context: 'server',
				access: 'secret',
				optional: true
			})
		}
	},
	vite: {
		plugins: [tailwindcss()]
	},
	integrations: [
		// Writes the "Create the client in Pocket ID" section of client examples from their frontmatter
		clientExamples(),
		// Serves the landing and not-found pages as Markdown to AI assistants that ask for it
		agentRoutes(),
		starlight({
			title: 'Pocket ID',
			description:
				'Pocket ID is the most user-friendly OpenID Connect Certified™ and OAuth 2.0 provider that lets users sign in to your applications with passkeys.',
			favicon: '/favicon.svg',
			head: sharedHead(site),
			routeMiddleware: './src/routeData.ts',
			logo: {
				light: './src/assets/logo-light.svg',
				dark: './src/assets/logo-dark.svg'
			},
			customCss: ['./src/styles/global.css'],
			components: {
				// Puts the main sections next to the title and search on the right
				Header: './src/components/overrides/Header.astro',
				// Adds a preview label or the current release next to the social links
				SocialIcons: './src/components/overrides/SocialIcons.astro',
				// Shows the title in the brand's display face and the description below it
				PageTitle: './src/components/overrides/PageTitle.astro',
				// A single button that switches between light and dark, like the app's
				ThemeSelect: './src/components/overrides/ThemeSelect.astro'
			},
			expressiveCode: {
				// Names the pages use for languages Shiki knows under another name
				shiki: { langAlias: { env: 'dotenv', conf: 'nginx', cfg: 'ini', Yaml: 'yaml' } },
				styleOverrides: {
					borderRadius: '0.75rem',
					borderColor: 'transparent',
					codeBackground: 'var(--code-bg)',
					codeFontSize: '0.8125rem',
					codeLineHeight: '1.65',
					frames: {
						shadowColor: 'transparent',
						editorTabBarBackground: 'var(--code-chrome)',
						editorTabBarBorderBottomColor: 'var(--sl-color-hairline)',
						terminalTitlebarBackground: 'var(--code-chrome)',
						terminalTitlebarDotsForeground: 'transparent',
						terminalTitlebarDotsOpacity: '0',
						terminalTitlebarBorderBottomColor: 'var(--sl-color-hairline)',
						editorActiveTabIndicatorTopColor: 'transparent',
						editorActiveTabIndicatorBottomColor: 'var(--sl-color-white)'
					}
				}
			},
			social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/pocket-id/pocket-id' }],
			editLink: { baseUrl: 'https://github.com/pocket-id/website/edit/main/' },
			lastUpdated: false,
			sidebar
		})
	]
});

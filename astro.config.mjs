// @ts-check
import starlight from '@astrojs/starlight';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, envField } from 'astro/config';
import starlightLlmsTxt from 'starlight-llms-txt';
import { clientExamples } from './src/lib/client-example.ts';
import { sharedHead } from './src/sharedHead.ts';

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
		starlight({
			title: 'Pocket ID',
			plugins: [
				// AI assistants read the docs as plain Markdown from /llms.txt and the files it links to
				starlightLlmsTxt({
					promote: ['docs/introduction', 'docs/setup/**', 'docs/configuration/**'],
					demote: ['docs/client-examples/**', 'changelog'],
					optionalLinks: [
						{
							label: 'OpenAPI spec',
							url: `${site}/openapi.json`,
							description: 'every route of the Pocket ID REST API with its parameters and schemas'
						}
					]
				})
			],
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
			sidebar: [
				// Every group starts folded except the one holding the current page, so the sidebar doesn't compete with the page
				// The sidebar follows a reader's path: get it running, bring people in, connect apps, build on it, run it in production, look things up
				{
					label: 'Getting started',
					collapsed: true,
					items: [
						'docs/introduction',
						'docs/setup/installation',
						'docs/setup/reverse-proxy',
						'docs/setup/first-admin',
						'docs/setup/connect-an-app'
					]
				},
				{
					label: 'People',
					collapsed: true,
					items: [
						'docs/setup/user-management',
						'docs/guides/sign-in-methods',
						'docs/configuration/email',
						'docs/configuration/ldap'
					]
				},
				{
					label: 'Apps',
					collapsed: true,
					items: [
						// The guides for each app are reached from the overview and the header, since listing about a hundred of them would bury the rest of the sidebar
						{ label: 'Client examples', link: '/docs/client-examples' },
						'docs/guides/clients',
						'docs/advanced/callback-url-wildcards',
						'docs/guides/scopes-and-claims',
						'docs/guides/proxy-services',
						'docs/configuration/scim',
						'docs/guides/client-authentication',
						'docs/guides/client-id-metadata-documents'
					]
				},
				{
					label: 'APIs and automation',
					collapsed: true,
					items: [
						'docs/guides/apis',
						'docs/api',
						'docs/guides/terraform',
						'docs/guides/mcp',
						{ label: 'API endpoints', link: '/docs/api/endpoints' }
					]
				},
				{
					label: 'Make it yours',
					collapsed: true,
					items: ['docs/configuration/appearance', 'docs/configuration/features']
				},
				{
					label: 'Self-hosting',
					collapsed: true,
					items: [
						'docs/setup/upgrade-to-v3',
						'docs/setup/upgrading',
						'docs/setup/backups',
						'docs/setup/database',
						'docs/advanced/high-availability',
						'docs/advanced/hardening',
						'docs/advanced/monitoring'
					]
				},
				{
					label: 'Troubleshooting',
					collapsed: true,
					items: ['docs/troubleshooting/common-issues', 'docs/troubleshooting/account-recovery']
				},
				{
					label: 'Reference',
					collapsed: true,
					items: [
						'docs/configuration/environment-variables',
						'docs/reference/cli',
						'docs/reference/oidc',
						'changelog'
					]
				},
				{
					label: 'Helping out',
					collapsed: true,
					items: [
						'docs/helping-out/contributing',
						'docs/helping-out/development',
						'docs/helping-out/documentation',
						'docs/helping-out/translating',
						'docs/helping-out/sponsors'
					]
				},
				{
					label: 'Community',
					collapsed: true,
					items: [
						{ label: 'Demo', link: 'https://demo.pocket-id.org', attrs: { target: '_blank' } },
						{ label: 'Discord', link: 'https://discord.gg/8wudU9KaxM', attrs: { target: '_blank' } }
					]
				}
			]
		})
	]
});

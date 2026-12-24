// The docs navigation, used by the Starlight config and by /llms.txt, which lists the pages in the same groups
import type { StarlightUserConfig } from '@astrojs/starlight/types';

export const sidebar = [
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
] satisfies StarlightUserConfig['sidebar'];

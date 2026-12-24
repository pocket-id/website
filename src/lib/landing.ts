// The texts of the landing page, shared by the page itself and its Markdown version at /index.md
export const description =
	'Pocket ID is an easy-to-use, self-hosted OpenID Connect Certified™ and OAuth 2.0 provider. Users sign in to your apps with passkeys instead of passwords.';

// The features that get a stage of their own on the page
export const features = {
	passkeys: {
		title: 'Passkeys instead of passwords',
		text: 'There are no passwords in Pocket ID. Users sign in from their device, their password manager or a security key with a passkey.',
		href: '/docs/guides/sign-in-methods'
	},
	easy: {
		title: 'Easy to use',
		text: 'Pocket ID is made to be simple, both for the people who sign in and for whoever sets it up.'
	},
	access: {
		title: 'Access by group',
		text: "Limit a client to a few user groups. Anyone outside those groups can't sign in to it.",
		href: '/docs/setup/connect-an-app#who-can-sign-in'
	},
	apps: {
		title: 'My apps',
		text: "The My apps page shows each user the apps they have access to. The ones they've pinned sit on top.",
		href: '/docs/guides/clients#show-the-app-on-my-apps'
	},
	api: {
		title: 'Access tokens for your APIs',
		text: 'Define an API and its permissions. Clients then get tokens that only allow what they were granted.',
		href: '/docs/guides/apis'
	},
	audit: {
		title: 'Audit log',
		text: 'Every sign-in gets logged with its device, IP address and rough location. You can look at the log for one user, or for the whole instance.'
	}
};

// The features that are told in a line each, below the ones that get a stage
export const moreFeatures = [
	{
		title: 'LDAP sync',
		text: 'Pull in users and groups from LDAP or Active Directory, and keep them in sync.',
		href: '/docs/configuration/ldap'
	},
	{
		title: 'SCIM provisioning',
		text: 'Accounts in your apps get created and removed as you change them in Pocket ID.',
		href: '/docs/configuration/scim'
	},
	{
		title: 'Claim mappings',
		text: 'Decide which claims each app gets, and in which token.',
		href: '/docs/guides/scopes-and-claims'
	},
	{
		title: 'Low resource usage',
		text: "It's a single binary with SQLite built in. If you'd rather use PostgreSQL, that works too.",
		href: '/docs/setup/installation'
	},
	{
		title: 'Machine-to-machine',
		text: 'Background jobs and other services can get a token for your APIs, with no user involved.',
		href: '/docs/guides/apis#get-a-token'
	},
	{
		title: 'REST API',
		text: 'Got an API key? Then you can manage users, groups and clients through the API.',
		href: '/docs/api'
	},
	{
		title: 'Terraform provider',
		text: 'Manage your users, groups, clients and settings as code, with Terraform or OpenTofu.',
		href: '/docs/guides/terraform'
	},
	{
		title: 'Federated client credentials',
		text: 'Workloads running on Kubernetes, GitLab CI or Azure can authenticate with no client secret at all.',
		href: '/docs/guides/client-authentication'
	}
];

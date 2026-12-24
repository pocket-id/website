// The "Create the client in Pocket ID" section of a client example, written from the `client` frontmatter where the page has a `::create-client` line
// Every guide then uses the same steps and the current labels of Pocket ID, and a label that changes in the app only needs changing here
import type { AstroIntegration } from 'astro';
import { z } from 'astro/zod';

// The values the client's page shows, with the labels of Pocket ID, see connection-details.svelte and secret-reveal.svelte
const values = {
	clientId: 'Client ID',
	clientSecret: 'Client secret',
	discoveryUrl: 'Discovery URL',
	issuerUrl: 'Issuer',
	authorizationUrl: 'Authorization',
	tokenUrl: 'Token',
	userinfoUrl: 'Userinfo',
	logoutUrl: 'End session',
	certificateUrl: 'JWKS',
	userId: 'User ID'
} as const;

// The secret sits above the connection details, which show these three right away and the others behind "Show all endpoints"
const shownByDefault: ValueKey[] = ['clientId', 'clientSecret', 'discoveryUrl', 'issuerUrl'];

type ValueKey = keyof typeof values;

export const clientSchema = z.object({
	// Where Pocket ID may send users back to after they signed in
	callbackUrls: z.array(z.string()).min(1),
	// Where Pocket ID may send users back to after they signed out
	logoutCallbackUrls: z.array(z.string()).optional(),
	// Single-page, mobile and desktop apps that can't keep a secret
	public: z.boolean().default(false),
	pkce: z.boolean().default(false),
	// For apps that expect a fixed client ID
	customClientId: z.string().optional(),
	launchUrl: z.string().optional(),
	// The groups the guide created for the app, instead of letting the reader choose
	allowedGroups: z.array(z.string()).optional(),
	// The values the app asks for, the client ID, secret and discovery URL when left out
	values: z.array(z.enum(Object.keys(values) as [ValueKey, ...ValueKey[]])).optional()
});

export type ClientExample = z.infer<typeof clientSchema>;

const bold = (label: string) => `**${label}**`;
const code = (value: string) => `\`${value}\``;

// "a", "a and b", "a, b and c"
function list(items: string[]) {
	return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
}

// A single URL fits on the line, several go in a block below it
function urls(intro: string, items: string[]) {
	if (items.length === 1) return [`${intro} ${code(items[0])}.`];
	return [`${intro}:`, '```text', ...items, '```'];
}

export function createClientMarkdown(title: string, client: ClientExample) {
	const wanted =
		client.values ??
		(client.public ? ['clientId', 'discoveryUrl'] : ['clientId', 'clientSecret', 'discoveryUrl']);
	const copied = wanted.filter(
		(key) => key !== 'userId' && !(client.public && key === 'clientSecret')
	);
	const visible = copied
		.filter((key) => shownByDefault.includes(key))
		.map((key) => `the ${bold(values[key])}`);
	const hidden = copied
		.filter((key) => !shownByDefault.includes(key))
		.map((key) => `the ${bold(values[key])}`);

	// The create sheet takes a single callback URL, so any others are added on the client's page afterwards
	const [firstCallback, ...moreCallbacks] = client.callbackUrls;
	const name = [`Enter a name such as ${code(title)}`];
	if (client.public) name.push(`pick ${bold('Public')} as the ${bold('Client type')}`);
	name.push(`enter ${code(firstCallback)} as the ${bold('Callback URL')}`);
	const create = [`${list(name)}.`];
	if (client.customClientId)
		create.push(
			`Click ${bold('Set a custom client ID')} and enter ${code(client.customClientId)}, which the app expects.`
		);

	const copy = [
		visible.length
			? `Click ${bold('Create client')} and copy ${list(visible)}.`
			: `Click ${bold('Create client')}.`
	];
	if (hidden.length)
		copy.push(
			`Click ${bold('Show all endpoints')} and ${visible.length ? 'also ' : ''}copy ${list(hidden)}.`
		);
	if (copied.includes('clientSecret')) copy.push('The client secret is only shown once.');

	const general: string[][] = [];
	if (moreCallbacks.length)
		general.push(
			urls(
				`Under ${bold('Redirects')}, add the other ${moreCallbacks.length > 1 ? 'callback URLs' : 'callback URL'} to ${bold('Callback URLs')}`,
				moreCallbacks
			)
		);
	if (client.launchUrl)
		general.push([
			`Under ${bold('Application')}, set ${bold('Launch URL')} to ${code(client.launchUrl)}.`
		]);
	if (client.pkce && !client.public)
		general.push([`Under ${bold('Security')}, turn on ${bold('PKCE')}.`]);
	if (client.logoutCallbackUrls?.length)
		general.push(
			urls(
				`Open ${bold('Advanced')} and add ${client.logoutCallbackUrls.length > 1 ? 'these' : 'this'} to ${bold('Logout callback URLs')} under ${bold('Sign-out')}`,
				client.logoutCallbackUrls
			)
		);
	if (general.length) general.push([`Click ${bold('Save')}.`]);

	const steps: string[][] = [
		[`In Pocket ID, open ${bold('Administration → Clients')} and click ${bold('Add client')}.`],
		create,
		copy,
		...general,
		client.allowedGroups?.length
			? [
					`On the ${bold('Access')} tab, tick ${list(client.allowedGroups.map(code))} under ${bold('Allowed groups')} and click ${bold('Save')}.`
				]
			: [
					`On the ${bold('Access')} tab, tick the groups that may sign in under ${bold('Allowed groups')} and click ${bold('Save')}, or pick ${bold('All users')}.`
				]
	];
	if (wanted.includes('userId'))
		steps.push([
			`Open ${bold('Administration → Users')} and open a user who should sign in to ${title}.`,
			`Click ${bold('More actions')} (⋯) and ${bold('Copy user ID')}, which is the subject (${code('sub')}) the app asks for.`
		]);

	// Lines after the first of a step are indented to stay inside its list item, and no blank lines keep the list as tight as a written one
	const items = steps.map((lines, i) =>
		[`${i + 1}. ${lines[0]}`, ...lines.slice(1).map((line) => `   ${line}`)].join('\n')
	);
	return `## Create the client in Pocket ID\n\n${items.join('\n')}`;
}

// Markdown plugin for the Satteri processor that replaces the `::create-client` line with the section
const createClientPlugin = {
	name: 'pocket-id-create-client',
	leafDirective(
		node: { name: string },
		ctx: { data: Record<string, any>; fileURL: URL | undefined }
	) {
		if (node.name !== 'create-client') return;
		const frontmatter = ctx.data.astro?.frontmatter ?? {};
		const parsed = clientSchema.safeParse(frontmatter.client);
		if (!parsed.success)
			throw new Error(
				`${ctx.fileURL?.pathname}: ::create-client needs a valid \`client\` in the frontmatter: ${parsed.error.message}`
			);
		return { raw: createClientMarkdown(frontmatter.title, parsed.data) };
	}
};

// Registers the plugin before Starlight's, which turns directives no plugin handled back into text
export const clientExamples = (): AstroIntegration => ({
	name: 'pocket-id-client-examples',
	hooks: {
		'astro:config:setup': ({ config }) => {
			const options = config.markdown.processor?.options as
				| { mdastPlugins?: unknown[] }
				| undefined;
			if (!options?.mdastPlugins)
				throw new Error('The client examples need the Satteri Markdown processor');
			options.mdastPlugins.push(createClientPlugin);
		}
	}
});

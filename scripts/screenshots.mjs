// Captures the screenshots in src/assets/screens from a fresh Pocket ID container filled with demo data, once in the light and once in the dark theme
// Needs Docker, OpenSSL and Playwright's Chromium (pnpm exec playwright install chromium), and runs with `node scripts/screenshots.mjs`
// Naming steps runs only those and keeps the other images, for example `node scripts/screenshots.mjs consent my-apps`
// POCKET_ID_IMAGE picks the image to capture, by default pocket-id-docs:local
// Build that one in a Pocket ID checkout with `docker build --load -f docker/Dockerfile -t pocket-id-docs:local .`
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const docs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(docs, 'src/assets/screens');
const image = process.env.POCKET_ID_IMAGE ?? 'pocket-id-docs:local';
const port = 14110;
const base = `http://localhost:${port}`;
const container = 'pocket-id-docs-screenshots';
const network = 'pocket-id-docs-screenshots';
const apiKey = 'docs-screenshots-static-api-key';
const themes = ['light', 'dark'];
const viewport = { width: 1180, height: 740 };

// The container ---------------------------------------------------------------

function docker(...args) {
	return execFileSync('docker', args, {
		encoding: 'utf8',
		stdio: ['ignore', 'pipe', 'pipe']
	}).trim();
}

// The demo apps answer for orders.example.com and app.example.com on a network of their own, with a certificate Pocket ID trusts
function startDemoApps() {
	const tls = fs.mkdtempSync(path.join(os.tmpdir(), 'pocket-id-docs-tls-'));
	execFileSync(
		'openssl',
		[
			'req',
			'-x509',
			'-newkey',
			'ec',
			'-pkeyopt',
			'ec_paramgen_curve:prime256v1',
			'-nodes',
			'-days',
			'2',
			'-subj',
			'/CN=Docs demo apps',
			'-addext',
			'subjectAltName=DNS:orders.example.com,DNS:app.example.com',
			'-keyout',
			path.join(tls, 'key.pem'),
			'-out',
			path.join(tls, 'cert.pem')
		],
		{ stdio: 'ignore' }
	);
	docker('network', 'create', network);
	docker(
		'run',
		'-d',
		'--name',
		`${container}-apps`,
		'--network',
		network,
		'--network-alias',
		'orders.example.com',
		'--network-alias',
		'app.example.com',
		'-v',
		`${tls}:/tls:ro`,
		'-v',
		`${path.join(docs, 'scripts/screenshots-demo-apps.mjs')}:/demo-apps.mjs:ro`,
		'node:22-slim',
		'node',
		'/demo-apps.mjs'
	);
	return path.join(tls, 'cert.pem');
}

// The static API key seeds the demo data, and since it belongs to no user it never shows up in the users list
async function start() {
	stop();
	const cert = startDemoApps();
	const env = {
		APP_URL: base,
		ENCRYPTION_KEY: 'docs-screenshots-encryption-key',
		STATIC_API_KEY: apiKey,
		VERSION_CHECK_DISABLED: 'true',
		ANALYTICS_DISABLED: 'true',
		// The seeded sign-ins from other devices name a public address and Cloudflare's location headers, so the history shows cities instead of the local network
		TRUST_PROXY: 'true',
		CLOUDFLARE_LOCATION_HEADERS: 'true',
		// The demo apps live on the private Docker network, which Pocket ID only calls when told to
		OUTBOUND_ALLOWED_HOSTS_SCIM: 'orders.example.com',
		OUTBOUND_ALLOWED_HOSTS_CLIENT_METADATA: 'app.example.com',
		// The app name keeps its default, but coming from the environment it shows the lock the General tab capture is about
		APP_NAME: 'Pocket ID'
	};
	docker(
		'run',
		'-d',
		'--name',
		container,
		'--network',
		network,
		'-p',
		`${port}:1411`,
		// Go reads every file in /etc/ssl/certs, so the demo apps' certificate joins the system ones
		'-v',
		`${cert}:/etc/ssl/certs/docs-demo-apps.pem:ro`,
		...Object.entries(env).flatMap(([k, v]) => ['-e', `${k}=${v}`]),
		image
	);
	for (let i = 0; i < 180; i++) {
		try {
			if ((await fetch(`${base}/healthz`)).ok) return;
		} catch {}
		await new Promise((r) => setTimeout(r, 500));
	}
	throw new Error(
		`Pocket ID did not become healthy:\n${docker('logs', '--tail', '30', container)}`
	);
}

function stop() {
	for (const args of [
		['rm', '-f', container, `${container}-apps`],
		['network', 'rm', network]
	]) {
		try {
			docker(...args);
		} catch {}
	}
}

// The demo data ---------------------------------------------------------------

async function api(method, route, body, headers = {}) {
	const form = body instanceof FormData;
	const res = await fetch(`${base}${route}`, {
		method,
		// The audit log names the device of every change, which reads better as a script than as Node's default user agent
		headers: {
			'X-API-Key': apiKey,
			'User-Agent': 'curl/8.7.1',
			...(form ? {} : { 'Content-Type': 'application/json' }),
			...headers
		},
		body: form || body === undefined ? body : JSON.stringify(body)
	});
	if (!res.ok) throw new Error(`${method} ${route}: ${res.status} ${await res.text()}`);
	return res.status === 204 ? undefined : res.json().catch(() => undefined);
}

// Features beyond these are on only for the captures that need them, because each one adds pages and tabs that the other captures would show
const seededFeatures = ['apis', 'ldap'];

async function enableFeatures(...features) {
	await api('PATCH', '/api/admin/application-configuration', {
		enabledFeatures: JSON.stringify([...seededFeatures, ...features])
	});
}

// App icons from the selfh.st collection, the same one the client examples page and the logo picker use
// They're uploaded rather than passed as a logo URL, because the CDN sometimes refuses Pocket ID's downloads
async function icon(name) {
	const res = await fetch(`https://cdn.jsdelivr.net/gh/selfhst/icons@main/svg/${name}.svg`);
	if (!res.ok) throw new Error(`Icon ${name}: ${res.status}`);
	const form = new FormData();
	form.append(
		'file',
		new Blob([await res.arrayBuffer()], { type: 'image/svg+xml' }),
		`${name}.svg`
	);
	return form;
}

// Jason is the admin every capture is signed in as
const users = [
	{
		username: 'jason',
		firstName: 'Jason',
		lastName: 'Duval',
		isAdmin: true,
		groups: ['admins', 'family', 'developers', 'media']
	},
	{ username: 'alex', firstName: 'Alex', lastName: 'Rivera', groups: ['family', 'media'] },
	{ username: 'sam', firstName: 'Sam', lastName: 'Lee', groups: ['developers'] },
	{ username: 'jordan', firstName: 'Jordan', lastName: 'Patel', groups: ['family'] },
	{ username: 'casey', firstName: 'Casey', lastName: 'Nguyen', groups: ['developers', 'media'] },
	{ username: 'riley', firstName: 'Riley', lastName: 'Chen', groups: ['media'] }
];
const groups = [
	{ name: 'admins', friendlyName: 'Admins' },
	{ name: 'family', friendlyName: 'Family' },
	{ name: 'developers', friendlyName: 'Developers' },
	{ name: 'media', friendlyName: 'Media' }
];
const clients = [
	{
		name: 'Nextcloud',
		icon: 'nextcloud',
		host: 'cloud',
		groups: ['family', 'admins'],
		callback: '/apps/user_oidc/code'
	},
	// Immich's mobile app comes back through a callback URL of its own, which the redirects capture shows next to the web ones
	{
		name: 'Immich',
		icon: 'immich',
		host: 'photos',
		groups: ['family'],
		callback: '/auth/login',
		moreCallbackURLs: ['https://photos.example.com/user-settings', 'app.immich:///oauth-callback']
	},
	{
		name: 'Jellyfin',
		icon: 'jellyfin',
		host: 'jellyfin',
		groups: ['media'],
		callback: '/sso/OID/redirect/pocket-id'
	},
	{
		name: 'Paperless-ngx',
		icon: 'paperless-ngx',
		host: 'paperless',
		groups: ['family'],
		callback: '/accounts/oidc/pocket-id/login/callback/'
	},
	{
		name: 'Home Assistant',
		icon: 'home-assistant',
		host: 'home',
		groups: ['family', 'admins'],
		callback: '/auth/oidc/callback'
	},
	{ name: 'Mealie', icon: 'mealie', host: 'recipes', groups: ['family'], callback: '/login' },
	{
		name: 'Grafana',
		icon: 'grafana',
		host: 'grafana',
		groups: ['developers', 'admins'],
		callback: '/login/generic_oauth'
	},
	{ name: 'Proxmox', icon: 'proxmox', host: 'proxmox', groups: ['admins'], callback: '' },
	{
		name: 'Audiobookshelf',
		icon: 'audiobookshelf',
		host: 'audiobooks',
		groups: ['media'],
		callback: '/auth/openid/callback'
	}
];
// Phones and laptops away from home, each with its own address so the sign-in rate limit doesn't catch them
const devices = {
	iphone: {
		'User-Agent':
			'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
		'X-Forwarded-For': '203.0.113.24',
		'CF-IPCountry': 'CH',
		'CF-IPCity': 'Zürich'
	},
	android: {
		'User-Agent':
			'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36',
		'X-Forwarded-For': '198.51.100.71',
		'CF-IPCountry': 'DE',
		'CF-IPCity': 'Berlin'
	},
	windows: {
		'User-Agent':
			'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36 Edg/141.0.0.0',
		'X-Forwarded-For': '192.0.2.145',
		'CF-IPCountry': 'AT',
		'CF-IPCity': 'Vienna'
	},
	firefox: {
		'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64; rv:144.0) Gecko/20100101 Firefox/144.0',
		'X-Forwarded-For': '203.0.113.88',
		'CF-IPCountry': 'FR',
		'CF-IPCity': 'Lyon'
	}
};

// Signs a user in with a login code from one of the devices above, which leaves a sign-in in the history and a session in the devices list
async function signInFrom(userId, device) {
	const { token } = await api('POST', `/api/admin/users/${userId}/one-time-access-token`, {
		ttl: '15m'
	});
	// Cloudflare sends a city like Zürich as UTF-8 bytes, while fetch sends each character as a single byte, so the values go out as their UTF-8 bytes
	const headers = Object.fromEntries(
		Object.entries(devices[device]).map(([k, v]) => [k, Buffer.from(v).toString('latin1')])
	);
	await api('POST', '/api/one-time-access-token?remember=true', { token }, headers);
}

async function seed() {
	const groupIds = {};
	for (const g of groups) groupIds[g.name] = (await api('POST', '/api/admin/user-groups', g)).id;

	const userIds = {};
	for (const { groups: memberOf, ...u } of users) {
		const created = await api('POST', '/api/admin/users', {
			...u,
			email: `${u.username}@example.com`,
			emailVerified: true,
			displayName: `${u.firstName} ${u.lastName}`,
			userGroupIds: memberOf.map((name) => groupIds[name])
		});
		userIds[u.username] = created.id;
	}

	const clientIds = {};
	for (const c of clients) {
		const url = `https://${c.host}.example.com`;
		const created = await api('POST', '/api/admin/oidc/clients', {
			name: c.name,
			callbackURLs: [`${url}${c.callback}`, ...(c.moreCallbackURLs ?? [])],
			launchURL: url,
			isGroupRestricted: true
		});
		clientIds[c.name] = created.id;
		await api('PUT', `/api/admin/oidc/clients/${created.id}/allowed-user-groups`, {
			userGroupIds: c.groups.map((name) => groupIds[name])
		});
		await api('POST', `/api/admin/oidc/clients/${created.id}/logo?light=true`, await icon(c.icon));
	}

	// A second Immich secret that expires shows how a secret is rotated without downtime
	await api('POST', `/api/admin/oidc/clients/${clientIds.Immich}/secrets`, {
		expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString()
	});

	// An API with two permissions, which a client of its own may request on behalf of its users
	const ordersApi = await api('POST', '/api/admin/apis', {
		name: 'Orders API',
		resource: 'https://api.orders.example.com'
	});
	const { permissions } = await api('PUT', `/api/admin/apis/${ordersApi.id}/permissions`, {
		permissions: [
			{
				key: 'read:orders',
				name: 'Read orders',
				description: 'View orders and their status',
				icon: 'eye'
			},
			{
				key: 'write:orders',
				name: 'Write orders',
				description: 'Create, change and cancel orders',
				icon: 'pen'
			}
		]
	});
	const ordersApp = await api('POST', '/api/admin/oidc/clients', {
		name: 'Orders App',
		callbackURLs: ['https://orders.example.com/callback'],
		isGroupRestricted: false
	});
	await api('PUT', `/api/admin/apis/${ordersApi.id}/clients/${ordersApp.id}`, {
		userDelegatedAccess: true,
		userDelegatedPermissionIds: permissions.map((p) => p.id),
		clientAccess: false,
		clientPermissionIds: []
	});

	// The APIs and LDAP pages only show while their feature is on, and example LDAP settings keep the LDAP form from being empty
	// Signup tokens show in the users header only while sign-ups need one, and a mail server that isn't turned on yet fills the email settings
	await api('PATCH', '/api/admin/application-configuration', {
		enabledFeatures: JSON.stringify(seededFeatures),
		allowUserSignups: 'withToken',
		smtpHost: 'smtp.example.com',
		smtpPort: '587',
		smtpUser: 'id@example.com',
		smtpPassword: 'docs-screenshots-smtp-password',
		smtpFrom: 'id@example.com',
		smtpTls: 'starttls',
		ldapUrl: 'ldaps://ldap.example.com:636',
		ldapBindDn: 'cn=pocket-id,ou=services,dc=example,dc=com',
		ldapBase: 'dc=example,dc=com',
		ldapAttributeUserUniqueIdentifier: 'entryUUID',
		ldapAttributeUserUsername: 'uid',
		ldapAttributeUserEmail: 'mail',
		ldapAttributeUserFirstName: 'givenName',
		ldapAttributeUserLastName: 'sn',
		ldapAttributeGroupUniqueIdentifier: 'entryUUID',
		ldapAttributeGroupName: 'cn',
		ldapAdminGroupName: 'pocket-id-admins'
	});

	// Sign-ins from around the family, so the audit log and the devices lists look lived in
	await signInFrom(userIds.alex, 'iphone');
	await signInFrom(userIds.jordan, 'android');
	await signInFrom(userIds.sam, 'firefox');
	await signInFrom(userIds.casey, 'windows');
	await signInFrom(userIds.jason, 'iphone');
	await signInFrom(userIds.jason, 'windows');

	const { token } = await api('POST', `/api/admin/users/${userIds.jason}/one-time-access-token`, {
		ttl: '1h'
	});
	return {
		token,
		userIds,
		groupIds,
		clientIds,
		ordersApiId: ordersApi.id,
		ordersAppId: ordersApp.id
	};
}

// The browser ------------------------------------------------------------------

// A regular desktop Chrome user agent, so the audit log names the device the way it would for a real visitor
const userAgent =
	'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36';

async function context(browser, theme, storageState) {
	return browser.newContext({
		viewport,
		deviceScaleFactor: 2,
		colorScheme: theme,
		reducedMotion: 'reduce',
		storageState,
		userAgent
	});
}

// A virtual authenticator stands in for the passkey prompt, optionally holding Jason's passkey from an earlier context
async function authenticator(page, credential) {
	const cdp = await page.context().newCDPSession(page);
	await cdp.send('WebAuthn.enable');
	const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', {
		options: {
			protocol: 'ctap2',
			transport: 'internal',
			hasResidentKey: true,
			hasUserVerification: true,
			isUserVerified: true
		}
	});
	if (credential) await cdp.send('WebAuthn.addCredential', { authenticatorId, credential });
	return { cdp, authenticatorId };
}

// Signs Jason in like a new admin would: the login code, the "Stay signed in?" step and a first passkey, then once more with that passkey
// The passkey sign-in leaves the session confirmed, so sensitive admin changes don't ask for the passkey right away
async function signIn(browser, { token, clientIds }) {
	const ctx = await context(browser, 'light');
	const page = await ctx.newPage();
	const { cdp, authenticatorId } = await authenticator(page);

	await page.goto(`${base}/lc/${token}`);
	await page.getByRole('button', { name: 'Sign in', exact: true }).click();
	await page.getByRole('button', { name: 'Stay signed in', exact: true }).click();
	await page.getByRole('button', { name: 'Add passkey', exact: true }).click();
	await page.waitForURL(/\/settings\/account/);

	await page.goto(`${base}/logout`);
	await page.getByRole('button', { name: 'Sign out', exact: true }).click();
	await page.getByRole('heading', { name: 'Signed out' }).waitFor();
	await page.goto(`${base}/login`);
	await page.getByRole('button', { name: 'Sign in with passkey' }).click();
	await page.waitForURL(/\/settings\//);

	// Signing in to a few apps fills My apps with recently used apps and the history with authorizations
	// The apps don't exist, so each sign-in gets a tab of its own that closes before the browser goes on to the app
	for (const name of ['Nextcloud', 'Jellyfin', 'Home Assistant', 'Paperless-ngx']) {
		const tab = await ctx.newPage();
		await tab.goto(authorizeUrl(clientIds[name], name));
		await tab.getByRole('button', { name: `Continue to ${name}` }).click();
		await tab.getByRole('heading', { name: 'Signed in' }).waitFor();
		await tab.close();
	}

	// Pinned apps fill the top row of My apps
	await page.request.patch(`${base}/api/users/me/preferences`, {
		data: { pinnedApps: ['Nextcloud', 'Jellyfin', 'Home Assistant'].map((name) => clientIds[name]) }
	});

	const {
		credentials: [credential]
	} = await cdp.send('WebAuthn.getCredentials', { authenticatorId });
	const session = await ctx.storageState();
	await ctx.close();
	return { session, credential };
}

// A morning on the instance after Jason's own sign-ins, so these entries top the audit log
// Nothing it changes shows in another capture: Jellyfin's notes, Sam in Media and Alex's passkey
async function fillAuditLog(browser, { userIds, groupIds, clientIds }, { session }) {
	const jason = await context(browser, 'light', session);
	async function asJason(method, route, data) {
		const res = await jason.request.fetch(`${base}${route}`, { method, data });
		if (!res.ok()) throw new Error(`${method} ${route}: ${res.status()} ${await res.text()}`);
		return res.status() === 204 ? undefined : res.json();
	}

	// Jason changes Jellyfin with an API key of his own, which he revokes again because API keys stay off in the other captures
	await enableFeatures('apiKeys');
	const { apiKey, token: key } = await asJason('POST', '/api/api-keys', {
		name: 'Ansible',
		expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
		scopes: ['oidc-clients:write']
	});
	await api(
		'PATCH',
		`/api/admin/oidc/clients/${clientIds.Jellyfin}`,
		{ notes: 'Managed by Ansible' },
		{ 'X-API-Key': key }
	);
	await asJason('DELETE', `/api/api-keys/${apiKey.id}`);
	await enableFeatures();

	// Sam joins Media, a group no capture counts the members of
	await asJason('PUT', `/api/admin/users/${userIds.sam}/user-groups`, {
		userGroupIds: [groupIds.developers, groupIds.media]
	});

	// Alex signs in on his phone with a login code from Jason and adds a passkey there
	const { token } = await asJason(
		'POST',
		`/api/admin/users/${userIds.alex}/one-time-access-token`,
		{
			ttl: '15m'
		}
	);
	await jason.close();
	const phone = await browser.newContext({ userAgent: devices.iphone['User-Agent'] });
	const phonePage = await phone.newPage();
	const { cdp, authenticatorId } = await authenticator(phonePage);
	await phonePage.goto(`${base}/lc/${token}`);
	await phonePage.getByRole('button', { name: 'Sign in', exact: true }).click();
	await phonePage.getByRole('button', { name: 'Stay signed in', exact: true }).click();
	await phonePage.getByRole('button', { name: 'Add passkey', exact: true }).click();
	await phonePage.waitForURL(/\/settings\//);
	const {
		credentials: [credential]
	} = await cdp.send('WebAuthn.getCredentials', { authenticatorId });
	await phone.close();

	// The synced passkey then signs him in on a Mac for the first time, and he opens Immich there
	const mac = await context(browser, 'light');
	const page = await mac.newPage();
	await authenticator(page, credential);
	await page.goto(`${base}/login`);
	await page.getByRole('button', { name: 'Sign in with passkey' }).click();
	await page.getByRole('button', { name: 'Stay signed in', exact: true }).click();
	await page.waitForURL(/\/settings\//);
	await page.goto(authorizeUrl(clientIds.Immich, 'Immich'));
	await page.getByRole('button', { name: 'Continue to Immich' }).click();
	await page.getByRole('heading', { name: 'Signed in' }).waitFor();
	await mac.close();
}

function authorizeUrl(clientId, name) {
	const client = clients.find((c) => c.name === name);
	const params = new URLSearchParams({
		client_id: clientId,
		redirect_uri: `https://${client.host}.example.com${client.callback}`,
		response_type: 'code',
		scope: 'openid profile email groups',
		state: 'docs-screenshots'
	});
	return `${base}/authorize?${params}`;
}

// The captures ----------------------------------------------------------------

// Pages settle once the network is idle and fonts are in, and a short pause lets late layout shifts end
async function settle(page) {
	await page.waitForLoadState('networkidle');
	await page.evaluate(() => document.fonts.ready);
	await page.waitForTimeout(400);
}

// Saves through the unsaved-changes bar and waits until its confirmation is gone again
async function saveChanges(page) {
	const bar = page.getByRole('region', { name: 'Unsaved changes' });
	await bar.getByRole('button', { name: 'Save' }).click();
	const saved = bar.getByText('Changes saved');
	await saved.waitFor();
	await saved.waitFor({ state: 'hidden' });
}

// A sheet scrolls what doesn't fit, so the window grows until nothing in it is scrolled away
async function fitSheet(page, sheet) {
	await settle(page);
	const hidden = await sheet.evaluate((el) =>
		Math.max(
			0,
			...[el, ...el.querySelectorAll('*')]
				.filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowY))
				.map((e) => e.scrollHeight - e.clientHeight)
		)
	);
	await page.setViewportSize({ ...viewport, height: viewport.height + hidden });
}

// The captures show the instance at the example domain the docs use, and toasts from earlier steps stay out of the picture
async function tidy(page) {
	await page.evaluate((from) => {
		// Some pages show the address without its scheme, like the one to open for signing in with another device
		const host = new URL(from).host;
		const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
		for (let node = walker.nextNode(); node; node = walker.nextNode()) {
			if (node.nodeValue?.includes(host))
				node.nodeValue = node.nodeValue
					.replaceAll(from, 'https://id.example.com')
					.replaceAll(host, 'id.example.com');
			// The version in the sidebar would date every capture, and an image built from an untagged checkout shows the last release
			if (/^Pocket ID \d/.test(node.nodeValue.trim()))
				node.parentElement.style.setProperty('visibility', 'hidden');
		}
		for (const input of document.querySelectorAll('input')) {
			if (input.value.includes(from))
				input.value = input.value.replaceAll(from, 'https://id.example.com');
		}
		if (!document.getElementById('docs-capture')) {
			const style = document.createElement('style');
			style.id = 'docs-capture';
			// Dialogs sit on the plain page color instead of the dimmed page, so a dialog capture shows nothing half-hidden around it
			style.textContent = [
				'[data-sonner-toaster], [data-slot="tooltip-content"]:not([data-docs-hover]) { display: none !important; }',
				'* { scrollbar-width: none !important; }',
				'[data-slot$="dialog-overlay"] { background: var(--shell-bg, var(--canvas)) !important; backdrop-filter: none !important; }'
			].join('\n');
			document.head.append(style);
		}
		document.activeElement?.blur?.();
	}, base);
	await page.mouse.move(0, 0);
}

// Full pages carry the background photo and are saved as JPEG to stay small, while element captures are mostly text and stay PNG
async function shoot(page, name, theme, target, { until, through, also, hover } = {}) {
	await settle(page);
	await tidy(page);
	// `hover` opens an element's tooltip, after tidying has closed every other one
	if (hover) {
		await hover.hover();
		const tooltip = page.locator('[data-slot="tooltip-content"]');
		await tooltip.waitFor({ state: 'attached' });
		await tooltip.evaluate((el) => el.setAttribute('data-docs-hover', ''));
		await page.waitForTimeout(400);
	}
	if (!target) {
		const file = path.join(outDir, `${name}-${theme}.jpg`);
		await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
		console.log(`screenshots: ${path.relative(docs, file)}`);
		return;
	}
	// Element captures keep a margin of the page around the element, so its edge doesn't touch the frame
	const file = path.join(outDir, `${name}-${theme}.png`);
	// `until` cuts a long element off above another element inside it, `through` right below one, and `also` widens the clip to take in another element
	// Bounding boxes are relative to the viewport, while a full-page clip is relative to the page, so everything moves by the scroll offset first
	const scroll = await page.evaluate(() => ({ x: window.scrollX, y: window.scrollY }));
	let box = await target.boundingBox();
	if (also) {
		const other = await also.boundingBox();
		const x = Math.min(box.x, other.x);
		const y = Math.min(box.y, other.y);
		box = {
			x,
			y,
			width: Math.max(box.x + box.width, other.x + other.width) - x,
			height: Math.max(box.y + box.height, other.y + other.height) - y
		};
	}
	const pad = 20;
	const left = Math.max(box.x + scroll.x - pad, 0);
	const top = Math.max(box.y + scroll.y - pad, 0);
	let bottom = box.y + scroll.y + box.height + pad;
	if (until) bottom = (await until.boundingBox()).y + scroll.y - 8;
	if (through) {
		const end = await through.boundingBox();
		bottom = end.y + scroll.y + end.height;
	}
	// A sheet or dialog floats over the page, so the clip stays inside the window instead of showing the page below the fold
	const floating = await target.evaluate(
		(el) => !!el.closest('[role="dialog"], [role="alertdialog"]')
	);
	if (floating) bottom = Math.min(bottom, scroll.y + page.viewportSize().height);
	const clip = { x: left, y: top, width: box.width + pad * 2, height: bottom - top };
	await page.screenshot({ path: file, clip, fullPage: true });
	console.log(`screenshots: ${path.relative(docs, file)}`);
}

// Each step runs once per theme on a new page, which is signed out for `guest`, signed in as Jason for `admin`, and runs before the demo data exists for `fresh`
// `shoot(name, target, options)` saves `<name>-<theme>`, and `data` holds the IDs the seed created
const steps = [
	{
		name: 'setup',
		as: 'fresh',
		async run({ page, shoot }) {
			await page.goto(`${base}/signup/setup`);
			await page.getByRole('heading', { name: 'Set up Pocket ID' }).waitFor();
			await shoot('setup');
		}
	},
	{
		name: 'sign-in',
		as: 'guest',
		async run({ page, shoot }) {
			await page.goto(`${base}/login`);
			await page.getByRole('button', { name: 'Sign in with passkey' }).waitFor();
			await shoot('sign-in');
		}
	},
	{
		// The Card sign-in layout, which the docs show next to the default Panel one above
		name: 'sign-in-card',
		as: 'guest',
		async run({ page, shoot }) {
			await api('PATCH', '/api/admin/application-configuration', {
				appearance: JSON.stringify({ signInLayout: 'card' })
			});
			await page.goto(`${base}/login`);
			await page.getByRole('button', { name: 'Sign in with passkey' }).waitFor();
			await shoot('sign-in-card');
			await api('PATCH', '/api/admin/application-configuration', { appearance: '{}' });
		}
	},
	{
		name: 'sign-in-alternatives',
		as: 'guest',
		async run({ page, shoot }) {
			await page.goto(`${base}/login/alternative`);
			await page.getByRole('heading', { name: 'Other options' }).waitFor();
			await shoot('sign-in-alternatives');
		}
	},
	{
		// The day fillAuditLog left behind, captured before later steps add entries of their own
		name: 'audit-log',
		as: 'admin',
		async run({ page, shoot }) {
			await page.goto(`${base}/settings/audit-log/global`);
			// The window grows until the oldest of those entries is in the picture, with the next one peeking in below
			const oldest = page.getByRole('button', { name: /^Client updated/ });
			await settle(page);
			const box = await oldest.boundingBox();
			await page.setViewportSize({ ...viewport, height: Math.ceil(box.y + box.height + 40) });
			await shoot('audit-log');
		}
	},
	{
		// The create sheet filled in for Immich like the walkthrough on the connect an app page, and the connection details the new client shows once
		// That makes a second client named Immich next to the seeded one, which nobody signs in to
		name: 'oidc-client-create',
		as: 'admin',
		async run({ page, shoot }) {
			await page.goto(`${base}/settings/admin/oidc-clients?new`);
			const sheet = page.getByRole('dialog');
			await sheet.getByLabel('Name', { exact: true }).fill('Immich');
			await sheet.getByLabel('Callback URL').fill('https://photos.example.com/auth/login');
			await shoot('oidc-client-create', sheet);
			await sheet.getByRole('button', { name: 'Create client' }).click();
			await page.waitForURL(/oidc-clients\/[^/?]+$/);

			await page.getByRole('button', { name: 'Show all endpoints' }).click();
			const general = page.getByRole('tabpanel', { name: 'General' });
			await shoot('oidc-client-details', general, {
				until: general.getByRole('region', { name: 'Application' })
			});

			// The client only exists for these captures, so later steps don't list it
			const id = new URL(page.url()).pathname.split('/').pop();
			await page.request.delete(`${base}/api/admin/oidc/clients/${id}`);
		}
	},
	{
		name: 'oidc-client-allowed-groups',
		as: 'admin',
		async run({ page, shoot, data }) {
			await page.goto(`${base}/settings/admin/oidc-clients/${data.clientIds.Nextcloud}#access`);
			await shoot(
				'oidc-client-allowed-groups',
				page.getByRole('region', { name: 'Who can sign in' })
			);
		}
	},
	{
		// The consent screen people see the first time they sign in to an app
		name: 'consent',
		as: 'admin',
		async run({ page, shoot, data }) {
			await page.goto(authorizeUrl(data.clientIds.Immich, 'Immich'));
			await page.getByRole('heading', { name: 'Allow access' }).waitFor();
			await shoot('consent');
		}
	},
	{
		// The login code dialog an admin opens from a user's menu
		name: 'login-code',
		as: 'admin',
		async run({ page, shoot }) {
			await page.goto(`${base}/settings/admin/users`);
			await page.getByRole('button', { name: 'Actions for Alex Rivera' }).click();
			await page.getByRole('menuitem', { name: 'Login code' }).click();
			const dialog = page.getByRole('dialog');
			await dialog.getByRole('button', { name: 'Create code' }).click();
			await dialog.getByRole('button', { name: 'Copy link' }).waitFor();
			await shoot('login-code', dialog);
		}
	},
	{
		name: 'my-apps',
		as: 'admin',
		async run({ page, shoot }) {
			await page.goto(`${base}/settings/apps`);
			await shoot('my-apps');
		}
	},
	{
		name: 'api-permissions',
		as: 'admin',
		async run({ page, shoot, data }) {
			await page.goto(`${base}/settings/admin/apis/${data.ordersApiId}`);
			await page.getByRole('tab', { name: 'Permissions' }).click();
			await shoot('api-permissions');
		}
	},
	{
		name: 'ldap',
		as: 'admin',
		async run({ page, shoot }) {
			// The status and the connection settings, cut off above the search filters
			await page.goto(`${base}/settings/admin/application-configuration/ldap`);
			const tab = page.getByRole('tabpanel', { name: 'LDAP' });
			await shoot('ldap', tab, { until: tab.getByRole('region', { name: 'Search' }) });
		}
	},
	{
		// The four layouts and the preview, cut off above the colors
		name: 'appearance-layout',
		as: 'admin',
		async run({ page, shoot }) {
			await page.goto(`${base}/settings/admin/application-configuration/appearance`);
			// The page header and the tab row share a column with the tab, which the clip starts from
			const content = page
				.getByRole('heading', { name: 'Configuration' })
				.locator('xpath=ancestor::div[.//*[@role="tablist"]][1]');
			await shoot('appearance-layout', content, {
				until: page.getByRole('region', { name: 'Colors' })
			});
		}
	},
	{
		// LDAP is on but not syncing, while the Orders API keeps APIs on
		name: 'config-features',
		as: 'admin',
		async run({ page, shoot }) {
			await page.goto(`${base}/settings/admin/application-configuration/features`);
			await page.getByText('Stays on while any API exists.').waitFor();
			await settle(page);
			const height = await page.evaluate(() => document.documentElement.scrollHeight);
			await page.setViewportSize({ ...viewport, height });
			await shoot('config-features');
		}
	},
	{
		// Left unsaved, because the virtual passkey sends no attestation and couldn't confirm changes once verification is on
		name: 'authenticator-verification',
		as: 'admin',
		async run({ page, shoot }) {
			await page.goto(`${base}/settings/admin/application-configuration/signin`);
			const card = page.getByRole('region', { name: 'Passkeys' });
			await card.getByRole('combobox', { name: 'Authenticator verification' }).click();
			await page.getByRole('option', { name: /^Verified authenticators/ }).click();
			await card.getByText('Not available while authenticator verification is on.').waitFor();
			await shoot('authenticator-verification', card);
		}
	},
	{
		// APP_NAME on the container locks the app name and nothing else
		name: 'config-env-lock',
		as: 'admin',
		async run({ page, shoot }) {
			await page.goto(`${base}/settings/admin/application-configuration/general`);
			const card = page.getByRole('region', { name: 'Application' });
			await shoot('config-env-lock', card, {
				hover: card.getByRole('img', { name: 'Set by an environment variable' })
			});
		}
	},
	{
		// The first-run feature step, with the pointer resting on a tile so its description is open
		name: 'setup-features',
		as: 'admin',
		async run({ page, shoot }) {
			await page.goto(`${base}/signup/welcome`);
			await page.getByRole('heading', { name: 'Which features do you want to enable?' }).waitFor();
			await page.getByRole('checkbox', { name: 'APIs' }).hover();
			await page.waitForTimeout(500);
			await shoot('setup-features');
		}
	},
	{
		name: 'setup-passkey',
		as: 'admin',
		async run({ page, shoot }) {
			await page.goto(`${base}/signup/add-passkey`);
			await page.getByRole('heading', { name: 'Add a passkey' }).waitFor();
			await shoot('setup-passkey');
		}
	},
	{
		// Riley is disabled only for this capture, so the list shows the Disabled badge
		name: 'users',
		as: 'admin',
		async run({ page, shoot, data }) {
			await api('PATCH', `/api/admin/users/${data.userIds.riley}`, { disabled: true });
			await page.goto(`${base}/settings/admin/users`);
			await page.getByRole('link', { name: 'Riley Chen' }).waitFor();
			await shoot('users');
			await api('PATCH', `/api/admin/users/${data.userIds.riley}`, { disabled: false });
		}
	},
	{
		// Emails are on only for this capture, because the Email field of a signup token needs them
		name: 'signup-token-create',
		as: 'admin',
		async run({ page, shoot }) {
			await api('PATCH', '/api/admin/application-configuration', { smtpEnabled: 'true' });
			await page.goto(`${base}/settings/admin/users`);
			await page.getByRole('button', { name: 'Signup tokens' }).click();
			const sheet = page.getByRole('dialog');
			await sheet.getByRole('button', { name: 'Create signup token' }).click();
			await sheet.getByLabel('Email').fill('morgan@example.com');
			await sheet.getByLabel('Expires after').click();
			await page.getByRole('option', { name: '1 week' }).click();
			await sheet.getByRole('combobox', { name: 'Groups' }).click();
			await page.getByRole('option', { name: 'Family' }).click();
			await sheet.getByRole('combobox', { name: 'Groups' }).click();
			await sheet.getByRole('button', { name: 'Send signup link' }).waitFor();
			await shoot('signup-token-create', sheet);
			await api('PATCH', '/api/admin/application-configuration', { smtpEnabled: 'false' });
		}
	},
	{
		// The clock runs ahead to 4:10 left, so the countdown ring is partly drained like on a page that has waited a while
		name: 'device-login',
		as: 'guest',
		async run({ page, shoot }) {
			await page.clock.install();
			await page.goto(`${base}/login/alternative/device`);
			await page.getByRole('img', { name: 'Device login QR code' }).waitFor();
			const [, minutes, seconds] = (await page.getByText(/^Expires in/).textContent()).match(
				/(\d+):(\d+)/
			);
			// The clock stops there, because waiting for the page to settle takes long enough to move the countdown on
			const now = await page.evaluate(() => Date.now());
			await page.clock.pauseAt(now + (Number(minutes) * 60 + Number(seconds) - 250) * 1000);
			await shoot('device-login');
		}
	},
	{
		name: 'signed-in-devices',
		as: 'admin',
		async run({ page, shoot }) {
			await page.goto(`${base}/settings/audit-log`);
			await shoot('signed-in-devices', page.getByRole('region', { name: 'Signed-in devices' }));
		}
	},
	{
		// The mail server is filled in by the seed but emails stay off, which is where a new setup starts
		name: 'email-configuration',
		as: 'admin',
		async run({ page, shoot }) {
			// The window grows to the end of the Mail server card, so all three cards are in the picture
			await page.goto(`${base}/settings/admin/application-configuration/email`);
			const mailServer = page.getByRole('region', { name: 'Mail server' });
			await settle(page);
			const box = await mailServer.boundingBox();
			await page.setViewportSize({ ...viewport, height: Math.ceil(box.y + box.height) });
			const height = await page.evaluate(() => document.documentElement.scrollHeight);
			await page.setViewportSize({ ...viewport, height });
			await shoot('email-configuration');
		}
	},
	{
		name: 'oidc-client-redirects',
		as: 'admin',
		async run({ page, shoot, data }) {
			await page.goto(`${base}/settings/admin/oidc-clients/${data.clientIds.Immich}#general`);
			await shoot('oidc-client-redirects', page.getByRole('region', { name: 'Redirects' }));
		}
	},
	{
		// Signing in to Nextcloud with Immich's callback URL fails for real with the error people look up
		name: 'callback-url-error',
		as: 'admin',
		async run({ page, shoot, data }) {
			const params = new URLSearchParams({
				client_id: data.clientIds.Nextcloud,
				redirect_uri: 'https://photos.example.com/auth/login',
				response_type: 'code',
				scope: 'openid'
			});
			await page.goto(`${base}/authorize?${params}`);
			await page.getByRole('heading', { name: 'Sign-in failed' }).waitFor();
			await shoot('callback-url-error');
		}
	},
	{
		name: 'oidc-client-secrets',
		as: 'admin',
		async run({ page, shoot, data }) {
			await page.goto(`${base}/settings/admin/oidc-clients/${data.clientIds.Immich}#credentials`);
			await shoot('oidc-client-secrets', page.getByRole('region', { name: 'Client secrets' }));
		}
	},
	{
		// The logo picker searching the icon library for the app's name, below the button that opens it
		name: 'oidc-client-logo-picker',
		as: 'admin',
		async run({ page, shoot, data }) {
			// The window is tall enough for the whole popover, so the page doesn't scroll under it
			// The popover lets the page shine through, which would blur into the icons without the reduced transparency setting
			await page.setViewportSize({ ...viewport, height: 1100 });
			// Emulated media features replace each other, so the theme and reduced motion are set again alongside
			const dark = await page.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches);
			const cdp = await page.context().newCDPSession(page);
			await cdp.send('Emulation.setEmulatedMedia', {
				features: [
					{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' },
					{ name: 'prefers-reduced-motion', value: 'reduce' },
					{ name: 'prefers-reduced-transparency', value: 'reduce' }
				]
			});
			await page.goto(`${base}/settings/admin/oidc-clients/${data.clientIds.Immich}#general`);
			const button = page.getByRole('button', { name: 'Choose logo' });
			await button.click();
			const search = page.getByPlaceholder('Search icons or paste an image URL');
			const results = page.waitForResponse(
				(res) => res.url().includes('/logo-presets') && res.url().includes('search=immich')
			);
			await search.fill('immich');
			await results;
			const picker = page.locator('[data-slot="popover-content"]').filter({ has: search });
			await picker.getByText('Icons by selfh.st').waitFor();
			// The rest of the page hides, so the form under and around the popover doesn't peek in at the edges
			await button.evaluate((el) => el.setAttribute('data-docs-keep', ''));
			await page.addStyleTag({
				content:
					'main * { visibility: hidden; } main [data-docs-keep], main [data-docs-keep] * { visibility: visible; }'
			});
			await shoot('oidc-client-logo-picker', picker, { also: button });
		}
	},
	{
		// What Immich receives about Jason when it also asks for his groups, cut off below the groups claim
		name: 'oidc-client-data-preview',
		as: 'admin',
		async run({ page, shoot, data }) {
			await page.goto(`${base}/settings/admin/oidc-clients/${data.clientIds.Immich}`);
			await page.getByRole('button', { name: 'Data preview' }).click();
			const sheet = page.getByRole('dialog', { name: 'Data preview' });
			await sheet.getByRole('combobox', { name: 'Person' }).click();
			await page.getByRole('option', { name: 'Jason Duval' }).click();
			const scopes = sheet.getByRole('combobox').filter({ hasText: 'openid' });
			await scopes.click();
			await page.getByRole('option', { name: 'groups' }).click();
			await scopes.click();
			const claims = sheet.getByTestId('preview-claims');
			await claims.getByText('groups', { exact: true }).waitFor();
			await fitSheet(page, sheet);
			await shoot('oidc-client-data-preview', sheet, {
				through: claims.locator('div').filter({ has: page.getByText('groups', { exact: true }) })
			});
		}
	},
	{
		// A policy that sends the email address as the username, built like the worked example on the claim mappings page
		name: 'claim-mapping-policy',
		as: 'admin',
		async run({ page, shoot }) {
			// The preview only sits next to the table on wide windows
			await page.setViewportSize({ ...viewport, width: 1440 });
			await enableFeatures('claimMappings');
			await page.goto(`${base}/settings/admin/claim-mappings`);
			await page.getByRole('button', { name: 'Add policy' }).click();
			const create = page.getByRole('dialog', { name: 'Add policy' });
			await create.getByLabel('Name', { exact: true }).fill('Email as username');
			await create.getByRole('button', { name: 'Add policy' }).click();
			await page.waitForURL(/claim-mappings\/[^/?#]+/);

			// Send the email address as preferred_username, in the access token too
			await page.getByRole('button', { name: 'Edit preferred_username' }).click();
			const claim = page.getByRole('dialog', { name: 'Edit claim' });
			await claim.getByRole('tab', { name: 'User field' }).click();
			await claim.getByRole('combobox', { name: 'User field' }).click();
			await page.getByRole('option', { name: 'Email', exact: true }).click();
			await claim.getByRole('checkbox', { name: 'Access token' }).check();
			await claim.getByRole('button', { name: 'Done' }).click();
			await saveChanges(page);

			// The preview shows the access token Jason would get
			const preview = page.getByRole('complementary', { name: 'Preview' });
			await preview.getByRole('combobox', { name: 'Person' }).click();
			await page.getByRole('option', { name: 'Jason Duval' }).click();
			await preview.getByRole('tab', { name: 'Access token' }).click();
			await preview.getByText('"jason@example.com"').first().waitFor();
			await page.evaluate(() => window.scrollTo(0, 0));
			await shoot('claim-mapping-policy');

			// The policy only exists for this capture, and while it exists the feature can't be turned off
			const id = new URL(page.url()).pathname.split('/').pop();
			await api('DELETE', `/api/admin/oidc/claim-mapping-policies/${id}`);
			await enableFeatures();
		}
	},
	{
		// Orders App provisioned to the demo apps' SCIM endpoint, reloaded after a sync so the token shows as saved
		name: 'scim',
		as: 'admin',
		async run({ page, shoot, data }) {
			await enableFeatures('scim');
			await page.goto(`${base}/settings/admin/oidc-clients/${data.ordersAppId}#scim`);
			const card = page.getByRole('region', { name: 'SCIM provisioning' });
			await card.getByLabel('SCIM endpoint').fill('https://orders.example.com/scim/v2');
			await card.getByLabel('SCIM token').fill('docs-screenshots-scim-token');
			await card.getByRole('button', { name: 'Enable provisioning' }).click();
			await card.getByRole('button', { name: 'Sync now' }).click();
			await card.getByText(/^Synced /).waitFor();
			await page.reload();
			await card.getByText(/^Synced /).waitFor();
			await shoot('scim', card);

			// Provisioning only runs for this capture, and while it runs the feature can't be turned off
			const { id } = await api(
				'GET',
				`/api/admin/oidc/clients/${data.ordersAppId}/scim-service-provider`
			);
			await api('DELETE', `/api/admin/scim/service-provider/${id}`);
			await enableFeatures();
		}
	},
	{
		// Orders App trusting tokens from GitHub Actions, the example on the client authentication page
		name: 'federated-credential',
		as: 'admin',
		async run({ page, shoot, data }) {
			await enableFeatures('federatedCredentials');
			await page.goto(`${base}/settings/admin/oidc-clients/${data.ordersAppId}#credentials`);
			await page.getByRole('button', { name: /Federated credentials from another issuer/ }).click();
			const card = page.getByRole('region', { name: 'Federated client credentials' });
			await card.getByRole('button', { name: 'Add credential' }).click();
			await card.getByLabel('Issuer').fill('https://token.actions.githubusercontent.com');
			await card.getByLabel('Subject').fill('repo:jason/orders:ref:refs/heads/main');
			await card
				.getByRole('textbox', { name: 'JWKS URL' })
				.fill('https://token.actions.githubusercontent.com/.well-known/jwks');
			await saveChanges(page);
			await shoot('federated-credential', card);

			// The credential only exists for this capture, and while it exists the feature can't be turned off
			await api('PATCH', `/api/admin/oidc/clients/${data.ordersAppId}`, {
				credentials: { federatedIdentities: [] }
			});
			await enableFeatures();
		}
	},
	{
		// An app that registered itself with the metadata document the demo apps serve on app.example.com
		name: 'consent-metadata-document',
		as: 'admin',
		async run({ page, shoot }) {
			const clientId = 'https://app.example.com/oauth/client.json';
			await enableFeatures('cimd');
			await api('PATCH', '/api/admin/application-configuration', {
				cimdUrlAllowlist: JSON.stringify([clientId])
			});
			const params = new URLSearchParams({
				client_id: clientId,
				response_type: 'code',
				scope: 'openid profile email',
				redirect_uri: 'https://app.example.com/callback',
				code_challenge: createHash('sha256').update('docs-screenshots').digest('base64url'),
				code_challenge_method: 'S256',
				state: 'docs-screenshots'
			});
			await page.goto(`${base}/authorize?${params}`);
			await page.getByRole('heading', { name: 'Allow access' }).waitFor();
			await shoot('consent-metadata-document');

			// The client Pocket ID made from the document and the allowed URL would otherwise keep the feature on
			// A client ID with slashes goes into the path as ~ and its base64url form
			await api(
				'DELETE',
				`/api/admin/oidc/clients/~${Buffer.from(clientId).toString('base64url')}`
			);
			await api('PATCH', '/api/admin/application-configuration', { cimdUrlAllowlist: '[]' });
			await enableFeatures();
		}
	},
	{
		// Orders App may also call the API as itself, with fewer permissions than on behalf of people
		name: 'api-client-access',
		as: 'admin',
		async run({ page, shoot, data }) {
			await page.goto(`${base}/settings/admin/apis/${data.ordersApiId}`);
			await page.getByRole('tab', { name: 'Clients' }).click();
			await page.getByRole('button', { name: 'Actions for Orders App' }).click();
			await page.getByRole('menuitem', { name: 'Edit access…' }).click();
			const sheet = page.getByRole('dialog', { name: 'Access for Orders App' });
			await sheet.getByRole('switch', { name: 'As itself' }).click();
			await sheet.getByRole('checkbox', { name: 'As itself: Read orders' }).click();
			await shoot('api-client-access', sheet);
		}
	},
	{
		// Orders App has never been approved, so Jason is asked about the Orders API's permissions
		name: 'consent-api',
		as: 'admin',
		async run({ page, shoot, data }) {
			const params = new URLSearchParams({
				client_id: data.ordersAppId,
				response_type: 'code',
				redirect_uri: 'https://orders.example.com/callback',
				scope: 'openid read:orders write:orders',
				resource: 'https://api.orders.example.com',
				state: 'docs-screenshots'
			});
			await page.goto(`${base}/authorize?${params}`);
			await page.getByRole('heading', { name: 'Allow access' }).waitFor();
			await shoot('consent-api');
		}
	},
	{
		// A key for Terraform that may change users and read groups and nothing else, cut off below the Users row
		name: 'api-key-create',
		as: 'admin',
		async run({ page, shoot }) {
			await enableFeatures('apiKeys');
			await page.goto(`${base}/settings/account/api-keys`);
			await page.getByRole('button', { name: 'Create API key' }).click();
			const sheet = page.getByRole('dialog', { name: 'Create API key' });
			await sheet.getByLabel('Name', { exact: true }).fill('Terraform');
			await sheet.getByLabel('Description').fill('Provisions users and groups');
			await sheet.getByRole('tab', { name: 'Custom' }).click();
			await sheet
				.getByRole('radiogroup', { name: 'Users', exact: true })
				.getByRole('radio', { name: 'Write' })
				.click();
			await sheet
				.getByRole('radiogroup', { name: 'Groups', exact: true })
				.getByRole('radio', { name: 'Read' })
				.click();
			await fitSheet(page, sheet);
			await shoot('api-key-create', sheet, {
				through: sheet
					.getByRole('listitem')
					.filter({ has: page.getByRole('radiogroup', { name: 'Users', exact: true }) })
			});
			await enableFeatures();
		}
	},
	{
		name: 'mcp-server',
		as: 'admin',
		async run({ page, shoot }) {
			await page.goto(`${base}/settings/account`);
			await page.getByRole('button', { name: 'Jason Duval' }).click();
			await page.getByRole('menuitem', { name: 'MCP server' }).click();
			await shoot('mcp-server', page.getByRole('dialog', { name: 'MCP server' }));
		}
	}
];

async function main() {
	// Named steps run alone and keep the other images, while a full run starts from an empty folder so removed captures don't linger
	const only = process.argv.slice(2);
	const unknown = only.filter((name) => !steps.some((s) => s.name === name));
	if (unknown.length) throw new Error(`Unknown steps: ${unknown.join(', ')}`);
	const selected = only.length ? steps.filter((s) => only.includes(s.name)) : steps;
	fs.mkdirSync(outDir, { recursive: true });
	if (!only.length) for (const file of fs.readdirSync(outDir)) fs.rmSync(path.join(outDir, file));

	await start();
	const browser = await chromium.launch();

	// Each step gets its own page per theme, and a signed-in one holds Jason's passkey for when Pocket ID asks to confirm a change
	let data, signedIn;
	let signCount = 0;
	async function run(step) {
		for (const theme of themes) {
			const admin = step.as === 'admin';
			const ctx = await context(browser, theme, admin ? signedIn.session : undefined);
			const page = await ctx.newPage();
			if (admin) {
				// Passkeys count up with every use, so each copy starts above the last one
				signCount += 100;
				await authenticator(page, {
					...signedIn.credential,
					signCount: signedIn.credential.signCount + signCount
				});
				await page.addLocatorHandler(
					page.getByRole('alertdialog').filter({ hasText: 'Confirm it’s you' }),
					(dialog) => dialog.getByRole('button', { name: 'Continue with passkey' }).click()
				);
			}
			await step.run({
				page,
				data,
				shoot: (name, target, options) => shoot(page, name, theme, target, options)
			});
			await ctx.close();
		}
	}

	try {
		// The setup page only exists until the first user is created, so it's captured before the demo data arrives
		for (const step of selected.filter((s) => s.as === 'fresh')) await run(step);

		data = await seed();
		if (selected.some((s) => s.as === 'admin')) {
			signedIn = await signIn(browser, data);
			await fillAuditLog(browser, data, signedIn);
		}
		for (const step of selected.filter((s) => s.as !== 'fresh')) await run(step);
	} finally {
		await browser.close();
		// KEEP=1 leaves the seeded instance running, to look around when a capture fails
		if (!process.env.KEEP) stop();
	}
}

await main();

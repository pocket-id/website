---
title: Documentation
description: Fix a page, add a guide for an app or retake the screenshots of these docs.
seoTitle: Contribute to the Pocket ID documentation
---

The docs have their own repository, [pocket-id/website](https://github.com/pocket-id/website).
It's an Astro site built with Starlight, and with Node 24 it runs on your machine in two commands.

```bash
pnpm install
pnpm dev
```

The site runs at `http://localhost:4321` and reloads when you save a file.
Run `pnpm check` before you open a pull request, which type checks, lints and checks the formatting.
Every pull request gets a preview deployment, and Vercel links it in a comment.
The rules for pull requests are on [Contributing](/docs/helping-out/contributing).

## Where things live

| Path | What's there |
| --- | --- |
| `src/content/docs/docs/` | The pages, where the path is the address: `setup/installation.mdx` is `/docs/setup/installation` |
| `src/content/docs/docs/client-examples/` | One guide per app |
| `src/assets/screens/` | The screenshots, a `-light` and a `-dark` file each |
| `src/components/` | Screenshot, the diagrams and the other components |
| `src/sidebar.ts` | The sidebar |
| `astro.config.mjs` | The redirects |

A new page needs an entry in `src/sidebar.ts`, and a page that moves needs one in `redirects` in `astro.config.mjs`.
Client examples don't, since the [overview](/docs/client-examples) lists their folder by itself.
Two pages are never edited by hand: the [changelog](/changelog), which a workflow writes from each release, and the [endpoint reference](/docs/api/endpoints), which comes from `src/generated/openapi.json`.

## How to write

- One sentence per line in the source, never wrapped and never two on a line.
- UI labels are bold and copied exactly from `frontend/messages/en.json` in the Pocket ID repository: **Add client**, not "Add OIDC Client".
  Menu paths use →, like **Administration → Clients**.
- Write it the way you'd explain it to a friend who sets up Pocket ID tonight: short sentences, plain words, contractions, and "you" for the reader.
- The frontmatter `description` is shown under the title, so the page doesn't repeat it.
- Examples use `https://id.example.com` for Pocket ID, Immich as the app and Jason Duval (`jason`) as the person.
- Links between pages are absolute and have no trailing slash: `/docs/setup/installation#docker`.

## Add a client example

Each app guide is one Markdown file in `src/content/docs/docs/client-examples/`.
Name it after the app's icon in the [selfh.st icon collection](https://github.com/selfhst/icons), like `immich.md`, so the overview and the page header find the logo.

You don't write the Pocket ID steps yourself.
Describe the client in the frontmatter, put a `::create-client` line in the body, and the build turns it into a section called "Create the client in Pocket ID" with the current labels.

```md title="src/content/docs/docs/client-examples/immich.md"
---
title: Immich
description: Sign in to Immich with a passkey through Pocket ID.
client:
  callbackUrls:
    - https://photos.example.com/auth/login
  launchUrl: https://photos.example.com
---

::create-client

## Set up Immich

Where the app's OIDC settings are, and what goes in each field.
```

| Field | What it does |
| --- | --- |
| `callbackUrls` | The callback URLs, at least one (required) |
| `logoutCallbackUrls` | The logout callback URLs |
| `public` | `true` for a public client, for apps that can't keep a secret |
| `pkce` | `true` turns on PKCE for a confidential client |
| `customClientId` | A client ID the app insists on |
| `launchUrl` | The **Launch URL** that My apps opens |
| `allowedGroups` | Groups the guide created for the app, otherwise the reader picks |
| `values` | What the reader copies: `clientId`, `clientSecret`, `discoveryUrl`, `issuerUrl`, `authorizationUrl`, `tokenUrl`, `userinfoUrl`, `logoutUrl`, `certificateUrl` or `userId` (by default the client ID, secret and discovery URL) |

A missing or broken `client` fails the build and says what's wrong.
When a label changes in Pocket ID, fix it once in `src/lib/client-example.ts` and every guide follows.

## What a page can use

A page that uses a component is `.mdx`, everything else stays plain `.md`.
Starlight's components come from `@astrojs/starlight/components`, and the others are imported relatively: from a page in `docs/setup/`, that's `../../../../components/Screenshot.astro`.

| Component | Use it for |
| --- | --- |
| `Steps` | A procedure, one action per step |
| `Tabs` and `TabItem` | Alternatives like Docker Compose, binary and Kubernetes, with a shared `syncKey` (`install`, `proxy`, `db` or `run`) so the reader's pick follows them |
| `:::caution`, `:::danger`, `:::tip`, `:::note` | One real risk, never two asides in a row |
| `CardGrid` and `LinkCard` | Two to four links to the next pages at the end of a page |
| `Screenshot` | A capture from `src/assets/screens`, with `narrow` for a dialog or a single card |
| `Options` and `Option` | A choice with trade-offs, one card per option that says when to pick it |
| `Sequence` | Who talks to whom, in order |
| `Flow` | A path from left to right, like browser to reverse proxy to Pocket ID |
| `Clip` | A short looping recording, of which only `sign-in` exists |

`src/components/diagrams/` also has a few ready-made drawings, like `SignInFlow` and `ReverseProxy`.
Leave out Starlight's `Card` icons, `Badge` and `Icon`, since their colors clash with the black-and-white theme.

## Retake the screenshots

The screenshots come from `scripts/screenshots.mjs`.
It starts a fresh Pocket ID container, fills it with demo data and signs in as Jason Duval with a virtual passkey.
Then it takes every capture twice, in the light and the dark theme.
It needs Docker, Playwright's Chromium and an image called `pocket-id-docs:local`, unless `POCKET_ID_IMAGE` names another one.

```bash
# In the Pocket ID checkout, again whenever the app changed
docker build --load -f docker/Dockerfile -t pocket-id-docs:local .

# In the docs repository
pnpm exec playwright install chromium
pnpm screenshots
```

A full run empties `src/assets/screens` first, so a capture nobody scripted doesn't survive it.
To retake only a few, name their steps, and the other captures stay as they are.

```bash
node scripts/screenshots.mjs consent my-apps
```

A step's name is its `name` in the script, and one step can take several captures.
With `KEEP=1` the seeded instance keeps running at `http://localhost:14110`, which helps when a capture fails.

### Add a capture

Add a step to `steps` in the script.
`as` says who's looking: `fresh` before any user exists, `guest` signed out, or `admin` signed in as Jason.

```js title="scripts/screenshots.mjs"
{
	name: 'my-apps',
	as: 'admin',
	async run({ page, shoot }) {
		await page.goto(`${base}/settings/apps`);
		await shoot('my-apps');
	}
}
```

`shoot('my-apps')` saves the whole window as a JPEG.
Pass an element as the second argument, like `page.getByRole('dialog')`, and it saves that element with a small margin as a PNG.
The page then shows it with `<Screenshot name="my-apps" alt="..." />`, and a capture that doesn't exist fails the build.

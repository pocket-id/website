// The landing page as Markdown, which AI assistants also get at / when they ask for Markdown, see src/lib/agent-routes.ts
import type { APIRoute } from 'astro';
import { description, features, moreFeatures } from '../lib/landing';

export const GET: APIRoute = () => {
	const all: { title: string; text: string; href?: string }[] = [
		...Object.values(features),
		...moreFeatures
	];
	const list = all.map(
		({ title, text, href }) => `- **${href ? `[${title}](${href})` : title}**: ${text}`
	);
	const markdown = `# Pocket ID

> ${description}

Pocket ID is free and open source under the BSD 2-Clause license.
It runs as a single Docker container or binary.

## Features

${list.join('\n')}

## Where to go next

- [Install Pocket ID](/docs/setup/installation.md)
- [Connect your first app](/docs/setup/connect-an-app.md)
- [Every docs page](/llms.txt)
- [Demo](https://demo.pocket-id.org)
- [Source code](https://github.com/pocket-id/pocket-id)
`;
	return new Response(markdown, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
};

// Every docs page as Markdown in one file, which the search_docs tool of Pocket ID's MCP server downloads and searches, see backend/internal/mcp/docs.go in pocket-id
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { clientSchema, createClientMarkdown } from '../lib/client-example';

export const GET: APIRoute = async () => {
	const entries = await getCollection('docs', (entry) => entry.id.startsWith('docs/'));
	const pages = entries.map((entry) => {
		// Client examples write their setup steps from the frontmatter, so the index gets the same text the page shows
		const client = clientSchema.safeParse(entry.data.client);
		const body = (entry.body ?? '').replace(/^::create-client$/m, () =>
			client.success ? createClientMarkdown(entry.data.title, client.data) : ''
		);
		return {
			slug: entry.id.replace(/^docs\//, ''),
			title: entry.data.title,
			description: entry.data.description ?? '',
			body
		};
	});
	return new Response(JSON.stringify({ pages }), {
		headers: { 'Content-Type': 'application/json' }
	});
};

// Every docs page as Markdown in one file, which the search_docs tool of Pocket ID's MCP server downloads and searches, see backend/internal/mcp/docs.go in pocket-id
import type { APIRoute } from 'astro';
import { markdownPages } from '../lib/markdown';

export const GET: APIRoute = async () => {
	const pages = (await markdownPages())
		.filter((page) => page.id.startsWith('docs/'))
		.map(({ id, title, description, body }) => ({
			slug: id.replace(/^docs\//, ''),
			title,
			description,
			body
		}));
	return new Response(JSON.stringify({ pages }), {
		headers: { 'Content-Type': 'application/json' }
	});
};

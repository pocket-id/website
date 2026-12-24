// Every page as Markdown in one file, for AI assistants that read the docs in one go
import type { APIRoute } from 'astro';
import { markdownPages, pageMarkdown } from '../lib/markdown';

export const GET: APIRoute = async () =>
	new Response((await markdownPages()).map(pageMarkdown).join('\n'));

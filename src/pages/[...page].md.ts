// Each docs page as Markdown at its own address with .md at the end, which the page's head links to, see src/routeData.ts
import type { APIRoute, GetStaticPaths } from 'astro';
import { markdownPages, pageMarkdown, type MarkdownPage } from '../lib/markdown';

export const getStaticPaths = (async () =>
	(await markdownPages()).map((page) => ({
		params: { page: page.id },
		props: page
	}))) satisfies GetStaticPaths;

export const GET: APIRoute<MarkdownPage> = ({ props }) =>
	new Response(pageMarkdown(props), {
		headers: { 'Content-Type': 'text/markdown; charset=utf-8' }
	});

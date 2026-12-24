// The index AI assistants start from: every page with its description, in the groups of the sidebar
import type { APIRoute } from 'astro';
import { markdownPages, type MarkdownPage } from '../lib/markdown';
import { sidebar } from '../sidebar';

export const GET: APIRoute = async ({ site }) => {
	const pages = await markdownPages();
	const link = (title: string, path: string, description?: string) =>
		`- [${title}](${new URL(path, site)})${description ? `: ${description}` : ''}`;
	const pageLink = (page: MarkdownPage) => link(page.title, `/${page.id}.md`, page.description);

	const groups = sidebar.map(({ label, items }) => {
		const links = items.map((item) =>
			typeof item === 'string'
				? pageLink(pages.find((page) => page.id === item)!)
				: link(item.label, item.link)
		);
		return `## ${label}\n\n${links.join('\n')}`;
	});

	const sections = [
		'# Pocket ID',
		'> Pocket ID is a free, open source and self-hosted OpenID Connect Certified™ and OAuth 2.0 provider that lets users sign in to your applications with passkeys.',
		'Add `.md` to the address of a docs page to read it as Markdown.\nExamples use `https://id.example.com` for the address of your own Pocket ID instance.',
		...groups,
		`## Client examples\n\n${pages
			.filter((page) => page.isExample)
			.map(pageLink)
			.join('\n')}`,
		`## Optional\n\n${[
			link(
				'OpenAPI spec',
				'/openapi.json',
				'Every route of the REST API with its parameters and schemas'
			),
			link('Complete documentation', '/llms-full.txt', 'Every page in one file')
		].join('\n')}`
	];
	return new Response(`${sections.join('\n\n')}\n`);
};

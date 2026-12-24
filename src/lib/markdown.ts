// The docs as Markdown for AI assistants: one file per page, /llms.txt, /llms-full.txt and the index that Pocket ID's MCP server searches
import { getCollection } from 'astro:content';
import { clientSchema, createClientMarkdown } from './client-example';

const examplePrefix = 'docs/client-examples/';

export const hasMarkdown = (id: string) => id.startsWith('docs/') || id === 'changelog';

export async function markdownPages() {
	const entries = await getCollection('docs', (entry) => hasMarkdown(entry.id));

	// The overview draws its grid of apps with a component, so its Markdown lists them instead
	const exampleList = entries
		.filter((entry) => entry.id.startsWith(examplePrefix))
		.map((entry) => `- [${entry.data.title}](/${entry.id})`)
		.join('\n');

	return entries.map((entry) => {
		// Client examples write their setup steps from the frontmatter, so the Markdown gets the same text the page shows
		const client = clientSchema.safeParse(entry.data.client);
		const body = (entry.body ?? '')
			.replace(/^::create-client$/m, () =>
				client.success ? createClientMarkdown(entry.data.title, client.data) : ''
			)
			.replace('<ClientExamplesGrid />', exampleList)
			// The components a page imports say nothing about its content
			.replace(/^(\s*import\s[^;]*;)+\s*/, '');
		return {
			id: entry.id,
			isExample: entry.id.startsWith(examplePrefix),
			title: entry.data.title,
			description: entry.data.description ?? '',
			body
		};
	});
}

export type MarkdownPage = Awaited<ReturnType<typeof markdownPages>>[number];

export const pageMarkdown = ({ title, description, body }: MarkdownPage) =>
	`# ${title}\n\n${description && `> ${description}\n\n`}${body.trim()}\n`;

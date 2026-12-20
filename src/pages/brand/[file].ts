// The files of the brand kit on /brand, see src/lib/brand.ts
import type { APIRoute, GetStaticPaths } from 'astro';
import { brandFiles } from '../../lib/brand';

// The dev server sends no type of its own, and browsers only show an SVG in an img with its type
const types: Record<string, string> = {
	svg: 'image/svg+xml',
	png: 'image/png',
	jpg: 'image/jpeg',
	zip: 'application/zip'
};

export const getStaticPaths = (async () =>
	Object.entries(await brandFiles()).map(([file, data]) => ({
		params: { file },
		props: { data }
	}))) satisfies GetStaticPaths;

export const GET: APIRoute<{ data: Uint8Array }> = ({ params, props }) =>
	new Response(new Uint8Array(props.data), {
		headers: { 'Content-Type': types[params.file!.split('.').pop()!] }
	});

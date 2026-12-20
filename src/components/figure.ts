import type { ImageMetadata } from 'astro';

// Diagrams and screenshots share one card, and not-content keeps Starlight's prose styles off everything inside it
export const card =
	'not-content my-8 overflow-hidden rounded-2xl border border-surface-border bg-dg-card';
export const figcaption = 'border-t border-dg-edge px-5 py-3.5 text-sm leading-relaxed text-gray-3';

// Blog posts keep one-off images in src/assets/blog, which a full run of scripts/screenshots doesn't clear
const screens = import.meta.glob<{ default: ImageMetadata }>(
	'../assets/{screens,blog}/*.{png,jpg}',
	{ eager: true }
);

// Finds a capture in src/assets/screens or src/assets/blog as <name>-<theme>, as PNG or JPEG
// A missing capture fails the build, so a page never ships with a broken image
export function screen(name: string, theme: 'light' | 'dark') {
	const image = ['screens', 'blog']
		.flatMap((dir) =>
			['png', 'jpg'].map((ext) => screens[`../assets/${dir}/${name}-${theme}.${ext}`])
		)
		.find(Boolean);
	if (!image)
		throw new Error(
			`Missing screenshot ${name}-${theme}.png or .jpg in src/assets/screens or src/assets/blog`
		);
	return image.default;
}

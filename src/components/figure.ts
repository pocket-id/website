import type { ImageMetadata } from 'astro';

// Diagrams and screenshots share one card, and not-content keeps Starlight's prose styles off everything inside it
export const card =
	'not-content my-8 overflow-hidden rounded-2xl border border-surface-border bg-dg-card';
export const figcaption = 'border-t border-dg-edge px-5 py-3.5 text-sm leading-relaxed text-gray-3';

const screens = import.meta.glob<{ default: ImageMetadata }>('../assets/screens/*.{png,jpg}', {
	eager: true
});

// Finds a capture from scripts/screenshots in src/assets/screens/<name>-<theme>, as PNG or JPEG
// A missing capture fails the build, so a page never ships with a broken image
export function screen(name: string, theme: 'light' | 'dark') {
	const image =
		screens[`../assets/screens/${name}-${theme}.png`] ??
		screens[`../assets/screens/${name}-${theme}.jpg`];
	if (!image) throw new Error(`Missing screenshot src/assets/screens/${name}-${theme}.png or .jpg`);
	return image.default;
}

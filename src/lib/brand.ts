// The brand kit on /brand and in the logo's context menu: the icon and the wordmark in black and white as SVG and PNG, a screenshot, and all of them in one zip
import { readFile } from 'node:fs/promises';
import { zipSync } from 'fflate';
import satori from 'satori';
import sharp from 'sharp';
import { markPath, markViewBox } from './og';

const colors = { black: '#09090b', white: '#fafafa' };

// Paths are relative to the project root, where the build runs
const file = (path: string) => readFile(new URL(path, `file://${process.cwd()}/`));

// The mark's own units, which the wordmark keeps so the mark in it stays the same path
const [markX, markY, markWidth, markHeight] = markViewBox.split(' ').map(Number);

// The SVGs come at the size of the logo in the header, so pasting one into a design tool gives a usable size
const displayHeight = 48;
const svg = (width: number, height: number, body: string) =>
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${+((width / height) * displayHeight).toFixed(2)}" height="${displayHeight}">${body}</svg>`;

const mark = (fill: string) =>
	svg(
		markWidth,
		markHeight,
		`<path fill="${fill}" transform="translate(${-markX} ${-markY})" d="${markPath}"/>`
	);

// The name sits next to the mark as in the header, at 17px DM Sans next to a 24px mark with an 8px gap
async function wordmark(fill: string) {
	const font = await file('src/assets/fonts/dm-sans-latin-600-normal.woff');

	// Satori draws the name as paths, so the SVG needs no font
	const text = await satori(
		{
			type: 'div',
			props: {
				style: {
					display: 'flex',
					alignItems: 'center',
					height: '100%',
					fontFamily: 'DM Sans',
					fontWeight: 600,
					fontSize: (markHeight * 17) / 24,
					lineHeight: 1,
					letterSpacing: '-0.01em',
					color: fill
				},
				children: 'Pocket ID'
			}
		} as never,
		{ height: markHeight, fonts: [{ name: 'DM Sans', data: font, weight: 600, style: 'normal' }] }
	);
	const textWidth = Number(text.match(/width="([\d.]+)"/)![1]);
	const textPaths = text.match(/<path[^>]*\/>/g)!.join('');

	// The mark leads, and the name follows after the gap
	const gap = (markHeight * 8) / 24;
	return svg(
		markWidth + gap + textWidth,
		markHeight,
		`<path fill="${fill}" transform="translate(${-markX} ${-markY})" d="${markPath}"/><g transform="translate(${markWidth + gap} 0)">${textPaths}</g>`
	);
}

// Renders an SVG at the given height, which the density scales up from the display size so edges stay sharp
const png = (source: string, height: number) =>
	sharp(Buffer.from(source), { density: (72 * height) / displayHeight })
		.png()
		.toBuffer();

let files: Promise<Record<string, Uint8Array>> | undefined;
export function brandFiles() {
	files ??= (async () => {
		const assets: Record<string, Uint8Array> = {};
		for (const [name, fill] of Object.entries(colors)) {
			const icon = mark(fill);
			const word = await wordmark(fill);
			assets[`pocket-id-icon-${name}.svg`] = new TextEncoder().encode(icon);
			assets[`pocket-id-icon-${name}.png`] = await png(icon, 512);
			assets[`pocket-id-wordmark-${name}.svg`] = new TextEncoder().encode(word);
			assets[`pocket-id-wordmark-${name}.png`] = await png(word, 256);
		}

		// The sign-in screen from the docs
		for (const theme of ['light', 'dark']) {
			assets[`pocket-id-screenshot-${theme}.jpg`] = await file(
				`src/assets/screens/sign-in-${theme}.jpg`
			);
		}

		// The zip holds a folder, so unpacking it doesn't scatter the files
		return {
			...assets,
			'pocket-id-brand-assets.zip': zipSync({ 'pocket-id-brand-assets': assets })
		};
	})();
	return files;
}

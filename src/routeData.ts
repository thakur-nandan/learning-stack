import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { getCollection } from 'astro:content';

type Info = { main?: number };
type NavLink = { href: string; label: string };
type Data = { pages: Map<string, Info>; seq: Map<string, NavLink[]> };
let cache: Data | undefined;

const TRACK_ORDER = ['ir', 'rl', 'agents', 'evals', 'llm', 'pretraining', 'interp', 'decisions', 'talks'];

async function load(base: string): Promise<Data> {
	if (cache && !import.meta.env.DEV) return cache;
	const docs = await getCollection('docs');
	const label = (d: any) => d.data.sidebar?.label ?? d.data.title;
	const pages = new Map<string, Info>();
	const seq = new Map<string, NavLink[]>();
	for (const t of TRACK_ORDER) {
		const overview = docs.find((d) => d.id === t);
		const main = docs
			.filter((d) => (d.data as any).paper?.track === t && (d.data as any).paper.main)
			.sort((a, b) => (a.data as any).paper.main - (b.data as any).paper.main);
		const links = [overview, ...main].filter(Boolean).map((d: any) => ({
			id: d.id,
			href: `${base}/${d.id}/`,
			label: d.id === t ? (/overview/i.test(d.data.title) ? d.data.title : `${d.data.title} overview`) : label(d),
		}));
		seq.set(t, links as any);
	}
	for (const d of docs) {
		const p = (d.data as any).paper;
		if (p) pages.set(d.id, { main: p.main });
	}
	cache = { pages, seq };
	return cache;
}

/**
 * 1. Tags sidebar links to paper pages as main-track (`lt-main`) or optional (`lt-opt`),
 *    so the sidebar toggle can hide optional reading with CSS.
 * 2. Computes prev/next along the section's main track (overview → #1 … #N → next section's
 *    overview) and stores it in `locals.mainNav`, used when the toggle is in main-track mode.
 */
export const onRequest = defineRouteMiddleware(async (context) => {
	const base = import.meta.env.BASE_URL.replace(/\/$/, '');
	const { pages, seq } = await load(base);
	const walk = (entries: any[]) => {
		for (const e of entries) {
			if (e.type === 'group') {
				walk(e.entries);
				continue;
			}
			const id = e.href.slice(base.length).replace(/^\/|\/$/g, '');
			const info = pages.get(id);
			if (!info) continue;
			const cls = info.main ? 'lt-main' : 'lt-opt';
			const prev = String(e.attrs?.class ?? '')
				.split(' ')
				.filter((c) => c && c !== 'lt-main' && c !== 'lt-opt');
			e.attrs = { ...e.attrs, class: [...prev, cls].join(' ') };
		}
	};
	const route = context.locals.starlightRoute;
	walk(route.sidebar);

	let mainNav: { prev?: NavLink; next?: NavLink } | undefined;
	for (const [t, links] of seq) {
		const i = (links as any[]).findIndex((l) => l.id === route.id);
		if (i < 0) continue;
		const nextTrack = TRACK_ORDER[TRACK_ORDER.indexOf(t) + 1];
		const prevTrack = TRACK_ORDER[TRACK_ORDER.indexOf(t) - 1];
		mainNav = {
			prev: links[i - 1] ?? (prevTrack ? seq.get(prevTrack)!.at(-1) : undefined),
			next: links[i + 1] ?? (nextTrack ? seq.get(nextTrack)![0] : undefined),
		};
		break;
	}
	(context.locals as any).mainNav = mainNav;
});

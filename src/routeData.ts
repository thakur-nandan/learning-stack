import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { getCollection } from 'astro:content';
import { NAV_ORDER, stageInfo, sectionOf, trackEntries, docOnAnyTrack, homeOf } from './lib/tracks';

type Info = { main: boolean; track: string };
type NavLink = { id: string; href: string; label: string };
type Data = { pages: Map<string, Info>; seq: Map<string, NavLink[]> };
let cache: Data | undefined;

async function load(base: string): Promise<Data> {
	if (cache && !import.meta.env.DEV) return cache;
	const docs = await getCollection('docs');
	const label = (d: any) => d.data.sidebar?.label ?? d.data.title;
	const pages = new Map<string, Info>();
	const seq = new Map<string, NavLink[]>();
	for (const t of NAV_ORDER) {
		const st = stageInfo(t);
		const home = sectionOf(t)!;
		const overviewDoc = docs.find((d) => d.id === home);
		const overview: NavLink[] = !overviewDoc
			? []
			: st
				? [{ id: `${home}#${st.anchor}`, href: `${base}/${home}/#${st.anchor}`, label: st.overview }]
				: [
						{
							id: home,
							href: `${base}/${home}/`,
							label: /overview/i.test(overviewDoc.data.title) ? overviewDoc.data.title : `${overviewDoc.data.title} overview`,
						},
					];
		const items = trackEntries(docs, t, base).map((e) => ({ id: e.doc.id, href: e.href, label: label(e.doc) }));
		seq.set(t, st && !items.length ? [] : [...overview, ...items]);
	}
	for (const d of docs) {
		const p = (d.data as any).paper;
		if (p || (d.data as any).onTracks) pages.set(d.id, { main: docOnAnyTrack(d), track: homeOf(d) });
	}
	cache = { pages, seq };
	return cache;
}

/**
 * 1. Tags sidebar links to paper pages as main-track (`lt-main`) or optional (`lt-opt`),
 *    so the sidebar toggle can hide optional reading with CSS.
 * 2. Computes prev/next along the section's main track and its stages (overview → #1 … #N → stage 2 → next section's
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

	// A page can sit on several tracks; prefer its own section's track, then the first in reading order.
	let mainNav: { prev?: NavLink; next?: NavLink } | undefined;
	const own = pages.get(route.id)?.track;
	const hits = NAV_ORDER.filter((t) => seq.get(t)!.some((l) => l.id === route.id));
	const t = hits.find((k) => k === own) ?? hits[0];
	if (t) {
		const links = seq.get(t)!;
		const i = links.findIndex((l) => l.id === route.id);
		const k = NAV_ORDER.indexOf(t);
		const prevSeq = NAV_ORDER.slice(0, k).reverse().map((x) => seq.get(x)!).find((l) => l.length);
		const nextSeq = NAV_ORDER.slice(k + 1).map((x) => seq.get(x)!).find((l) => l.length);
		mainNav = {
			prev: links[i - 1] ?? prevSeq?.at(-1),
			next: links[i + 1] ?? nextSeq?.[0],
		};
	}
	(context.locals as any).mainNav = mainNav;
});

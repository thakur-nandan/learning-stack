// Shared track logic. A page's own section track comes from `paper.track` + `paper.main`;
// `paper.also` places a page (or one section of it, via `anchor`) on further tracks,
// including staged tracks such as RL Stage 2 ('rl-frontier').

export const SECTION_TRACKS = ['ir', 'rl', 'agents', 'evals', 'llm', 'pretraining', 'interp', 'decisions', 'talks'] as const;
const STAGED: Record<string, string> = {
	rl: 'RL',
	agents: 'Agents',
	evals: 'Evals',
	llm: 'LLM',
	pretraining: 'Pretraining',
	interp: 'Interp',
	decisions: 'Decisions',
};
export const SECTION_LABEL: Record<string, string> = { ...STAGED, ir: 'IR', talks: 'Talks' };
export const STAGE_TRACKS = Object.keys(STAGED).map((k) => `${k}-frontier`) as [string, ...string[]];
export const ALL_TRACKS = [...SECTION_TRACKS, ...STAGE_TRACKS] as [string, ...string[]];

/** Extra stages belonging to a section, in reading order after the section's own main track. */
export const STAGES: Record<string, { key: string; pill: string; anchor: string; overview: string }[]> = Object.fromEntries(
	Object.entries(STAGED).map(([k, label]) => [
		k,
		[{ key: `${k}-frontier`, pill: `${label} stage 2`, anchor: 'stage-2', overview: `${label} Stage 2 · frontier` }],
	]),
);

/** Section that owns a track key (a stage maps to its parent section). */
export const sectionOf = (key: string) =>
	(SECTION_TRACKS as readonly string[]).includes(key)
		? key
		: Object.entries(STAGES).find(([, st]) => st.some((s) => s.key === key))?.[0];

export const stageInfo = (key: string) => Object.values(STAGES).flat().find((s) => s.key === key);

/** Reading order for prev/next in main-track mode: each section, then its stages. */
export const NAV_ORDER: string[] = SECTION_TRACKS.flatMap((t) => [t, ...(STAGES[t] ?? []).map((s) => s.key)]);

export type TrackEntry = {
	doc: any;
	pos: number;
	minutes: number;
	anchor?: string;
	note?: string;
	href: string;
};

/** Numbered entries of a track (section main track or stage), sorted by position. */
export function trackEntries(docs: any[], key: string, base: string): TrackEntry[] {
	const out: TrackEntry[] = [];
	for (const d of docs) {
		const p = d.data?.paper;
		if (p?.track === key && p.main) out.push({ doc: d, pos: p.main, minutes: p.minutes, href: `${base}/${d.id}/` });
		for (const a of [...(p?.also ?? []), ...(d.data?.onTracks ?? [])]) {
			if (a.track !== key) continue;
			out.push({
				doc: d,
				pos: a.main,
				minutes: a.minutes ?? p?.minutes ?? 0,
				anchor: a.anchor,
				note: a.note,
				href: `${base}/${d.id}/${a.anchor ? `#${a.anchor}` : ''}`,
			});
		}
	}
	return out.sort((x, y) => x.pos - y.pos);
}

/** Section a doc lives in (from paper.track, else its id prefix). */
export const homeOf = (d: any) => d.data?.paper?.track ?? d.id.split('/')[0];

export const hoursOf = (entries: TrackEntry[]) => Math.round(entries.reduce((s, e) => s + e.minutes, 0) / 30) / 2;

/** Hands-on practicum pages are counted separately from reading time. */
export const isPractice = (e: TrackEntry) => /(^|\/)[\w-]*practicum$/.test(e.doc.id);
export const splitHours = (entries: TrackEntry[]) => ({
	reading: hoursOf(entries.filter((e) => !isPractice(e))),
	practice: hoursOf(entries.filter(isPractice)),
});

/** True when the page is numbered on any track. */
export const isOnAnyTrack = (p: any) => Boolean(p?.main) || (p?.also?.length ?? 0) > 0;
export const docOnAnyTrack = (d: any) => isOnAnyTrack(d.data?.paper) || (d.data?.onTracks?.length ?? 0) > 0;

// Client-side progress store. Everything lives in this browser's localStorage;
// use export/import on the Progress page to move it between machines.
export const KEY = 'learning-stack:v1';
export const STATUSES = ['unread', 'skipped', 'skimmed', 'read', 'mastered'] as const;
export type Status = (typeof STATUSES)[number];

export interface QuizResult {
	score: number;
	total: number;
	answers: Record<string, number>;
	at: string;
}
export interface QAState {
	done: number[];
	total: number;
	at: string;
}
export interface Item {
	status?: Status;
	notes?: string;
	quiz?: QuizResult; // legacy multiple-choice results; no longer written
	qa?: QAState;
	updated?: string;
}
export interface State {
	version: 1;
	items: Record<string, Item>;
}

const empty = (): State => ({ version: 1, items: {} });

export function load(): State {
	try {
		const raw = localStorage.getItem(KEY);
		if (!raw) return empty();
		const parsed = JSON.parse(raw);
		return parsed && parsed.version === 1 && parsed.items ? parsed : empty();
	} catch {
		return empty();
	}
}

function save(state: State) {
	localStorage.setItem(KEY, JSON.stringify(state));
	window.dispatchEvent(new CustomEvent('ls-progress', { detail: state }));
}

export function getItem(id: string): Item {
	return load().items[id] ?? {};
}

export function setItem(id: string, patch: Partial<Item>) {
	const state = load();
	state.items[id] = { ...state.items[id], ...patch, updated: new Date().toISOString() };
	save(state);
}

export function exportJSON(): string {
	return JSON.stringify(load(), null, 2);
}

/** Merges imported items into current state; newer `updated` wins per item. */
export function importJSON(text: string): number {
	const incoming = JSON.parse(text);
	if (!incoming || incoming.version !== 1 || typeof incoming.items !== 'object') {
		throw new Error('Not a Learning Stack progress file');
	}
	const state = load();
	let n = 0;
	for (const [id, item] of Object.entries<Item>(incoming.items)) {
		const cur = state.items[id];
		if (!cur || (item.updated ?? '') >= (cur.updated ?? '')) {
			state.items[id] = item;
			n++;
		}
	}
	save(state);
	return n;
}

export function resetAll() {
	save(empty());
}

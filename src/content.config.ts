import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';
import { ALL_TRACKS } from './lib/tracks';

export const TRACKS = ['ir', 'rl', 'agents', 'evals', 'llm', 'pretraining', 'interp', 'decisions', 'talks'] as const;

const score = z.number().int().min(0).max(2);

const trackItem = z.object({
	track: z.enum(ALL_TRACKS),
	main: z.number().int().min(1).max(40),
	minutes: z.number().int().positive().optional(),
	anchor: z.string().regex(/^[a-z0-9-]+$/).optional(),
	note: z.string().optional(),
});

const paper = z.object({
	kind: z.enum(['paper', 'blog', 'video', 'course', 'book', 'benchmark', 'tool', 'talk', 'slides']),
	authors: z.string(),
	year: z.number().int().min(1950).max(2030),
	venue: z.string().optional(),
	arxiv: z
		.string()
		.regex(/^\d{4}\.\d{4,5}$/, 'arXiv id must look like 2401.01234')
		.optional(),
	links: z
		.object({
			paper: z.url(),
			code: z.url(),
			video: z.url(),
			slides: z.url(),
			blog: z.url(),
			colab: z.url(),
			site: z.url(),
		})
		.partial()
		.default({}),
	track: z.enum(TRACKS),
	tier: z.enum(['core', 'extended']),
	// Position in the section's curated main track; absent = optional reading.
	main: z.number().int().min(1).max(40).optional(),
	// Numbered positions on other tracks (or stages such as 'rl-frontier'); `anchor` limits it to one section.
	also: z.array(trackItem).default([]),
	era: z.enum(['fundamental', 'frontier']),
	prereqs: z.array(z.string()).default([]),
	tags: z.array(z.string()).default([]),
	minutes: z.number().int().positive(),
	rubric: z.object({ F: score, S: score, L: score, T: score, Q: score, R: score }).optional(),
});

export const QUESTION_TYPES = ['derive', 'mechanism', 'ablation', 'design', 'critique', 'connect', 'research'] as const;

// Open questions: no single answer. `covers` lists what a strong answer should address.
const question = z.object({
	q: z.string().min(40, 'open questions should be substantive'),
	type: z.enum(QUESTION_TYPES),
	covers: z.array(z.string().min(10)).min(2).max(6),
});

export const collections = {
	docs: defineCollection({
		loader: docsLoader(),
		schema: docsSchema({
			extend: z.object({
				paper: paper.optional(),
				// Track positions for hub pages that have no `paper` block (minutes required there).
				onTracks: z.array(trackItem.extend({ minutes: z.number().int().positive() })).optional(),
				questions: z.array(question).optional(),
			}),
		}),
	}),
};

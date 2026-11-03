# Learning Stack

A curated, question-driven study site covering information retrieval, reinforcement learning, agents, evaluation, LLMs, pretraining, interpretability, decision models, and talks & advice.

Live site: https://thakur-nandan.github.io/learning-stack/

## Develop

```bash
npm ci
npm run dev      # http://localhost:4321/learning-stack/
npm run build    # static output in dist/
```

Content lives in `src/content/docs/` (MDX, one page per paper/resource, with a rubric and study questions in frontmatter). The sidebar is configured in `astro.config.mjs`. Pushes to `main` deploy to GitHub Pages via `.github/workflows/deploy.yml`.

Built with [Astro](https://astro.build) and [Starlight](https://starlight.astro.build).

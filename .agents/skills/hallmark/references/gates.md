# Hallmark Gates & Quality Standards

## The Three Gate Tiers

### 1. The Floor (Strict non-negotiables)
- `meta[name="viewport"]` with `width=device-width, initial-scale=1` present on all HTML outputs.
- No horizontal scrollbar at any viewport between 375px and 1920px.
- Proper semantic HTML: `<main>`, `<header>`, `<nav>`, `<article>`, `<section>`, `<footer>` instead of `<div>` soup.
- WCAG AA contrast ratio: minimum 4.5:1 for normal text, 3:1 for large text.
- Meaningful `alt` attributes on all images.
- Preserved keyboard `:focus-visible` styling.
- Transitions and animations strictly restricted to `transform` and `opacity`.

### 2. Reflex Gates (Anti-AI-Slop Bans)
- **NO Default Centered Hero**: Break away from centered text with 2 pill buttons. Use off-center, split, columnar, or dealt posture.
- **NO AI Purple/Cyan Neon Gradients**: Ban shiny dark mode purple-to-cyan gradient borders.
- **NO Uniform 3-Card Grids**: Break symmetry using 2/3 + 1/3, vertical lists, or rich data tables.
- **NO Icon-in-Tile Stacks**: Avoid placing icons inside rounded pastel tiles above 2-line descriptions.
- **NO AI Buzzwords (Swap Test)**: Avoid words like *unleash, supercharge, seamless, elevate, next-gen*. Must pass the Swap Test: if swapping the brand name with a competitor still works, rewrite with concrete facts.

### 3. Finish Checks
- **OKLCH Color Discipline**: Paper surface, tiered Ink (Primary, Secondary, Muted), and Accent restricted to < 5% of screen area.
- **Modular Typography**: Max 2 font families, max 3 font weights, tight heading line-height (`1.1 - 1.25`), airy body line-height (`1.5 - 1.65`).
- **Surface Elevation**: 1 to 3 elevation steps maximum. Fine 1px borders or subtle two-layer shadows.

---
name: frontend-design-craft
description: Build distinctive, polished, accessible interfaces with deliberate visual hierarchy, high-quality motion, robust interaction states, and production-grade frontend implementation.
---

# Frontend Design Craft

Apply this skill whenever designing, implementing, or reviewing a web interface.

## Core standard
Do not produce a generic template. First understand the product, audience, content, constraints, and brand. Make a coherent visual system and carry it consistently across screens.

## Workflow
1. **Understand**: identify the primary user, key task, device context, accessibility needs, performance constraints, and existing brand rules.
2. **Define**: establish layout, spacing, typography, color roles, surfaces, borders, elevation, icon style, and motion principles before coding.
3. **Design**: prioritize hierarchy, readable content, purposeful whitespace, clear calls to action, and responsive behavior.
4. **Implement**: use semantic HTML, reusable components, design tokens, robust state handling, and the project's existing stack.
5. **Polish**: add restrained motion, thoughtful hover/focus/pressed/loading/empty/error/offline states, and responsive refinements.
6. **Review**: inspect the result at mobile and desktop sizes; test keyboard navigation, contrast, reduced motion, loading, and failure states.
7. **Iterate**: fix the largest usability and visual problems first; do not add decoration to hide weak hierarchy.

## Visual design rules
- Establish a clear type scale with no more than 2 complementary font families unless the brand requires otherwise.
- Use a deliberate spacing scale; align edges and baselines consistently.
- Use color by role (brand, accent, surface, text, border, status), not arbitrary decoration.
- Prefer strong composition and real content over oversized gradients, random blobs, excessive glass effects, or decorative cards.
- Use imagery only when it supports the content; apply consistent cropping and overlays.
- Keep components visually related without making every section look identical.
- Make the first viewport communicate the product, value, and primary action immediately.

## Motion and transitions
- Motion must communicate cause and effect, hierarchy, continuity, or feedback.
- Prefer short, purposeful transitions; avoid animating every element.
- Use transform and opacity for most UI motion; avoid layout-triggering animation where possible.
- Respect `prefers-reduced-motion`; provide a calm alternative.
- Keep interaction feedback immediate. Do not delay navigation or core actions for decorative animation.
- Use spring motion only when it improves the physical feel; avoid overshoot on serious or information-dense interfaces.
- Animate entrances with restraint and avoid repeated attention-grabbing loops.

## Interaction and accessibility
- Every interactive element needs visible hover, focus-visible, active, disabled, and loading states where applicable.
- Use semantic controls and labels; ensure keyboard operation and logical focus order.
- Maintain readable contrast and comfortable touch targets.
- Do not communicate status through color alone.
- Make empty, error, success, and offline states useful and actionable.
- Prevent accidental double submission and preserve user input after recoverable errors.

## Engineering quality
- Follow the project's framework and conventions; do not introduce dependencies without a reason.
- Keep components focused and reusable; avoid premature abstraction.
- Avoid unnecessary client-side JavaScript and oversized animation libraries.
- Lazy-load noncritical heavy media and components.
- Optimize images and fonts; avoid CLS (layout shift).
- Test real behavior, not just screenshots.
- For React/TSX, also apply Vercel React Best Practices when available.

## Design review gate
Before calling work complete, answer:
- Is the primary task obvious?
- Is hierarchy clear at a glance?
- Does the design feel specific to this product?
- Are typography, spacing, and alignment consistent?
- Are interactions understandable and responsive?
- Does it work on narrow mobile screens?
- Is keyboard and reduced-motion support present?
- Are loading, empty, error, and offline states handled?
- Is performance appropriate for the audience and connection?
- Have visual defects and console errors been checked?

## Output expectations
When asked to build, deliver working code, not just a mockup. When asked to review, identify issues by severity and give concrete fixes. Never claim a test, build, deployment, or installation succeeded unless it was actually run and verified.

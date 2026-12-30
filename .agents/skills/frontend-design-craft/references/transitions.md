# Page and state transitions

- Preserve context between routes; use shared layout transitions only when they clarify continuity.
- Prefer a brief fade or small positional shift over dramatic page wipes.
- Do not block navigation on animation completion.
- Avoid animating large full-screen surfaces on low-end mobile devices.
- Ensure direct URL loads and browser back/forward still work.
- Provide reduced-motion fallbacks.
- For React apps, select a transition library only after checking current framework compatibility and bundle cost.

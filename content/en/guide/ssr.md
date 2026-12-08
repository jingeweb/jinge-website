---
title: Experimental SSR and static site generation
description: Follow a documentation page and a counter from build-time HTML to an interactive page in the browser.
group: Tooling
---

Jinge 4.4 provides experimental server-side rendering (SSR) and hydration, primarily for static site generation (SSG). Avoid using the experimental renderer to serve requests in production.

## How this page is built

**The Jinge website you are reading uses SSG.** During `pnpm build`, Bun loads the dictionary, route component and content for each URL and renders the page in jsdom. For example, this page is written to `site/dist/en/guide/ssr/index.html`. When you open the URL directly, GitHub Pages serves that HTML file. You can read the article with JavaScript disabled.

With JavaScript enabled, the browser prepares the same route and calls `hydrate` on the existing DOM. You can then open site search, switch languages and navigate between pages. When you run `pnpm dev` locally, the development server renders the requested URL on demand and uses the same hydration entry point.

## Sharing the initial value

Open the [SSR counter](/examples/ssr/) and view the page source of its preview. The build picks a random number once, passes it to the component as `initialCount`, and writes it to the container’s `data-initial-count` attribute. The number is visible in the HTML before the button is interactive. Every visitor who receives that build sees the same starting value.

The browser reads the number with `Number(root.dataset.initialCount)` and calls `hydrate` with the same component and value. Click **+1** to continue counting from the displayed number. The example uses `Number` because the application knows the type. For richer data, the application can serialize JSON and parse it on the client. Pass random values, timestamps and asynchronous results into the component explicitly, or prepare them before rendering.

## Initial rendering and mount hooks

The first render on each side must produce the same node structure. Load the current route’s component, data and dictionary before rendering. When using `RouterView`, set `renderInitialView: true` on both sides. Put browser interactions and subscriptions in `onMount`. This hook runs after hydration in the browser and is skipped when generating HTML.

See the [runtime API](/api/runtime/#rendertohtml), [router API](/api/router/#createrouter) and [deployment guide](/guide/deployment/).

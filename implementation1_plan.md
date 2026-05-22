# Fix: Android App Blank White Screen

## Root Cause

Your app uses **TanStack Start**, which is a **server-side rendering (SSR)** framework. The built client bundle (`dist/client`) calls:

```js
hydrateRoot(document, <App />)
```

This expects the **server to have already rendered the full HTML** into the page. When Capacitor's Android WebView loads the static `index.html`, the `<body>` is empty — there's nothing to hydrate. React fails silently → **blank white screen**.

## Fix Strategy

We need to make the Vite build produce a **static SPA (Single Page Application)** bundle that uses `createRoot()` instead of `hydrateRoot()` when running inside Capacitor. There are two sub-approaches:

---

### Approach: Add a Capacitor-specific client entry & Vite config

This is the cleanest approach that doesn't break your existing web deployment:

1. **Create `src/entry-capacitor.tsx`** — A new entry point that imports the router and uses `ReactDOM.createRoot(document.getElementById('root')!).render(<App />)` instead of relying on TanStack Start's SSR hydration.

2. **Create `vite.config.capacitor.ts`** — A separate Vite config that builds in pure SPA mode (no SSR, no Cloudflare worker), outputting to `dist/capacitor`.

3. **Create a proper `index.html`** at the project root (used only for the Capacitor build) with a `<div id="root">` and a `<script>` pointing to the new entry.

4. **Update `capacitor.config.ts`** — Point `webDir` to `dist/capacitor`.

5. **Add an npm script** `"build:cap"` that runs the Capacitor-specific build.

### Files to Create/Modify

| File | Action | Purpose |
|------|--------|---------|
| `index.html` | **Create** | SPA shell for Capacitor build |
| `src/entry-capacitor.tsx` | **Create** | Client-only React entry using `createRoot` |
| `vite.config.capacitor.ts` | **Create** | Vite SPA config (no SSR) |
| `capacitor.config.ts` | **Modify** | Point `webDir` → `dist/capacitor` |
| `package.json` | **Modify** | Add `build:cap` script |

### Build & Deploy Workflow

```
npm run build:cap     # Build SPA bundle → dist/capacitor/
npx cap sync android  # Sync to Android project
```

> [!IMPORTANT]
> Your existing `npm run build` and web deployment remain **completely unchanged**. The Capacitor build is a separate, parallel pipeline.

---

## Do you approve this plan?

// The HTML boot primer. A host page may start the resolve round-trip in an
// inline <script> BEFORE the app bundle is even parsed, and stash it as
//
//   window.__FS_BOOT__ = { host, response /* Promise<Response|null> */ }
//
// `resolveBootstrap` adopts it (once) when `host` matches the client's
// portalHost — collapsing the HTML → JS → resolve waterfall into parallel
// work. Anything off (host mismatch, non-OK status, JSON error) falls back
// to the normal fetch: the primer can only ever make boot FASTER, never
// different. The dev-portal-template's index.html ships the canonical
// primer script; any host page (including apps not served by the platform)
// can do the same.
export async function consumePrimedResolve(portalHost) {
    if (typeof window === "undefined")
        return null;
    const w = window;
    const primed = w.__FS_BOOT__;
    if (!primed || typeof primed.host !== "string" || !primed.response) {
        return null;
    }
    // Consume once — a retry after a failed boot must hit the network for real.
    w.__FS_BOOT__ = undefined;
    if (primed.host.toLowerCase() !== portalHost)
        return null;
    try {
        const res = await primed.response;
        if (!res || !res.ok)
            return null;
        return (await res.json());
    }
    catch {
        return null;
    }
}

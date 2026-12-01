// Product favicon — platform-branding plumbing for the one surface CSS
// cannot paint. The icon is PLATFORM-MANAGED product data (set in the
// dashboard, like displayName): when the product has an uploaded mark it is
// applied verbatim; when it has none yet, a default mark (the product's
// initial) is generated so the tab never shows the browser's blank page
// icon.
//
// The zero-styling contract still holds: the generated mark's color is READ
// FROM THE HOST'S OWN CSS (the resolved `--fs-color-brand` custom property)
// — the SDK defines no color of its own. A favicon lives outside the DOM
// where stylesheets can't reach, so rasterizing the host's token is the only
// way the builder's CSS can style it. If the host CSS defines no brand
// token, nothing is generated and the document is left untouched.
//
// Canvas-rendered PNG first (every browser accepts PNG data-URI favicons —
// Safari still ignores SVG favicons), with an inline-SVG data URI as the
// fallback for contexts without 2D canvas (jsdom, exotic embeds).
function initialOf(name) {
    const first = Array.from(name.trim())[0];
    return first ? first.toUpperCase() : null;
}
/** The host CSS's resolved brand color (`--fs-color-brand` on the root
 *  element), or null when the host defines none. */
function hostBrandColor(doc) {
    const win = doc.defaultView;
    if (!win)
        return null;
    const value = win
        .getComputedStyle(doc.documentElement)
        .getPropertyValue("--fs-color-brand")
        .trim();
    return value || null;
}
/** Relative luminance (0..1) for #rgb/#rrggbb colors — picks the mark's text
 *  color for contrast. Non-hex color formats fall back to "dark enough for
 *  white text" (the common case for brand fills). */
function luminanceOf(color) {
    const hex = color.startsWith("#") ? color.slice(1) : null;
    if (!hex || (hex.length !== 3 && hex.length !== 6))
        return 0;
    const full = hex.length === 3
        ? hex
            .split("")
            .map((c) => c + c)
            .join("")
        : hex;
    const int = Number.parseInt(full, 16);
    if (Number.isNaN(int))
        return 0;
    const r = (int >> 16) & 0xff;
    const g = (int >> 8) & 0xff;
    const b = int & 0xff;
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}
function svgMonogram(initial, fill, ink) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
        `<rect width="64" height="64" rx="14" fill="${fill}"/>` +
        `<text x="32" y="43" font-family="system-ui,-apple-system,sans-serif" ` +
        `font-size="34" font-weight="600" fill="${ink}" text-anchor="middle">` +
        `${initial.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}` +
        `</text></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
/** A 64×64 letter-avatar data URI for the product — its initial on the host
 *  CSS's brand color. Returns null when the name is empty, there is no
 *  document (SSR), or the host CSS defines no `--fs-color-brand`. */
export function businessMonogramDataUri(doc, name) {
    const initial = initialOf(name);
    if (!initial)
        return null;
    const color = hostBrandColor(doc);
    if (!color)
        return null;
    const ink = luminanceOf(color) > 0.62 ? "#171717" : "#ffffff";
    try {
        const canvas = doc.createElement("canvas");
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext("2d");
        if (!ctx)
            return svgMonogram(initial, color, ink);
        ctx.beginPath();
        // Rounded square (radius 14) — matches the splash mark's shape.
        if (typeof ctx.roundRect === "function") {
            ctx.roundRect(0, 0, 64, 64, 14);
        }
        else {
            ctx.rect(0, 0, 64, 64);
        }
        ctx.fillStyle = color;
        ctx.fill();
        ctx.fillStyle = ink;
        ctx.font = "600 34px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(initial, 32, 34);
        return canvas.toDataURL("image/png");
    }
    catch {
        return svgMonogram(initial, color, ink);
    }
}
/** Point the document favicon at the business's mark — the uploaded icon when
 *  set, otherwise the generated default (see businessMonogramDataUri). The
 *  default only ever replaces a placeholder (a missing link, the template's
 *  `data:,`, or a previous default — tagged `data-fs-default-icon`), so a
 *  custom build shipping its own favicon file is never clobbered. Exported
 *  for tests. */
export function applyBusinessFavicon(doc, business) {
    let link = doc.querySelector('link[rel="icon"]');
    if (business.iconUrl) {
        if (!link) {
            link = doc.createElement("link");
            link.rel = "icon";
            doc.head.appendChild(link);
        }
        if (link.getAttribute("href") !== business.iconUrl) {
            link.setAttribute("href", business.iconUrl);
            // A type from the template's generic favicon (image/svg+xml) may not
            // match the uploaded mark — drop it and let the browser sniff.
            link.removeAttribute("type");
        }
        delete link.dataset.fsDefaultIcon;
        return;
    }
    const raw = link?.getAttribute("href") ?? "";
    const isPlaceholder = !link ||
        raw === "" ||
        raw === "data:," ||
        link.dataset.fsDefaultIcon === "true";
    if (!isPlaceholder)
        return;
    const monogram = businessMonogramDataUri(doc, business.name);
    if (!monogram)
        return;
    if (!link) {
        link = doc.createElement("link");
        link.rel = "icon";
        doc.head.appendChild(link);
    }
    link.setAttribute("href", monogram);
    link.removeAttribute("type");
    link.dataset.fsDefaultIcon = "true";
}

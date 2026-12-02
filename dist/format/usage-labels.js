// Usage LABEL copy — what a usage row is CALLED.
//
// Sibling of the quantity helpers in `catalog-display.ts` (`pluralizeUnit` /
// `unitSuffix` own how a quantity READS; these own how a row is TITLED). Kept
// out of that module because it is structural presentation over the typed
// `Plan` / `Subscription` shapes, while naming a builder-authored measure key
// is a natural-language concern — a copy change here should never touch quota
// or price derivation.
//
// Defects this fixes (stage, subscriber portal, 2026-09-14): usage rows titled
// with the RAW measure keys `ocr_pages` and `pages`, sitting as peers of the
// meter rows.
/** Acronyms that stay upper-case when a key is humanized. Superset of the
 *  entitlement acronym set in `catalog-display.ts` — measure keys carry domain
 *  acronyms (`ocr_pages`, `pdf_pages`, `gpu_seconds`) an entitlement key
 *  never does. */
const MEASURE_ACRONYMS = new Set([
    "ai",
    "api",
    "cdn",
    "cpu",
    "gpu",
    "http",
    "id",
    "io",
    "llm",
    "ml",
    "ocr",
    "pdf",
    "sms",
    "sso",
    "url",
]);
/**
 * Humanize a builder-authored measure / meter key into a UI label:
 * `"ocr_pages"` → `"OCR pages"`, `"pages"` → `"Pages"`, `"gpu_seconds"` →
 * `"GPU seconds"`. Sentence case with acronyms preserved.
 *
 * This is the FALLBACK only — a served meter's `display` always wins. It
 * exists so a measure the product meters but does not publish in its meter
 * catalog reads as English rather than as a database column.
 */
export function humanizeMeasureKey(key) {
    const words = key
        .trim()
        .toLowerCase()
        .split(/[_\-\s]+/)
        .filter(Boolean)
        .map((w) => (MEASURE_ACRONYMS.has(w) ? w.toUpperCase() : w));
    const first = words[0];
    if (!first)
        return key;
    const lead = MEASURE_ACRONYMS.has(first.toLowerCase())
        ? first
        : first.charAt(0).toUpperCase() + first.slice(1);
    return [lead, ...words.slice(1)].join(" ");
}
/**
 * The UI label for a meter. A declared `display` wins; a display that is just
 * a raw key (a catalog row with no authored display falls back to one) is
 * humanized from the CURRENT name — `displayKey ?? key` — so a renamed meter
 * (`fs.meter("api_calls", { id: "requests" })`) never resurfaces its identity
 * or an old name. Its history stays keyed by the identity.
 */
export function meterLabel(meter) {
    const name = meter.displayKey ?? meter.key;
    const display = meter.display?.trim();
    if (display && display !== meter.key && display !== name)
        return display;
    return humanizeMeasureKey(name);
}
/**
 * The secondary breakdown sentence rendered UNDER the meter rows — the
 * measures that rolled up into them, e.g. `"OCR pages 2 · Pages 2"`.
 *
 * Returns null when there is nothing to break down, so a caller can inline it.
 */
export function formatMeasureBreakdown(measures) {
    if (measures.length === 0)
        return null;
    return measures
        .map((m) => `${m.label} ${m.used.toLocaleString()}`)
        .join(" · ");
}

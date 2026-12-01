/**
 * Humanize a builder-authored measure / meter key into a UI label:
 * `"ocr_pages"` → `"OCR pages"`, `"pages"` → `"Pages"`, `"gpu_seconds"` →
 * `"GPU seconds"`. Sentence case with acronyms preserved.
 *
 * This is the FALLBACK only — a served meter's `display` always wins. It
 * exists so a measure the product meters but does not publish in its meter
 * catalog reads as English rather than as a database column.
 */
export declare function humanizeMeasureKey(key: string): string;
/** The naming fields of a meter: its IDENTITY `key` (the stable key every
 *  usage row / limit / dimension is stored under), the author's CURRENT name
 *  `displayKey` (present only after a rename), and the declared `display`. */
export interface MeterNaming {
    key: string;
    displayKey?: string;
    display?: string | null;
}
/**
 * The UI label for a meter. A declared `display` wins; a display that is just
 * a raw key (a catalog row with no authored display falls back to one) is
 * humanized from the CURRENT name — `displayKey ?? key` — so a renamed meter
 * (`fs.meter("api_calls", { id: "requests" })`) never resurfaces its identity
 * or an old name. Its history stays keyed by the identity.
 */
export declare function meterLabel(meter: MeterNaming): string;
/**
 * The secondary breakdown sentence rendered UNDER the meter rows — the
 * measures that rolled up into them, e.g. `"OCR pages 2 · Pages 2"`.
 *
 * Returns null when there is nothing to break down, so a caller can inline it.
 */
export declare function formatMeasureBreakdown(measures: readonly {
    label: string;
    used: number;
}[]): string | null;

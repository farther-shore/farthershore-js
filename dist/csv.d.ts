import type { UsageEvent } from "./types.js";
/** The CSV columns the usage export emits — mirrors the {@link UsageEvent}
 *  shape the SSR portal / dev-portal-template exported. `requests` is the native
 *  meter. `tokens` sums the canonical `tokens`, `input_tokens`, and
 *  `output_tokens` dimensions (blank when all three are absent or null). */
export declare const USAGE_CSV_HEADER = "timestamp,operation,status,status_code,requests,tokens,latency_ms";
/**
 * Escapes one value for a CSV cell, guarding against spreadsheet formula
 * injection.
 *
 * Only primitive scalars carry meaning in a CSV cell; objects coerce to a
 * misleading `[object Object]`, so non-primitives (and null/undefined) render as
 * an empty cell.
 *
 * Formula injection (OWASP): a value that starts with a formula trigger
 * (`= + - @`, a tab, or a CR) is neutralized by prefixing a single apostrophe
 * `'`, so a spreadsheet shows `'=cmd` as the literal text `=cmd` and never
 * evaluates it. Quote-wrapping alone is not enough (Excel and Sheets still
 * evaluate a quoted `"=cmd"` cell), so the apostrophe is the actual guard.
 *
 * Quoting: a value containing a comma, a quote, or a newline, or one that was
 * neutralized, is wrapped in double quotes with embedded quotes doubled.
 *
 * @param value - The cell value. Strings, numbers, and booleans are written;
 *   anything else becomes an empty cell.
 * @returns The escaped cell text, ready to join with commas.
 * @category Usage
 */
export declare function escapeCsvCell(value: unknown): string;
/**
 * Converts usage events to a CSV string: a header line plus one row per event,
 * with every cell escaped by {@link escapeCsvCell}.
 *
 * The columns are {@link USAGE_CSV_HEADER}. This only builds the string; pass
 * it to {@link downloadCsv} to save it in the browser.
 *
 * @param events - The usage events to export.
 * @returns The CSV text, or just the header line when `events` is empty.
 * @category Usage
 */
export declare function usageToCsv(events: UsageEvent[]): string;
/**
 * Builds a CSV string from a header and rows of raw values, escaping every cell
 * (including the header) with {@link escapeCsvCell}. The general-purpose
 * counterpart to {@link usageToCsv}, for exports with your own columns.
 *
 * @param header - The column names.
 * @param rows - One array of cell values per row, in column order.
 * @returns The CSV text, lines joined with `\n`.
 * @category Usage
 */
export declare function rowsToCsv(header: string[], rows: unknown[][]): string;
/**
 * Starts a browser download of a CSV string as a file. Does nothing outside the
 * browser, so it is safe to call during server rendering.
 *
 * @param csv - The CSV text, e.g. from {@link usageToCsv} or {@link rowsToCsv}.
 * @param filename - The name to save the file as, e.g. `"usage.csv"`.
 * @category Usage
 */
export declare function downloadCsv(csv: string, filename: string): void;

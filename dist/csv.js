// W8.6a — usage CSV export, shared by the SDK and any host frontend. A verbatim
// port of the dev-portal-template `csv-export.ts`, including the spreadsheet
// FORMULA-INJECTION GUARD: a value leading with one of `= + - @`, a TAB, or a CR
// is quote-wrapped so Excel/Sheets treat it as text rather than evaluating it as
// a formula. Pure string builders — no DOM (a host wraps `usageToCsv` with a
// Blob download). The single shared `escapeCsvCell` replaces the per-app copies.
/** The CSV columns the usage export emits — mirrors the {@link UsageEvent}
 *  shape the SSR portal / dev-portal-template exported. `requests` is the native
 *  meter. `tokens` sums the canonical `tokens`, `input_tokens`, and
 *  `output_tokens` dimensions (blank when all three are absent or null). */
export const USAGE_CSV_HEADER = "timestamp,operation,status,status_code,requests,tokens,latency_ms";
/** A cell that LEADS with one of these is a formula-injection risk in
 *  Excel/Sheets (`=`, `+`, `-`, `@` formulas; a leading TAB/CR can also start an
 *  evaluated cell). OWASP: quote-wrapping ALONE does not neutralize it — Excel
 *  still evaluates a quoted `=…` cell — so we PREFIX a neutralizer apostrophe. */
const FORMULA_TRIGGER = /^[=+\-@\t\r]/;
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
export function escapeCsvCell(value) {
    const raw = value == null
        ? ""
        : typeof value === "string"
            ? value
            : typeof value === "number" || typeof value === "boolean"
                ? String(value)
                : "";
    // Neutralize a leading formula trigger BEFORE any quoting decision. The
    // apostrophe is the guard; we also quote-wrap a neutralized cell so the output
    // is unambiguous (`=cmd` → `"'=cmd"`).
    const neutralized = FORMULA_TRIGGER.test(raw);
    const str = neutralized ? `'${raw}` : raw;
    if (neutralized ||
        str.includes(",") ||
        str.includes('"') ||
        str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}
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
export function usageToCsv(events) {
    const rows = events.map((e) => {
        const tokenValues = [
            e.dimensions.tokens,
            e.dimensions.input_tokens,
            e.dimensions.output_tokens,
        ].filter((value) => value != null);
        return [
            escapeCsvCell(e.timestamp),
            escapeCsvCell(e.operation),
            escapeCsvCell(e.status),
            escapeCsvCell(e.statusCode),
            escapeCsvCell(e.dimensions.requests),
            escapeCsvCell(tokenValues.length
                ? tokenValues.reduce((sum, value) => sum + value, 0)
                : null),
            escapeCsvCell(e.latencyMs),
        ].join(",");
    });
    return [USAGE_CSV_HEADER, ...rows].join("\n");
}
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
export function rowsToCsv(header, rows) {
    const head = header.map(escapeCsvCell).join(",");
    const body = rows.map((r) => r.map(escapeCsvCell).join(","));
    return [head, ...body].join("\n");
}
/**
 * Starts a browser download of a CSV string as a file. Does nothing outside the
 * browser, so it is safe to call during server rendering.
 *
 * @param csv - The CSV text, e.g. from {@link usageToCsv} or {@link rowsToCsv}.
 * @param filename - The name to save the file as, e.g. `"usage.csv"`.
 * @category Usage
 */
export function downloadCsv(csv, filename) {
    if (typeof document === "undefined" || typeof URL === "undefined")
        return;
    // Some embedded views have no object URLs (or refuse them): nothing is
    // downloaded, and the click that asked for it does not throw.
    if (typeof URL.createObjectURL !== "function")
        return;
    let url;
    try {
        url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    }
    catch {
        return;
    }
    try {
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.click();
    }
    finally {
        try {
            URL.revokeObjectURL(url);
        }
        catch {
            // Nothing to release.
        }
    }
}

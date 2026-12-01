// Copy text to the clipboard from a click handler. Lightweight on purpose
// (docs-chrome imports nothing heavy): the async Clipboard API when the page
// has it, else a throwaway <textarea> and `document.execCommand("copy")` for
// older browsers and insecure origins.
/**
 * Copies `text` to the clipboard from a click handler. It uses the Clipboard
 * API when the page has it, and otherwise falls back to a selection copy.
 *
 * @param text The text to copy.
 * @returns `true` when the browser accepted the copy, `false` when no copy
 *   path worked, so you can say so instead of claiming success.
 * @example
 * ```ts
 * import { copyToClipboard } from "@farthershore/farthershore-js/components/docs-chrome";
 *
 * const copied = await copyToClipboard("https://api.example.com/v1/items");
 * ```
 * @category Docs
 */
export async function copyToClipboard(text) {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        }
        catch {
            // Denied (permissions, an unfocused document): try the fallback.
        }
    }
    return copyWithSelection(text);
}
function copyWithSelection(text) {
    if (typeof document === "undefined" || !document.body)
        return false;
    const previousFocus = document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.setAttribute("aria-hidden", "true");
    area.setAttribute("tabindex", "-1");
    document.body.appendChild(area);
    let copied = false;
    try {
        // Added, selected, copied and removed in one task: it never paints, and
        // preventScroll keeps the page where it is.
        area.focus({ preventScroll: true });
        area.setSelectionRange(0, text.length);
        copied =
            typeof document.execCommand === "function" &&
                document.execCommand("copy");
    }
    catch {
        copied = false;
    }
    finally {
        area.remove();
        previousFocus?.focus({ preventScroll: true });
    }
    return copied;
}

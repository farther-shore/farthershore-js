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
export declare function copyToClipboard(text: string): Promise<boolean>;

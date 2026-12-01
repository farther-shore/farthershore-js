/** A 64×64 letter-avatar data URI for the product — its initial on the host
 *  CSS's brand color. Returns null when the name is empty, there is no
 *  document (SSR), or the host CSS defines no `--fs-color-brand`. */
export declare function businessMonogramDataUri(doc: Document, name: string): string | null;
/** Point the document favicon at the business's mark — the uploaded icon when
 *  set, otherwise the generated default (see businessMonogramDataUri). The
 *  default only ever replaces a placeholder (a missing link, the template's
 *  `data:,`, or a previous default — tagged `data-fs-default-icon`), so a
 *  custom build shipping its own favicon file is never clobbered. Exported
 *  for tests. */
export declare function applyBusinessFavicon(doc: Document, business: {
    iconUrl: string | null;
    name: string;
}): void;

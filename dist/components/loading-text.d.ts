/**
 * INTERNAL: the text a loading status region speaks (WCAG 4.1.3).
 *
 * It renders empty and fills in once the region is on the page: a screen
 * reader announces a change to a live region, and often skips text the
 * region mounts with. The region around it must not be `aria-busy`, which
 * lets assistive technology hold its updates back.
 */
export declare function LoadingText({ children }: {
    children: string;
}): import("react").JSX.Element;

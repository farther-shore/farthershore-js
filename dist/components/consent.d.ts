export type AnalyticsConsent = "accepted" | "declined" | null;
/** Gate optional analytics on an explicit accepted choice. GPC overrides acceptance. */
export declare function useAnalyticsConsent(): readonly [
    AnalyticsConsent,
    (choice: AnalyticsConsent) => void
];
export interface FsConsentBannerProps {
    className?: string;
}
/** Optional first-party analytics choice. Include once; never loads trackers itself. */
export declare function FsConsentBanner({ className }?: FsConsentBannerProps): import("react").JSX.Element;

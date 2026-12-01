import { type AnchorHTMLAttributes, type ComponentType } from "react";
export type DocsLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
};
export type DocsLinkComponent = ComponentType<DocsLinkProps>;
export type DocsNavigate = (to: string, opts?: {
    replace?: boolean;
}) => void;
export declare const DefaultDocsLink: DocsLinkComponent;
export declare const defaultDocsNavigate: DocsNavigate;
export declare const DocsNavProvider: import("react").Provider<{
    Link: DocsLinkComponent;
    navigate: DocsNavigate;
}>;
export declare function useDocsNav(): {
    Link: DocsLinkComponent;
    navigate: DocsNavigate;
};

import { type DependencyGraph } from "./dependency-graph.js";
export interface SourceFile {
    readonly path: string;
    readonly text: string;
}
/** A file the scan could not read completely. */
interface IncompleteScan {
    readonly path: string;
    /** Why, finishing the sentence "<file> …" (no full stop). */
    readonly reason: string;
    /** What the builder can do about it, as a sentence. */
    readonly fix: string;
}
export interface SourceScan {
    /** Node ids the source provides, sorted. */
    readonly provided: readonly string[];
    /** For each provided node, the first place that provided it. */
    readonly evidence: Readonly<Record<string, string>>;
    /** The conditions of the graph's rules that the source meets, sorted: a
     *  `part` it writes (`"ApiKeys.RevokeButton"`,
     *  `"ApiKeys.RotateButton[confirm]"`), a part it leaves with the default
     *  content a rule names (`"default:ApiKeys.Row"`), and a node it has without providing
     *  it, because it names one of the node's `holders` with the content
     *  replaced (`"node:team-member-list"`). Hand it to `evaluateDependencies`
     *  beside `provided`. */
    readonly written: readonly string[];
    /** The files the scan could NOT read completely, in the order given: what
     *  they provide and which rules they bring in is unknown. Not empty means
     *  the frontend was not checked: refuse it, never pass it. */
    readonly incomplete: readonly IncompleteScan[];
}
/**
 * The dependency-graph nodes the given source files provide.
 *
 * ```ts
 * scanFrontendSource(dependencyGraph, [
 *   { path: "src/pages/keys.tsx", text: "<ApiKeys.Row />" },
 * ]).provided; // ["key-list", "key-revoke", …]
 * ```
 *
 * Check `incomplete` before you trust the rest: a file listed there could
 * not be read to its end, so what it provides and requires is unknown.
 */
export declare function scanFrontendSource(graph: DependencyGraph, files: Iterable<SourceFile>): SourceScan;
export {};

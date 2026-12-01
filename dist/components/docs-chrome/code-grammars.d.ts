import type { DynamicImportLanguageRegistration } from "shiki/core";
import type { CodeLanguageInfo } from "./code-language.js";
/** A grammar the highlighter may load, with the import that loads it. */
export type CodeGrammar = CodeLanguageInfo & {
    readonly name: string;
    readonly import: DynamicImportLanguageRegistration;
};
export declare const CODE_GRAMMARS: ReadonlyArray<CodeGrammar>;
/** Grammars deliberately not shipped. */
export declare const EXCLUDED_CODE_GRAMMARS: ReadonlyArray<string>;

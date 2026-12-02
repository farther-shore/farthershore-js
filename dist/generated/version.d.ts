/** The request layer's version annotation, header name and version as ONE
 *  literal, so a built bundle always shows this SDK's version exactly where
 *  its request layer is — whatever chunk a bundler puts it in. Publishing
 *  reads it (apps/build-runner/frontend-sign-in-check.mjs); never spell the
 *  header name as its own literal anywhere in the SDK. */
export declare const SDK_VERSION_ANNOTATION = "x-fs-sdk-version=0.54.0";
/** This SDK's published version (from package.json). */
export declare const SDK_VERSION: string;
/** Compat fingerprint over the canonical `@farthershore/contracts` DTO set. */
export declare const CONTRACTS_FP = "94e0642e20fb1c7f";

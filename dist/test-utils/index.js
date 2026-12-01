// @farthershore/farthershore-js/test-utils — testing helpers for host apps
// building against the Frontend SDK: a fully-typed mock client, a one-line
// provider wrapper, and typed-error builders.
//
//   import {
//     createMockFartherShoreClient,
//     FartherShoreTestProvider,
//     mockRateLimited,
//   } from "@farthershore/farthershore-js/test-utils";
//
// CONTRACTS-FREE (this subpath ships in dist — see mock-client.ts header).
export { createMockFartherShoreClient, deepMergeClient, } from "./mock-client.js";
export { FartherShoreTestProvider, } from "./test-provider.js";
export { mockLimitExceeded, mockRateLimited, mockApiError, } from "./error-builders.js";
// Required-surface checks (FAR-1913).
export { expectRequiredSurfaces, getRequiredSurfaceReport, } from "./required-surfaces.js";
// Dependency-graph checks over a rendered page.
export { collectProvidedNodes, expectDependenciesSatisfied, getDependencyReport, } from "./dependencies.js";

// @farthershore/farthershore-js/components/docs-chrome — the shared docs
// chrome primitives used by BOTH docs renderers (the dashboard platform-docs
// renderer and the SDK product-docs renderer). Lightweight by construction:
// pure language helpers, the multi-language context, and the two nav
// hooks — NO heavy data/auth/markdown deps — so a non-SDK host (the dashboard)
// can import the nav hooks without pulling the whole component kit.
//
/* ── Pure multi-language helpers (no React) ────────────────────────── */
export { classifyTabLanguage, codeBlockTab, codeGroupLanguages, codeTabKeyTarget, codeTabLanguage, isLangBlockVisible, joinLanguageLabels, pageLanguageCoverageGap, parseCodeBlockInfo, resolveActiveLanguage, selectCodeGroupTab, } from "./language.js";
/* ── Multi-language context, state, conditional block ────── */
export { DocsLanguageProvider, replaceLangInUrl, useDocsLanguage, useDocsLanguageState, } from "./language-context.js";
/* ── Code groups synced to the language + the page coverage line ───── */
export { coverageLineText, DocsLanguageCoverage, focusCodeTab, keepElementInPlace, LangBlock, useDocsCodeGroup, } from "./code-group.js";
/* ── Shared docs-nav hooks (extracted from the two renderers) ──────── */
export { __resetDocsNavOpenGroups, useHeadingSpy, useOpenGroups, } from "./nav-hooks.js";
/* ── Pure collection helpers (route-bearing multi-bundle axis) ─────── */
export { resolveActiveCollection } from "./collections.js";
/* ── Collection context, state, and the default (unstyled) selector ── */
export { DocsCollectionsProvider, DocsCollectionSelector, useDocsCollections, useDocsCollectionsState, } from "./collections-context.js";
/* ── Endpoint reference model (pure) + the method badge ────────────── */
export { DOCS_HTTP_METHODS, isHttpMethod, methodTone, normalizeHttpMethod, pathSegments, } from "./reference-model.js";
export { DocsMethodBadge } from "./method-badge.js";
/* ── Endpoint header bar (method, path, copy URL, actions) ─────────── */
export { copyToClipboard } from "./copy.js";
export { DOCS_COPY_FEEDBACK_MS, DocsEndpointBar, docsEndpointUrl, } from "./endpoint-bar.js";
/* ── Parameter list (name, type, required, description, nested) ────── */
export { DocsParamField, DocsParamList, docsParamId, docsSectionSlug, } from "./param-list.js";
/* ── Response panel (status tabs, example or description) ──────────── */
export { defaultResponseIndex, DocsResponsePanel, responseTone, } from "./response-panel.js";
/* ── Access and pricing card (plans, prices, facts) ────────────────── */
export { accessFacts, DOCS_ACCESS_FACT_ORDER, DOCS_CALLABLE_FROM_LABEL, DocsAccessPanel, } from "./access-panel.js";
/* ── OpenAPI operation → DocsEndpoint (pure) + shared OpenAPI helpers ─ */
export { isOpenApiReference, openApiOperationToEndpoint, openApiParameters, resolveOpenApiRequestBody, openApiRefName, openApiSchemaDescription, openApiSchemaLabel, resolveOpenApiSchema, } from "./openapi-endpoint.js";
/* ── Guide pieces: numbered steps and the page's meta chips ────────── */
export { DocsPageMeta, DocsStep, DocsSteps, docsNodeText } from "./steps.js";

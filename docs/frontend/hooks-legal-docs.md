# Legal, docs and docs chrome hooks

Canonical URL: https://docs.farthershore.com/frontend/hooks-legal-docs

> Collect analytics consent, load legal documents on demand and keep documentation navigation in sync with the current route.

These hooks import from `/components`, except the seven chrome hooks are also available through `/components/docs-chrome`. They have specialized return contracts; none should be treated as a generic `AsyncResult`.

## Optional analytics consent

Import `useAnalyticsConsent` and `FsConsentBanner` from
`@farthershore/farthershore-js/components`. `useAnalyticsConsent()` returns
`[choice, setChoice]`, where choice is `null` (no choice), `"accepted"`, or `"declined"`.
Start optional analytics only after acceptance and stop tracking when the choice
changes. Mount the optional `FsConsentBanner` to let visitors choose; it stores
their choice locally and does not load analytics. See the
[complete integration example](../reference/frontend-sdk.md#optional-analytics-consent)
and [hook declaration](https://docs.farthershore.com/sdks/farthershore-js/use-analytics-consent.md).

## Legal documents and acceptance

| Hook                                                                        | Input and result                                                                                                                                                |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`useLegalDocument(kind)`](https://docs.farthershore.com/sdks/farthershore-js/use-legal-document.md)        | `{ loading, url, effectiveDate, mdxSource, notPublished }`; unpublished/failed source is not an invented legal document.                                        |
| [`useLegalDocuments()`](https://docs.farthershore.com/sdks/farthershore-js/use-legal-documents.md)          | `PublishedLegalDocument[]`; only published documents, no loading/error field.                                                                                   |
| [`useLegalConsent()`](https://docs.farthershore.com/sdks/farthershore-js/use-legal-consent.md)              | `{ required, documents, accept(kinds), accepting }`; accept returns `Promise<void>` and can reject.                                                             |
| [`useLegalConsentWizard()`](https://docs.farthershore.com/sdks/farthershore-js/use-legal-consent-wizard.md) | Outstanding `steps`, `index`, `current`, `canAdvance`, `isLast`, `agreed`, `setAgreed`, `back`, `advance`, `submitting`, `error`, `direction`, `primaryAction`. |

The managed root already mounts its consent gate alongside application children whenever boot data is available under managed auth. There is no public root option to swap or disable that legal gate. Mounting another wizard inside ordinary root children adds a second consent UI; it does not replace the managed one. The wizard below demonstrates the low-level state contract for tests or an advanced shell that deliberately supplies the complete boot/auth/readiness/payment/consent composition. It is not a drop-in root replacement. For a supported custom surface under the ordinary root, use the read-only legal library variants below. Each acceptance uses the server-returned document version and contentHash. The wizard excludes accepted and `none` documents, requires agreement for `agree` steps, and batches acceptance at the end. Closing it records no partial acceptance. A publication change can fail the batch with 409; show the error and reload the current set. The wizard restarts when the outstanding document hashes change. Do not show accepted state from a local checkbox alone.

```tsx check
import {
  LegalDocument,
  useLegalConsentWizard,
} from "@farthershore/farthershore-js/components";

export function ConsentSteps() {
  const wizard = useLegalConsentWizard();
  if (!wizard.current) return null;
  const current = wizard.current;
  return (
    <section>
      <LegalDocument kind={current.kind} />
      {current.acceptanceMode === "agree" && (
        <label>
          <input
            type="checkbox"
            checked={wizard.agreed[current.kind] === true}
            onChange={(event) =>
              wizard.setAgreed(current.kind, event.target.checked)
            }
          />{" "}
          I agree
        </label>
      )}
      {wizard.error && <p role="alert">{wizard.error}</p>}
      <button
        disabled={wizard.index === 0 || wizard.submitting}
        onClick={wizard.back}
      >
        Back
      </button>
      <button
        disabled={!wizard.canAdvance || wizard.submitting}
        onClick={() => void wizard.advance()}
      >
        {wizard.primaryAction === "submit" ? "Accept" : "Continue"}
      </button>
    </section>
  );
}
```

## Lazy docs data

| Hook                                                                                                                | Contract                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| [`useBusinessDocs(docsBaseUrl, envName, apiHost = null, retryKey = null)`](https://docs.farthershore.com/sdks/farthershore-js/use-business-docs.md) | `{ loading, docs: BusinessDocsData \| null }`; index/reference data, not all page sources.                    |
| [`useBusinessDocsPageSource(docsBaseUrl, envName, slug)`](https://docs.farthershore.com/sdks/farthershore-js/use-business-docs-page-source.md)      | `{ loading, source: string \| null }`; null slug loads nothing; page source is loaded on demand.              |
| [`useBusinessDocsPage(input = {})`](https://docs.farthershore.com/sdks/farthershore-js/use-business-docs-page.md)                                   | `BusinessDocsPageResult`; full headless route/mode/index/reference/page orchestration used by `BusinessDocs`. |

Base URL/environment/host are resolved from bootstrap for managed docs. `retryKey` should change with navigation: an incomplete result retries once per new navigation rather than looping. Page-source null after load can mean failure/unavailable; these hooks do not supply a separate `error` field. Use explicit unavailable/retry presentation. `useBusinessDocsPage` returns the [documented result](https://docs.farthershore.com/generated/frontend-sdk/components.md); the host owns navigation, redirect, title and scroll effects. Standalone docs mode is public presentation, not a way to access protected subscriber data. `BusinessApiReference` requires a real OpenAPI `document`; it does not load one from an omitted prop.

## Interactive figures

`BusinessDocs` renders [visual code blocks](https://docs.farthershore.com/get-started/product-docs.md#add-an-interactive-diagram)
from the page source. To use a figure on its own, import `DocsFlow`, `DocsJourney`
or `DocsChart` from `@farthershore/farthershore-js/components/docs-visuals`.
Use the template's `.fs-docs-visual` styles in `src/styles/docs.css` or supply
your own. In a custom Markdown reader, pass the code block language and body to
`parseDocsVisual`. Render a non-null result with `DocsVisualView` and preserve
other blocks as code.

## Chrome state

| Hook                                                                                   | Inputs and responsibility                                                                                                        |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| [`useDocsLanguage()`](https://docs.farthershore.com/sdks/farthershore-js/use-docs-language.md)                         | Reads `DocsLanguageContextValue` from its context.                                                                               |
| [`useDocsLanguageState(options)`](https://docs.farthershore.com/sdks/farthershore-js/use-docs-language-state.md)       | `languages`, optional `defaultLanguage`, `scopeKey`, URL reflection callback; resolves and persists language choice.             |
| [`useDocsCollections()`](https://docs.farthershore.com/sdks/farthershore-js/use-docs-collections.md)                   | Reads `DocsCollectionsContextValue`.                                                                                             |
| [`useDocsCollectionsState(options)`](https://docs.farthershore.com/sdks/farthershore-js/use-docs-collections-state.md) | `collections`, optional defaultCollection/routeCollection/onSelect; route selects collection, callback performs host navigation. |
| [`useDocsCodeGroup(tabs)`](https://docs.farthershore.com/sdks/farthershore-js/use-docs-code-group.md)                  | `UseDocsCodeGroupResult`; resolves active tab against language context and local selection.                                      |
| [`useOpenGroups(activeGroupTitle)`](https://docs.farthershore.com/sdks/farthershore-js/use-open-groups.md)             | `UseOpenGroupsResult`; manages expanded sidebar groups.                                                                          |
| [`useHeadingSpy(headings, key)`](https://docs.farthershore.com/sdks/farthershore-js/use-heading-spy.md)                | Tuple `[activeHeadingId, setActiveHeadingId]`; observes h2 elements, cleans up on key/headings change.                           |

Language is a persisted presentation choice with a URL seed; collection is a route-bearing navigation axis. Do not model collection tabs as language tabs. Pair state hooks with the corresponding exported providers and stable content ids; use public keyboard/code-tab helpers rather than deep imports. Heading observation requires mounted DOM elements and browser APIs. The lightweight docs-chrome subpath avoids importing the entire rendered component family. See [exact chrome types](https://docs.farthershore.com/generated/frontend-sdk/components-docs-chrome.md).

## Complete headless and Tailwind variants

Mount this read-only legal library inside ordinary `FartherShoreRoot` children. The root continues to own required acceptance, boot, authentication and payment recovery; this surface lets customers revisit published documents. `LegalIndex` and `LegalDocument` are the managed counterparts. `useLegalDocuments` has no loading/error flags, so the separate business read keeps a failed metadata read from looking like an empty legal index.

The complete module exports two alternatives. Mount one: `HeadlessLegalLibrary` uses plain semantic HTML; `TailwindLegalLibrary` shares the same hooks and adds utility classes. The host must compile Tailwind utilities including arbitrary descendant variants; the SDK supplies no stylesheet. Neither variant mounts a managed data component or a second consent gate. Test failed metadata, no published documents and opening a published document; test required acceptance through the root's existing gate.

```tsx check
import { useBusiness } from "@farthershore/farthershore-js/react";
import { useLegalDocuments } from "@farthershore/farthershore-js/components";

function LegalLibraryView({ className }: { className?: string }) {
  const business = useBusiness();
  const documents = useLegalDocuments();
  return (
    <section className={className} aria-label="Published legal documents">
      {business.isLoading ? (
        <p aria-busy="true">Loading documents…</p>
      ) : business.error ? (
        <>
          <p role="alert">Documents unavailable.</p>
          <button onClick={() => void business.refetch()}>
            Retry documents
          </button>
        </>
      ) : !business.data ? (
        <p>Documents unavailable.</p>
      ) : documents.length ? (
        <ul>
          {documents.map((document) => (
            <li key={document.kind}>
              <a href={document.url} target="_blank" rel="noreferrer">
                {document.title}
              </a>
              {document.effectiveDate && (
                <p>Effective {document.effectiveDate}</p>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p>No published documents returned.</p>
      )}
    </section>
  );
}
export function HeadlessLegalLibrary() {
  return <LegalLibraryView />;
}
export function TailwindLegalLibrary() {
  return (
    <LegalLibraryView className="rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm [&_button]:rounded-md [&_button]:border [&_button]:px-3 [&_button]:py-2 [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-blue-600 [&_p]:my-3 [&_ul]:space-y-2 [&_a]:text-blue-700 [&_a]:underline" />
  );
}
```

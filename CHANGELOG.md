# Changelog

All notable changes to `@farthershore/farthershore-js` are documented here.
This project adheres to Semantic Versioning (pre-1.0: minors may break).

## [Unreleased]

## [0.60.2] - 2026-12-29

- Public pages appear sooner. A visitor with no session is signed out from the first render on a hosted portal, instead of after the sign-in client loads, and that client is no longer downloaded for them. Signed-in customers, and anyone returning from sign-in, are unaffected.
- `FsUserButton` renders nothing for a signed-out visitor.

## [0.60.1] - 2026-12-29

- README and styling guide: the default stylesheet is two files, and `components.css` needs `tokens.css`. No code change.

## [0.60.0] - 2026-12-29

- Breaking: `offerFingerprint` is required when a customer chooses a plan: in `plans.subscribe()`, `billing.changePlan()` and `useBilling().changePlan`, and in `plans.startOnboarding()` when you name a plan. Pass the value shown with the offer, from `getPlanOffers()` or the plan's `offerFingerprint`. Requires the matching platform release, which refuses a plan choice without it.
- `FartherShorePlanOfferChangedError` also covers a change in usage rates, not only in the recurring fee.
- `SubscriberContext` carries `renewalPlan` when the terms at its next renewal differ from today's.
- Docs code blocks highlight more languages, including Go templates, HEEx, jq, D2, ReScript and Slim, and accept `sv` for SystemVerilog.

## [0.59.0] - 2026-12-23

- Billing and security email is now always sent. The email preferences component and flow show those categories as on, with the reason, and offer no way to turn them off. Categories carry a `required` reason, and `copy.alwaysSent` sets the words before it.
- Breaking: organizations can no longer require role and component-access changes to go through a change proposal. The team and component-access screens no longer show the "change proposal" message, the component access flow no longer has the `governed` error code (a refused save is `save_failed`), and the mock team state drops `mandatoryChangeControl`.
- Members can ask for a permission wherever one is missing. `AccessDenied` and a denied `PermissionGate` now send the request themselves and show "Request sent" while it is open, also after a reload. If the last request was denied, they say so and offer to ask again. Pass `onRequestAccess={null}` to `AccessDenied` for no button, or a function to handle it yourself. A disabled `PermissionGate` shows the button beside the disabled content.
- New `RequestAccessButton` component and `usePermissionRequest` hook: ask for one permission from anywhere, such as beside a disabled control or after a refused action.
- `rbac.accessRequests.mine()` returns the signed-in member's own requests and the permissions they may ask for. Any member can call it; the full list still needs permission to manage roles.
- `FsRequestAccess` works for members who cannot manage roles. It used to fail to load for them.
- The access request inbox shows the name and email of the member who asked, instead of their id. Requests in the flow carry `requesterLabel` and `requesterEmail`.
- Asking again for a permission that is already requested updates the note.
- Mock mode remembers the access requests you create, approve and deny.

## [0.58.0] - 2026-12-22

- Managed docs now render interactive flows, walkthroughs and bar charts from JSON code blocks. Agents can read the same data in published Markdown.
- Import `DocsFlow`, `DocsJourney`, `DocsChart` and `parseDocsVisual` from `@farthershore/farthershore-js/components/docs-visuals` for custom pages.

## [0.57.0] - 2026-12-18

- `FsUsageLimits` and the usage-limits flow now accept a spend limit on the whole organization, as well as on one member or service account.

## [0.56.0] - 2026-12-16

- Components share matching reads, refresh affected data after writes, and discard pending results when accounts change. Explicit refetches always request fresh data.
- Aborting one caller's `signal` no longer cancels a read that other components share.
- Permission checks keep their last answer while permissions refresh, so gated screens stay mounted.
- When a different account signs in behind a token provider, call `invalidate({ accountChanged: true })`. It forgets the last account's workspace choice and one-time key, and discards its pending results.
- Renewing the same person's session token keeps a one-time key on screen.

## [0.55.2] - 2026-12-14

- Clearer reference comments and examples for sign-in, data fetching, limit prompts and code group tabs. Behavior is unchanged.

## [0.55.1] - 2026-12-13

- The 1-day, 7-day and 30-day usage ranges now cover exact elapsed durations across daylight saving time changes.

## [0.55.0] - 2026-12-11

- Usage snapshots now expose `itemsScope: "metered"` when recent events cover only requests that count toward usage.
- If sign-out fails after profile removal, the message now explains that remaining analytics records are scheduled for deletion.

## [0.54.1] - 2026-12-04

### Fixed

- A malformed permission token now means nothing: a requirement such as `a:` (empty verb), `*:read` (starred subject) or the empty string is denied, and a malformed or non-string grant satisfies nothing. The same rule now holds in every SDK.

## [0.54.0] - 2026-12-01

- Loading sections are no longer marked busy while they load, so their loading text is announced; the team roster included.
- A late answer (a save, removal or reload that finishes after the customer moved on) never moves focus away from where the customer now is, and checks its component is still mounted first. A confirmed removal leaves a customer who moved on where they are.
- Role editor: the role key's hint and error name every rule the key must meet; a draft's problem is identified on its field and announced; an editor arranged without `SaveHint` no longer describes a hint that is not there.
- A disabled `PermissionGate` is inert, with its reason outside the disabled content. `ResourcesPanel` without its provider throws a typed configuration error.
- Range and decision filters are toggle buttons with a pressed state; the team load error alert sits inside its cell.

## [0.53.0] - 2026-12-01

- Keyboard focus survives every inline confirm step (WCAG 2.4.3). Revoke and Rotate on keys and service accounts, Remove on members and usage limits, and Delete on roles now put focus on the confirm question when it opens, back on the button that opened it on Cancel, and on the row (or the next row, or the list's heading once the row is gone) when the action is done. An action that succeeded is announced in a polite status region beside the panel (one that failed, or that ended because access was withdrawn or the organization changed, is not): a `<span class="fs-sr-only" role="status" data-fs-confirm-status>` your stylesheet hides visually through `fs-sr-only`. A rotate lands on the new secret's Copy button, so the secret itself is not read aloud. New copy strings: `keyRevoked`, `keyRotated`, `serviceAccountRevoked`, `serviceAccountRotated` (API keys), `memberRemoved` (member roles), `roleDeleted` (access control) and `limitRemoved` (usage limits).
- The cancel dialog keeps focus inside once the cancel is done: on its Close button, or on the dialog itself when it has none. The result is announced from a status region inside the dialog, however the dialog is composed.
- **Markup:** the organization switcher is a disclosure: the trigger keeps `aria-expanded` and drops `aria-haspopup`; `OrgSwitch.Options` is a `role="group"` named by `copy.listLabel`; each `OrgSwitch.Option` is a plain button marked `aria-current="true"` for the current organization instead of `role="option"` with `aria-selected`. Tab moves through the organizations. Selectors on `[role="listbox"]` or `[role="option"]` need updating.
- Failed actions and copy results are announced: the plans, email preferences, billing and cancel errors carry `role="alert"`, their results `role="status"`, and a code sample's Copy button reports "Code copied" (or that copying failed) in a hidden status region. Closing the organization menu from inside it returns focus to its trigger.
- The sign-in provider runs with its usage telemetry off. The product docs sidebar writes its collapsed state to storage only when the reader toggles it, not on every page load.

## [0.52.0] - 2026-12-01

- Code in managed docs is now highlighted for every language the bundled highlighter knows (TypeScript, Python, Go, Rust, Kotlin, Swift, C#, Elixir, Zig and over two hundred more): fenced code blocks, code cards (`<CodeBlock>`, `<CodeGroup>`, request samples), response examples and API reference examples. A block's language is the first word of its fence (` ```ts `, ` ```c# `) or its tab's language; an unknown language, or one such as `text` or `output`, shows as plain text. Each token is a `<span>` with a class per kind that your stylesheet colours: `fs-docs-code-token-keyword`, `-string`, `-string-expression`, `-comment`, `-constant`, `-function`, `-parameter`, `-punctuation`, `-link`, `-inserted`, `-deleted` and `-changed`. The dev portal template colours each with the `--fs-docs-code-token-*` CSS variable of the same name (`color: var(--fs-docs-code-token-keyword)`); a token you do not colour keeps the block's text colour. The code shows at once and its colours arrive when the highlighter loads, without moving the layout. The highlighter loads only when a page shows code, each language on first use, and very large blocks (over 100 KB or 5,000 lines) stay plain. Copy buttons still copy the exact code. Grammars under a copyleft licence (Ada, AutoHotkey v2, gnuplot, nginx, Org and Racket) are not shipped, so those blocks show as plain text.
- Docs in any programming language: a code tab or request sample whose language is not one of the docs' declared languages now selects the closest declared one in the same family (a `ts` tab under a declared `node` language, `kt` under `kotlin`, `c#` under `csharp`), and a builder's own API sample is matched to a declared language by its language or its label. Undeclared docs behave as before.
- `DocsCodeTab` has an optional `syntax`: the language its code is highlighted as when the label and language do not name it. `openApiOperationToEndpoint` sets it to each `x-codeSamples` entry's `lang`, so a C# sample shown under a declared .NET language is still highlighted as C#.

## [0.51.1] - 2026-11-30

- The package is MIT licensed and ships its `LICENSE` file. No code change.

## [0.51.0] - 2026-11-29

- **Breaking:** `useOpenGroups()` returns `{ isGroupOpen, toggleGroup }` instead of `{ openGroups, toggleGroup }`. Docs nav groups now start expanded and the reader collapses them; a collapsed group stays collapsed across navigation and re-expands when the reader lands on one of its pages.

## [0.50.1] - 2026-11-28

- The persona sign-in hint names the CLI's new command, `farthershore personas login`.

## [0.50.0] - 2026-11-27

- **Breaking: resource calls moved to `/_fs/resources/*`.** `client.resources`, the resource hooks and `ResourcesPanel` now call `/_fs/resources/<name>` (and `/_fs/resources/<name>/<id>`) instead of `/resources/*`, so your own backend's `/resources/**` routes reach your backend. Earlier versions stop reaching resources after the platform release: update to this version and rebuild your frontend.

## [0.49.1] - 2026-11-27

- The cancel flow tells a free plan's customer that the plan ends now. `CancelData.hasBillingPeriod` is true only for a plan that charges and runs in billing periods; a free plan (which runs in monthly periods yet cancels at once) reads `false`, so the copy no longer promises access until a period end.

## [0.49.0] - 2026-11-27

- **Breaking: gateway deny codes renamed.** Refusal codes now name the outcome rather than a part of the platform. Statuses and `Retry-After` are unchanged. If you branch on `error.code`, update the names:
  - `resolver_rate_limited`, `resolver_unavailable` → `service_unavailable`
  - `credential_resolver_miss_rate_limited` → `authentication_rate_limited`
  - `credential_authority_pending` → `authentication_unavailable`
  - `limit_allocator_unavailable` → `usage_limits_unavailable`
  - `concurrency_coordinator_unavailable` → `concurrency_limits_unavailable`
  - `admission_descriptor_unavailable` → `pricing_unavailable`
  - `commercial_release_unprovable` → `pricing_release_unavailable`
  - `invalid_admission_knob` → `invalid_output_limit`
  - `admission_bound_exceeded` → `output_limit_unenforceable`
  - `CAPABILITY_NOT_COMPILED` → `route_pricing_not_released`
  - `unsupported_constraint_schema` → `plan_access_unavailable`
  - not in `FS_DENY_CODES`, but received as `error.code`: `edge_projection_unavailable` / `edge_projection_invalid` → `service_configuration_unavailable` / `service_configuration_invalid`; `usage_delivery_buffer_saturated` → `service_busy`; `usage_ingest_sequence_unavailable` → `usage_reporting_unavailable`; `served_identity_unsignable`, `usage_counts_unsignable` → `usage_receipt_unavailable`; `shard_policy_unavailable`, `shard_policy_invalid` → `usage_limits_configuration_unavailable` (now also a `FS_DENY_CODES` member); `circuit_open` → `backend_unavailable`; `connector_signer_unavailable`, `connector_access_credential_unavailable` → `backend_unreachable`; `resource_divert_*`, `resource_admission_*` → `resource_service_*`; `strict_spend_conflict` → `request_conflict`; `usage_allocation_rejected` → `usage_configuration_rejected`; `reservation_coordinator_unavailable` → `outstanding_operation_limits_unavailable`.
- **Breaking: `FS_DENY_CODES` keys removed** with the rename: `resolver_rate_limited`, `resolver_unavailable`, `credential_resolver_miss_rate_limited`, `credential_authority_pending`, `limit_allocator_unavailable`, `concurrency_coordinator_unavailable`, `admission_descriptor_unavailable`, `commercial_release_unprovable`, `invalid_admission_knob`, `admission_bound_exceeded`, `CAPABILITY_NOT_COMPILED` and `unsupported_constraint_schema`. The new names above replace them.
- **Breaking: `FsDenyEnvelope.blockingConstraintId` removed.** A limit deny's `_fs` envelope no longer names the platform rule that refused the request. Nothing in the SDK read it; use `limitClass`, `metric` and `decisionId`.
- **Update this SDK when the platform starts sending the new codes.** A frontend on an earlier version does not recognise them, so until it updates it loses two things for these 503s: the one transparent resend of a write after the cold-start refusal (it matched `edge_projection_unavailable` only), and the typed `FartherShoreRateLimitedError` for the retryable ones (they surface as a plain `FartherShoreApiError` with the same status, code and `Retry-After`). The refusals themselves are unchanged. This version resends after either spelling, `service_configuration_unavailable` or `edge_projection_unavailable`, so it can ship before or after the platform change.

## [0.48.0] - 2026-11-26

- A plan change that waits for the end of the current period now reads as scheduled, not done.
  - The plans flow's outcome is `scheduled`, with `effectiveAt`, on the checkout, change-plan and onboarding paths.
  - `ChangeButton` and `UpgradePrompt` (button form) call the new `onScheduled(plan, effectiveAt)` instead of `onChanged`, which still fires only for a change that completed in place. `CheckoutButton` calls `onScheduled(plan, effectiveAt)` and `StartButton` calls `onScheduled(effectiveAt)` instead of `onActivated`.
  - `plans.subscribe()` and `plans.startOnboarding()` return the pending move as `scheduledTransition`.
- Breaking for exhaustive switches: `PlansOutcome.kind` gains `"scheduled"`.

## [0.47.3] - 2026-11-26

- The docs sidebar lists sections only under the page being read. A page you leave folds its sections away, so the sidebar no longer collects expanded pages with a "Close" button under each.
- The package ships its own docs. `docs/llms.txt` indexes the frontend guides for exactly this version as Markdown, next to them in `docs/`, and `parts-contract.json` (every part, every flow action, what a customer app must include) is now in the tarball too. Point a coding agent at `node_modules/@farthershore/farthershore-js/docs/llms.txt` before it reads the online docs, which may describe a newer version.

## [0.47.2] - 2026-11-25

- Usage limits name a quantity the plan meters but does not name the way the usage rows do (`input_tokens` reads "Input tokens"), instead of showing its key. The name saves under the key like any other.

## [0.47.1] - 2026-11-25

- API keys no longer name a key's creator by a shortened identifier when that person is not on the customer's team (someone who has left, or the business's own staff minting a test key). `minterLabel` is `null` then, so "Added by" is not shown.
- Usage limits offer each quantity by its name ("Input tokens") in the hint, placeholder and suggestions, and a name typed or picked in any case is saved under its key; the field keeps the name if the save is refused. A name two quantities share is offered by each key instead, never guessed. A quantity the plan cannot limit now reads "Choose one of the quantities your plan can limit." A name equal to another quantity's key, or to the built-in `spend` cap, is offered by its own key too, and typing `spend` always means the monetary cap. The usage-limits snapshot gains `form.quantity`, the key the draft names (what a save sends); `draft.quantity` keeps what the customer entered.
- The bill preview's per-period breakdown is headed "Charges by period" (`billPreviewCopy.ratingWindows`), not "Rating windows".

## [0.47.0] - 2026-11-24

- Legal documents and docs pages no longer flash their raw markdown before the formatted page. The markdown renderer now starts loading as `Legal.Document` and `BusinessDocs` mount, alongside the content fetch; while it is still loading, a body renders an empty `.fs-docs-md-loading` placeholder instead of the source. The raw source in `.fs-docs-md-fallback` now appears only when the renderer cannot load at all.
- Plans carry `trialUsage` (`"capped"` or `"unlimited"`) when they have a trial. On a plan that charges for usage, an uncapped trial reads "14-day free trial with free usage" on plan cards (`presentPlanPrice().trialNote`, `plansCopy.trial(days, usage)`), and the purchase notices say how the trial treats usage. Core reports a capped trial with nothing included as `unlimited`, since it has nothing to cap.
- `EnvironmentBanner` parts: `Root`, `Name`, `Branch` and `DismissButton`. `FsEnvironmentBanner` is their default arrangement; the name and its icon now sit in one `.fs-environment-banner__name` element.
- `Trial` parts: `Root` (carries `data-days-left` and `data-ends-today`), `Countdown` and `UpgradeButton`, with `copy` for every string. `TrialBanner` is their default arrangement and renders as before.
- `Profile` parts: who is signed in, to arrange yourself. `Profile.Root` with no children shows `Avatar` (picture, or initials), `Name`, `Email`, `Workspace` and `SignOutButton`; each part renders nothing when it has nothing to show, and none shows a platform identifier. `SignOutButton` is disabled and carries `data-pending` while signing out, signs out once however often it is clicked, and comes back after a failed sign-out. `Avatar` names its picture after the customer; pass `decorative` when the name sits right beside it (the default arrangement does).
- `AccessDenial` parts (`Title`, `Body`, `Permission`, `Actions`, `RequestButton`, `Sent`, `Error`), with replaceable copy; a request is sent once however often it is pressed, and `Actions` leaves no empty box once it went through. `AccessDenied` is now their default arrangement, so the notice now carries `data-slot`s.
- `RateLimit` parts (`Title`, `Remaining`, `Empty`, `Warning`, `Rules`, `Rule`) and `ResourceLimits` parts (`Title`, `Loading`, `Error`, `List`, `Row`, `Label`, `Value`, `Bar`). `RateLimitDisplay` and `ResourceLimitUsageCard` are now their default arrangements. Before the first call, the rate limit reads "Your remaining requests show here after your next API call." (was "No recent API activity…").
- `OrgSwitch` parts: switching organizations, to arrange yourself. `OrgSwitch.Root` with no children shows `Trigger` (with `Avatar`, `Name` and `Chevron`) and `Menu` (`Options`, one `Option` per organization with `Avatar`, `Name`, `Detail` and `Check`). `Avatar`, `Name`, `Detail` and `Check` show the organization of the `Option` they sit in, or the current one outside it. `OrgSwitcher` is now their default arrangement. **Class hooks renamed** from `app-orgswitch*` to `fs-org-switch*`; update any styles that target them.
- `SubscriberStatus` parts: the plan and where the subscription stands. `SubscriberStatus.Root` with no children shows `Plan`, `Status` (a tag carrying `data-tone`: `ok`, `info`, `warn` or `muted`) and `Detail`; `Promo` shows an active promotion. Follows the `subscriber_status` access policy, like `FsSubscriberStatus`. Its ref reaches the root element on React 18 and 19. `Notice` titles a scheduled change with its status; `Plan form="label"` reads "Pro plan"; `Root` takes `failed` beside `loading`, and either can be `null` to show nothing. `useSubscriberStatusPresentation()` returns what the parts show, to decide what to arrange around them. `FsSubscriberStatus` is now three arrangements of these parts, with the same variants.
- `trial_allowance_exhausted` (402) is a known deny code and classifies as `spend`: a trial's included usage is used up and priced routes refuse until the paid plan starts.
- Plan cards read one fact per line. A pricing family with several rates was one comma-joined sentence; each rate is now its own line, a per-million rate pluralises a multi-word measure ("output tokens"), and the variant a rate applies to is set apart: "$15.00 per million output tokens (accurate)". A plan whose usage is all free says "No usage charges" once, in place of one "Included at no charge" line per family; a plan with both priced and free usage ends its rates with "Other usage included at no charge".

## [0.46.0] - 2026-11-24

- A usage event carries `route`: the declared operation that served the request, as its method and path template (`POST /v1/documents/{id}/extract`). The managed usage table shows it in place of the concrete path, so one operation is one kind of row and no resource id is listed. `operation` (the concrete path) is unchanged and stays in the CSV export. Events recorded before this release have no `route` and show `operation` as before.
- A failed row in the managed usage table shows its status code ("error 403"), so a refused permission no longer looks like an outage.
- Currency balances round for reading. A plan whose usage unit is declared as a currency printed every digit held for a balance or running total ("$24.9835195 remaining"); they now show cents, or six digits below a cent, like the built-in dollar unit. Credit counts stay exact.

## [0.45.2] - 2026-11-24

- "Upgrade" on the billing page follows the checkout link. Starting checkout used to refresh every mounted read before returning the link; on the billing page that re-rendered the plan table and the redirect was dropped, so the button spun and stayed on the page. The refresh now happens only when a plan activates in place.

## [0.45.1] - 2026-11-23

- The package no longer ships source maps (`*.js.map`, `*.d.ts.map`). They pointed at `src/`, which is not published, so they could not map anything and only added about 2 MB to every install. The `.js` and `.d.ts` files are unchanged.
- Test-user sessions are opaque `fsps_` tokens. `auth.getSession()` takes a bearer session's owner from the seat the server returns (`member.userExternalId`), so a reload with the same test user keeps the saved workspace.

## [0.45.0] - 2026-11-21

### Changed — two more rules in the dependency graph

- A product with API keys now requires a way to create one (`key-create`,
  provided by `<ApiKeys.CreateButton />` or the default key manager), not only
  the list. A hand-written create control states it with
  `data-fs-satisfies="key-create"`.
- Access requests: a request form (`access-request-submit`, provided by
  `RequestAccess.SubmitButton`) requires the inbox that decides requests
  (`access-request-decide`, provided by `AccessRequests.ApproveButton`), and
  the inbox requires the members list, where an approved person can be
  removed. The default team page provides all three.

## [0.44.0] - 2026-11-21

### Added — the dependency graph a frontend must satisfy

- `dependencyGraph` in `/flows`: what a customer must be able to see or do,
  as nodes and rules. A product fact requires a node (metered usage requires
  a usage view; a paid plan requires the current plan, the billing records
  and a way to cancel; API keys require the key list; customer accounts
  require data export, data deletion and email preferences), and a node
  requires another (a create control requires its list, and a list requires
  its remove control, for API keys, service accounts, team invitations, team
  members, roles and usage limits).
- A button that asks first requires its confirm step, with a rule of the
  form `when: { part: "ApiKeys.RevokeButton" }` (`prop: "confirm"` for
  `<ApiKeys.RotateButton confirm>`): writing the button yourself without
  `<ApiKeys.RevokeConfirm />` leaves a customer on a step nothing shows. It
  covers revoking and rotating an API key, revoking a service account or an
  invitation, removing a member, deleting a role and `Cancel.Trigger`. A
  default arrangement carries both and passes.
- A button that makes a secret shown once requires the place that shows it
  (`key-reveal`, provided by `<ApiKeys.Reveal />`): `ApiKeys.CreateButton`,
  `ApiKeys.RotateButton`, `ApiKeys.ServiceAccountCreateButton` and
  `ApiKeys.ServiceAccountRotateButton`, with
  `part` rules. A new rule form, `when: { default: "ApiKeys.Row" }`, asks the
  same of a part written as a tag with its default content, which includes
  such a button unnamed: `ApiKeys.Row`, `ApiKeys.List`,
  `ApiKeys.ServiceAccountForm`, `ApiKeys.ServiceAccountActions`,
  `ApiKeys.ServiceAccount` and `ApiKeys.ServiceAccountsList`. A keys page
  that can create or rotate without `<ApiKeys.Reveal />` is refused: its
  customer would get a credential they can never copy. `<ApiKeysPanel />`
  carries its own.
- Approving a service-account request requires the list of service accounts
  (`service-account-list`, which requires a way to revoke one):
  `ApiKeys.ApproveButton` with a `part` rule, and `ApiKeys.Approval`,
  `ApiKeys.ApprovalsList` and `ApiKeys.Approvals` left without children with
  `default` rules. Approving can activate a service account, so customers
  need to see and revoke their service accounts. It does not by itself
  require `<ApiKeys.Reveal />`: a page that only approves permission changes
  makes no secret. The default account list includes a rotate button, which
  does.
- `evaluateDependencies(graph, { provided, written, facts })` and
  `formatDependencyReport(report)`: what is missing, why, and how to add it.
- `scanFrontendSource(graph, files)`: the nodes a frontend's source provides.
  A part counts wherever it is named in code, a default (`<ApiKeys.Row />`,
  `<ApiKeysPanel />`) only with no children and no `children` prop or
  `render` that drops its content, and your own element when
  `data-fs-satisfies="<node id>"` is an attribute of a JSX tag. Text inside a
  string, a template literal, a comment or JSX text is not code and counts
  for nothing. The result's `written` lists the rule conditions the source
  meets (the asking and secret-making buttons it writes, as
  `ApiKeys.RevokeButton`, and the defaults that include one, as
  `default:ApiKeys.Row`); pass it to `evaluateDependencies`.
- `collectProvidedNodes(container)`, `getDependencyReport(container, facts)`
  and `expectDependenciesSatisfied(container, facts)` in `/test-utils`: the
  same check over a rendered page, by `data-slot` (`dependencySlots(id)`) or
  the marker.
- `parts-contract.json` gains a top-level `dependencies` section (`nodes`,
  each with its `label`, `parts`, `defaults`, `slots` and `fix`, and `rules`).

### Added — granular plans, checkout and cancel

- `createPlansFlow` and `createCancelFlow` in `/flows` (with `plansActions`,
  `cancelActions`): the plan catalog, checkout, plan change, first-plan
  onboarding and cancelling, with no markup. Each action lists the notices it
  requires (`requires: ["purchase"]` / `["cancellation"]`), and the snapshot
  carries each notice's text.
- `usePlansFlow()` and `useCancelFlow()` in `/react`.
- `Plans.*` and `Cancel.*` parts in `/components` (`Plans.Root`, `.Offer`,
  `.Display`, `.Onboarding`, `.Grid`, `.Card`, `.CheckoutButton`,
  `.ChangeButton`, `.StartButton`, `.PurchaseNotice`, `.LimitCard`,
  `.ChoosePrompt`, …; `Cancel.Root`, `.Trigger`, `.Dialog`, `.Consequence`,
  `.ConfirmButton`, …), listed in `parts-contract.json`.
- Required notices travel with their action: a checkout, change or start
  button shows the plan's purchase terms beside itself unless a
  `Plans.PurchaseNotice` for that plan is placed under the root; only
  `purchaseNotice="shown-elsewhere"` drops them (reported as `opted-out` to
  the required-surface registry). `Cancel.ConfirmButton` does the same with
  `Cancel.Consequence` (`consequence="shown-elsewhere"`), and
  `Cancel.Trigger` registers the cancel entry.

### Changed

- `<PlansTable>`, `<PricingPlanCard>`, `<UpgradePrompt>`,
  `<FsChoosePlanPrompt>`, `<FsOnboardingPlanRail>` and
  `<CancelSubscription>` are arrangements of those parts. Markup and classes
  are unchanged; elements gain `data-slot` and `data-*` state attributes.
  `<UpgradePrompt>` and the rail's buttons say
  `purchaseNotice="shown-elsewhere"`, as they showed no purchase terms before.

### Removed

- `PlansTable`'s `renderRow`. A custom card is `<Plans.Root>` with
  `<Plans.Grid>{(offer) => …}</Plans.Grid>`.

### Added — granular API keys

- `@farthershore/farthershore-js/flows`: managed features as framework-free
  flows (a store plus typed actions). First flow: `createApiKeysFlow`, with
  its action list `apiKeysActions`.
- `useApiKeysFlow()` in `/react`: the personal API keys flow with no markup
  (keys, create, the one-time secret, rotate, revoke behind a confirm step,
  and `can` per action). Nothing is returned without access or a plan.
- `ApiKeys.*` parts in `/components` (`ApiKeys.Root`, `.List`, `.Row`,
  `.CreateButton`, `.Reveal`, …): arrange, drop or `render`-swap the pieces of
  the keys surface. Every part carries `data-slot="api-keys-<part>"` and its
  state as `data-*` attributes, listed in the checked-in `parts-contract.json`.
- `useFlow`, `useFlowAccess`, `useScopedFlow` in `/react` for building on a
  flow directly.

### Changed

- `<ApiKeysPanel>`'s personal section is now an arrangement of the `ApiKeys`
  parts. Its markup and classes are unchanged; elements gain `data-slot` and
  `data-*` state attributes. Only one key at a time can be in the "Revoke?"
  confirm step, and a second action is ignored while one is in flight.
- A key created, rotated or revoked through the flow also refreshes a mounted
  `useApiKeys()`, and the reverse.

### API keys part two: service accounts (FAR-1908)

- Added: the API keys flow, `useApiKeysFlow()` and the `ApiKeys` parts cover
  service accounts — list, create (`createServiceAccount`), change permissions
  (`updateServiceAccount`), rotate, revoke behind a confirm step — and the
  approval requests a member may decide (`approve`, `deny`), plus the
  approval notice (`ApiKeys.Notice`). New parts: `ApiKeys.ServiceAccounts`,
  `.ServiceAccountForm`, `.ServiceAccountsList`, `.ServiceAccount`,
  `.Approvals`, `.Approval`, `.ApproveButton`, `.DenyButton` and their pieces
  (see `parts-contract.json`).
- Added: `<ApiKeys.RotateButton confirm>` and `ApiKeys.RotateConfirm`
  (`rotateWithConfirm`, status `confirmingRotate`): rotate behind a confirm
  step. `data.allKeys` lists organization-owned keys too, and
  `<ApiKeys.List keys="all">` / `<ApiKeys.Empty keys="all">` show them.
  `ApiKeys.Root` takes `render` like every other part. `revealSource` says
  which action produced the one-time secret.
- Changed: `<ApiKeysPanel>`'s service-accounts section is now an arrangement
  of these parts. Its markup is unchanged except that the service-account
  revoke confirm group gains the `fs-svc-acct__confirm` class; elements gain
  `data-slot` and `data-*` state attributes.
- Removed: `FsApiKeysManager` and `FsApiKeysManagerProps`. Arrange the
  `ApiKeys` parts instead (the dev-portal template's keys page is such an
  arrangement), or use `<ApiKeysPanel>`. The template's page now confirms
  rotate and revoke with an inline confirm step instead of a browser
  `window.confirm` dialog.

### Added — granular team

- `createTeamFlow` (with `teamActions`) in `/flows` and `useTeamFlow()` in
  `/react`: the team surfaces with no markup — the roster and pending
  invitations, inviting, changing a member's team role and product roles,
  removing a member and revoking an invitation behind a confirm step, the
  team and product role definitions (create, edit, delete behind a confirm
  step), and accepting an invitation. What a member may do to each seat comes
  from the platform's answer for the viewer; `canManage` / `canRemove` only
  restrict it. The Owner role stays immutable.
- `Team.*` parts in `/components` (`Team.Root`, `.Page`, `.Members`,
  `.InviteForm`, `.MembersTable`, `.MemberRow`, `.Roles`, `.RoleCard`,
  `.Roster`, `.Invitation`, …), listed in `parts-contract.json` under `team`.
  `Team.InviteForm` always shows its collection notice and registers the
  `collection-notice:team-invite` required surface.

### Changed — team

- `<FsTeam>`, `<FsTeamMembersSection>`, `<FsTeamRolesSection>` and
  `<TeamPanel>` are now arrangements of the `Team` parts. Their markup and
  classes are unchanged; elements gain `data-slot` and `data-*` state
  attributes (and a part with no class of its own carries an empty `class`).
  `<FsTeam>` runs one team flow for both sections, so a change in either
  refreshes the other without the `refreshSignal` wiring.

### Added — granular usage and limits

- Flows in `/flows`: `createUsageFlow` (meter rows against the plan's quotas,
  exactness, the period, recent events with a time range and paging),
  `createUsageLimitsFlow` (the limit list and the create / edit form with its
  validation, saving and removing), `createBalanceFlow` and
  `createBillPreviewFlow`, with their action lists.
- Flow hooks in `/react`: `useUsageFlow()`, `useUsageLimitsFlow()`,
  `useBalanceFlow()`, `useBillPreviewFlow()`.
- Parts in `/components`: `Usage.*` (tops `Usage.Root` for the live card,
  `Usage.Summary`, `Usage.MeterRows`, `Usage.FundingRows` and `Usage.Events`
  over data you pass in), `UsageLimits.*`, `Balance.*` and `BillPreview.*`.
  Every part carries `data-slot="<feature>-<part>"` and its state as `data-*`
  attributes, listed in `parts-contract.json` (four new features: `usage`,
  `usage-limits`, `balance`, `bill-preview`).

### Changed — usage and limits

- `<UsageCard>`, `<FsUsageSummary>`, `<FsUsageEvents>`, `<MeterUsageRows>`,
  `<FundingAllowanceRows>`, `<FsUsageLimits>`, `<BalanceCard>`,
  `<BalanceView>`, `<BillPreviewCard>` and `<BillPreviewView>` are now
  arrangements of those parts. Markup and classes are unchanged; elements
  gain `data-slot` and `data-*` state attributes.
- **Breaking:** `UsageCard`'s `renderRow` prop is removed. Arrange the
  `Usage` parts and give `<Usage.Rows>` a function instead.
- `UsageTimeRange` is now declared in `/flows` (still exported from
  `/components`).

### Added — granular access management (FAR-1912)

- Flows in `/flows`, one per surface: `createAccessControlFlow` (roles),
  `createMemberRolesFlow` (roster), `createRequestAccessFlow`,
  `createAccessRequestsInboxFlow`, `createComponentAccessFlow` and
  `createAuditLogFlow`, each with its action list and one closed `status`.
  Inviting and accepting an invitation are the team flow's
  (`createTeamFlow`, `sections: "invites"` / `"invitation"`), the one flow
  for both.
- Their hooks in `/react`: `useAccessControlFlow`, `useMemberRolesFlow`,
  `useRequestAccessFlow`,
  `useAccessRequestsInboxFlow`, `useComponentAccessFlow`, `useAuditLogFlow`.
- Parts in `/components`: `AccessControl.*`, `MemberRoles.*`,
  `RequestAccess.*`, `AccessRequests.*`, `ComponentAccess.*` and
  `AuditLog.*`, listed in `parts-contract.json`. The invitations card is
  `Team.Invites*` and the accept page `Team.Invitation*`.

### Changed — access management

- `<FsAccessControl>`, `<FsRoleEditor>`, `<FsMemberRoles>`,
  `<FsInviteMembers>`, `<FsAcceptInvite>`, `<FsRequestAccess>`,
  `<FsAccessRequestsInbox>`, `<FsComponentAccessPanel>` and
  `<AuditLogTable>` are now arrangements of those parts (`<FsInviteMembers>`
  and `<FsAcceptInvite>` of `Team` parts). Their markup and
  classes are unchanged; elements gain `data-slot` and `data-*` state.
- Deleting a role and removing a member now ask inline ("Confirm" /
  "Cancel") instead of through the browser's `window.confirm` dialog.
- Each of these surfaces runs one action at a time; a second one started
  while another is in flight is ignored.
- The ungated access surfaces gained their own error boundary, so a render
  failure shows a contained notice instead of unmounting the page.

### Added — granular legal, account and billing summary

- `Legal.*` parts (`Legal.Root`, `.Footer`, `.SellerDetails`,
  `.DocumentLinks`, `.CookieNoticeLink`, `.AccessibilityLink`, `.ReportLink`,
  `.Document`, `.Index`, …) and `LegalConsent.*` parts for the consent flow.
  `<FsFooter>`, `<LegalDocument>`, `<LegalIndex>`, `<DocsLegal>` and
  `<LegalConsentGate>` are now arrangements of them; `useLegalConsent()` and
  `useLegalConsentWizard()` keep working.
- `Account.*` parts: `Account.DataExport`, `Account.Erasure` (its confirm step
  always shows), `Account.CancelEntry` and `Account.EmailPreferences`.
  `<FsCustomerDataExport>`, `<FsCustomerDataErasure>` and
  `<FsNotificationPreferences>` are arrangements of them.
- `Billing.*` parts, and `<BillingSummary>` as an arrangement of them.
- Required-surface reporting: the provider mounts the registry. Parts report
  `seller-details`, `legal-links`, `cookie-notice-link`, `accessibility-link`,
  `data-export-entry`, `data-erasure-entry`, `email-preferences-entry` and
  `cancel-entry`. Adds `evaluateRequiredSurfaces` (`/flows`),
  `useRequiredSurfaceReport` and `<RequiredSurfaceOptOut>` (`/react`), and
  `getRequiredSurfaceReport` and `expectRequiredSurfaces` (`/test-utils`). A
  development build logs each page's gaps once with `console.warn`. A gap is
  reported, never enforced.

### Removed — BREAKING

- `<BillingSummary slots>`: compose the `Billing.*` parts instead.

## [0.43.0] - 2026-11-21

### Fixed

- `BucketState` now includes `RETAINED`, which Core returns for expired value
  kept to fund usage from its original period. Bill previews used to drop
  those allowances as an unknown state; they now show with a "retained"
  badge. A test pins the list to Core's enum.

### Removed

- `BucketState` no longer includes `FROZEN`. Core never writes it: a top-up
  dispute freezes an amount and the allowance stays `AVAILABLE`. An allowance
  that still reports `FROZEN` is dropped like any unknown state.

## [0.42.0] - 2026-11-20

### Added — legal, consent and customer data

- Every released business has the four standard legal documents (terms,
  privacy, refund and acceptable use); a builder's own `legal/` documents
  replace or add to them. The legal consent gate and document pages read them
  the same way.
- `<FsConsentBanner>` and `useAnalyticsConsent()`: an optional analytics
  consent notice whose choice applies across tabs and can be withdrawn.
- `<SellerDetails>` shows who sells the product (legal name, support contact,
  postal address and optional registration number); the site footer shows it,
  along with links to the cookie notice, the accessibility statement and a
  "Report this site" link. `Business.sellerIdentity` and the `SellerIdentity`
  type carry those details.
- `<FsCustomerDataExport>` and `<FsCustomerDataErasure>` let a signed-in
  customer download their data for the site as JSON or ask for it to be
  deleted, and follow the deletion's status.
- Notification preferences gain a `marketing` category, so customers can opt
  out of promotions separately from service messages.
- Plan cards and tables show the purchase terms before checkout: automatic
  renewal, when a free trial starts charging, one-off top-ups and possible
  tax.

### Changed — accessibility

- Dialogs and drawers keep focus inside while open and return it on close;
  controls have visible focus, accessible names and readable contrast on any
  brand colour; smooth scrolling respects reduced-motion settings.
- A session that expires shows a "Your session ended" notice with a way to
  sign in again instead of signing out silently.

## [0.41.0] - 2026-11-18

### Changed

- Require current Core bootstrap, pinned-plan, legal consent, role claims, cancellation eligibility and usage exactness fields; remove older-Core entitlement and catalog guessing fallbacks.
- Read subscription identity and lifecycle only from Core's canonical fields and plan summaries; reject obsolete flat subscription payloads.
- Remove the `useUsageState` alias and obsolete persona bearer storage cleanup.
- Expose usage event values only through `dimensions`; remove legacy top-level metric aliases.
- Preserve the usage CSV columns; `tokens` sums canonical `tokens`, `input_tokens`, and `output_tokens` dimensions, including split-token events.
- Use the SDK organization resolver and persistence throughout the portal template.

### Added — usage-unit balances

- `fs.billing.getBalances()` and `useBalances()` read the signed-in
  subscriber's balance per usage unit (`GET /me/balance`): exact decimal
  `available` / `granted` / `revoked` / `consumed` on a plan that discloses
  pricing (`available` is negative while usage has run past the balance), or
  only the share used and left on an opaque plan. `source: "estimate"` marks a
  balance that may not count the most recent calls yet. The reader fails
  closed: an unrecognized disclosure reads as opaque, and a balance whose unit
  or amounts do not parse is dropped, never shown as zero.
- `<BalanceCard>` / `<BalanceView>` render those balances: money in its
  currency, credits labelled with the credit key, opaque balances as a
  percentage remaining. An estimate is labelled "Updating"; a spent balance is
  marked "Used up" ("Balance owed" when negative) and, on a plan that sells
  top-ups, links to "Add funds" — `BillingSummary` now carries the
  `ADD_FUNDS_ANCHOR` id when it shows top-up buttons.
- `format.formatUnitBalance`, `format.formatBalanceShare`,
  `format.isNegativeBalance` and `format.absoluteBalance`.
- `prefetch.balances()` warms the balance read.

### Removed — BREAKING: per-request pricing display

- `PricingFamily.pricing` is `"free" | "catalog"`. The `"dynamic"` value (usage
  priced by the backend per request) is gone with backend quotes, and the plan
  terms no longer print "Priced per request". A per-call cost is the offering's
  cost, shown with its balance.

### Added — money usage units

- `UsageUnit` adds `{ kind: "money", code }` (a lowercase ISO 4217 currency).
  `usageUnitLabel`, `formatUsageAmount`, `formatUsageNanos` and
  `formatCatalogRate` render it in its currency ("10 EUR", "0.02 EUR/render").

- Confirm remembered workspace ownership from the session bearer subject before subscriber reads, preserving workspace-only access across reloads and keeping access denials distinct from sign-out.

- Automatically confirm remembered workspace ownership through `auth.getSession()` for hosted sign-in and standalone token clients; discard saved choices when the session is signed out or its identity cannot be established.

- Keep session subscriber reads scoped to the confirmed or explicitly selected workspace; use unscoped identity discovery only while restored workspace ownership remains unconfirmed.

- Withhold remembered workspace routing until its signed-in owner is confirmed; public discovery and offline bootstrap preserve saved intent, and scoped requests require identity confirmation before inheriting it.

- Keep completed sign-out settled while refreshing workspace state, and discard the previous identity's workspace list before reconciling its cleared selection.

- Clear remembered organization selection on sign-out and managed identity changes so another person does not inherit the previous workspace.

### Changed

- Refresh the shared-contract compatibility fingerprint for scoped backend
  connections and webhook delivery response contracts.

### Added — payment dispute holds on the bill preview

- `BillPreviewAllowance.heldForDisputeNanos` (transparent) and
  `OpaqueAllowanceDisplay.heldForDisputeBasisPoints` (opaque) report the part
  of a top-up held while a payment dispute on it is open. Both are present
  only while a hold exists. `remainingNanos` / `remainingBasisPoints` are
  spendable credit and exclude it.
- `BillPreviewCard` shows the held amount ("held while a payment dispute is
  open") apart from what remains.

### Breaking — billing components v2

- `Plan` describes its billing components instead of a kind: `floor`,
  `canCharge`, `fundable`, `billsUsage`, `trialDays`, `pricingDisplay`
  (`{ usageUnit, families }` — one entry per pricing family, `null` when the
  builder withholds rates) and `funding` (`{ included, topUps }`). Removed
  `Plan.kind`, `maxMonthlySpendCents` / `minMonthlySpendCents`, the `PlanKind`
  and `PlanKindDescription` types, and `planType` on scheduled transitions.
- Removed the subscriber spend cap: `SpendCapControl`, `useSpendCap`,
  `fs.billing.setSpendCap` / `getSpendCap`, `useBilling().setSpendCap` and
  `SpendCapResult`.
- `format`: removed `describePlanKind`, `formatMinimumSpend`,
  `formatCatalogFunding`, `formatCatalogExhaustion` and
  `prepaidFundingBucket`. Added `describePlanBilling`, `formatPricingFamily`,
  `formatFamilyTiming`, `formatIncludedFunding`, `formatTopUpOffer`,
  `formatUsageAmount`, `formatUsageNanos`, `planUsageUnit` and
  `usageUnitLabel`. Amounts render from exact decimal strings and integer
  cents; nothing is rounded.
- Opaque bill-preview allowances render as a fraction only (the display
  multiplier is gone). `BillingSummary` offers one buy button per top-up pack.
- Plan cards emit `fs-plan__billing` / `site-plancard__billing` /
  `app-plancard__billing` instead of the `__kind` classes, and no longer emit
  `fs-plan__minspend`, `site-plancard__spendnotes` or `data-plan-kind`.
- The resolve payload must carry `schemaVersion`.

## [0.40.0] - 2026-10-28

- Remove `legalBaseUrl`. Legal capability now requires a non-empty `legal.documents` index; use each document's immutable URL.

### Fixed

- The in-app docs reader parses builder-authored pages in linear time. The
  frontmatter-line regex backtracked cubically (a crafted 10 KB page froze the
  tab for minutes), and the frontmatter fence, `##`/`###` heading,
  `{/* */}` comment, `<CodeRail>`, tag-attribute, `_index.yaml` key-line and
  trailing-slash patterns backtracked quadratically; each is now a
  hand-written scanner pinned to the regex it replaced by an equivalence fuzz
  test. `extractMdxSegments` no longer re-searches every structural tag from
  the cursor on each step, and no longer spreads a large nested result into
  `push` (a stack overflow). Rendering, heading ids and parse results are
  unchanged.

### Breaking — provider-neutral field names

Requires the matching platform release; the old names are gone from the
platform's responses.

- `EnvironmentInfo.stripeMode` → **`billingMode`** (`"test"` | `"live"`, or
  `null` on a production-scoped resolve). The automatic test-mode badge reads
  the new field.
- `Subscription.canManageInStripe` → **`canManageBilling`**. `BillingSummary`
  shows **Manage billing** only when `canManageBilling` is true, and
  `PlanTransitionSubscription.canManageInStripe` → **`canManageBilling`**
  (`resolvePlanTransitionRoute` routes a paid target to `change-plan` on it).
- The mock transport's onboarding response returns `autoApiKey` as a string,
  matching the platform.
- Reference docs no longer name the payment provider or internal ticket
  codes; `SubscribeInput.offerFingerprint` now describes the price check
  it performs before checkout.

## [0.39.0] - 2026-10-15

### Added — contract endpoint pages in the docs reader

- The docs reader renders a docs collection generated from the contract
  (`generate: contract`) from the published `api-reference.json`:
  `fetchBusinessDocs` loads it with the index and fills that collection's
  navigation (an overview, then one group per reference group; endpoint
  entries carry their method as the badge).
- New **`renderEndpointPage`** and **`renderReferenceOverview`** on
  `<BusinessDocs>`, with layout-free defaults **`BusinessDocsEndpoint`** and
  **`BusinessDocsReferenceOverview`**. Endpoint pages reach the renderer as
  `DocsEndpoint` data, the overview as `BusinessDocsReferenceOverviewData`.
- New exports from `./components`: `BUSINESS_API_REFERENCE_FILE`,
  `BUSINESS_API_REFERENCE_OVERVIEW_SLUG`, `readBusinessApiReference`,
  `withGeneratedCollection`, `fetchBusinessDocsPage`,
  `useBusinessDocsPageSource`, and the types `BusinessDocsReference`,
  `BusinessDocsReferenceEntry`, `BusinessDocsReferenceOverviewData`,
  `BusinessDocsEndpointRenderer`, `BusinessDocsReferenceOverviewRenderer`.

### Changed — docs pages load on demand (BREAKING)

- **`fetchBusinessDocs` no longer fetches every page's MDX**, and its result
  no longer has `docs` (the per-slug source map). A page's source loads when
  it is read, through `fetchBusinessDocsPage` or `useBusinessDocsPageSource`
  (memoized; failures are not cached). The result gains `reference`,
  `incomplete` and `apiHost`. Search works from index titles and
  descriptions.
- `DocsAccessPlan.prices` is optional: without prices the access card shows
  no price column.

### Documentation

- Reference wording in JSDoc names the platform API and the gateway rather
  than internal services. No behaviour change.

## [0.38.0] - 2026-10-14

### Changed — docs components are parts, not layouts (BREAKING)

The docs components emit semantic markup, `fs-docs-*` classes and data
attributes, and nothing visual; the host's CSS styles them and the host's
page arranges them. A guard test fails the build if a file under
`components/docs-chrome/` or `components/product-docs/` sets an inline
style, lays out in JS (`matchMedia`, `ResizeObserver`, `innerWidth`) or
carries a CSS length or colour.

- **Removed `DocsReferenceLayout`, `DocsEndpointPage`, `endpointPreviewHints`
  and `DOCS_PARAM_SECTIONS`** (and their props types) from
  `./components/docs-chrome` and `./components`. They were page
  arrangements; the portal template now owns them as
  `pages/docs/reference-layout.tsx` (`ReferenceLayout`) and
  `pages/docs/endpoint-page.tsx` (`EndpointPage`), built from the parts
  below. Copy them into your own frontend to start from the same page.
- **`layout: codeRail` sections are arranged by the host.** The reader still
  splits the page into `.fs-docs-code-rail-section`s (`data-rail` says
  whether it has code), but no longer wraps them in a two-column layout.
  New **`renderCodeRailSection`** on `<BusinessDocs>`, `BusinessDocsView` and
  `SafeDocsMarkdown` receives `{ index, prose, rail }` (`rail` is `null`
  without code) and returns the section's content; without it the prose and
  the rail follow each other. Types: `DocsCodeRailSectionParts`,
  `DocsCodeRailSectionRenderer`.
- **`className`** on `DocsMethodBadge`, `DocsEndpointBar`, `DocsParamList`,
  `DocsResponsePanel`, `DocsAccessPanel`, `DocsSteps`, `DocsStep` and
  `DocsPageMeta`, appended to the root's `fs-docs-*` class. New data
  attributes for restyling: `data-required` on `.fs-docs-param`,
  `data-expanded` on a collapsible `.fs-docs-param-group`, `data-tone` (the
  shown response's) on `.fs-docs-response`, `data-step` on `.fs-docs-step`.
- **`DocsLanguageCoverage`'s live region** is `.fs-sr-only` instead of an
  inline visually-hidden style: hosts define `.fs-sr-only` (the portal
  template and the dashboard do).
- **The search and mobile-nav overlays** set `data-fs-docs-overlay="open"` on
  `<body>` instead of `body.style.overflow`; the host's CSS locks scrolling
  (`body[data-fs-docs-overlay="open"] { overflow: hidden }`).
- The docs top bar's logo `<img>` drops its `width`/`height` attributes
  (`.fs-docs-brand-logo` sizes it), and the code cards' copy fallback uses
  the shared `copyToClipboard` (no off-screen inline-styled textarea).
- **Copy buttons report a failed copy.** "Copy markdown", code cards and
  fenced blocks show "Copied" (`data-copied`) only when the copy worked;
  when no copy path does, they show a cross, `data-copy-failed`, and the
  failure text (button label or `aria-label`, and `title`). `copyText`
  now resolves whether it copied.

### Added — the docs reader lays out `layout: codeRail` pages

- **`<BusinessDocs>` honours a page's `layout: codeRail`** (frontmatter
  first, then the page's `_index.yaml` entry). The page is split into
  sections: a run of prose and the code that follows it. Each
  `.fs-docs-code-rail-section` holds the prose in
  `.fs-docs-code-rail-prose` and the section's code cards, in document
  order, in `.fs-docs-code-rail`; the host arranges the two (see
  `renderCodeRailSection` above). Explicit `<CodeRail>` regions go in their
  section's rail. Prose after the last code is a section with no rail. In
  document order, each rail follows its prose. Fenced code inside prose
  stays in the prose. Language-synced code groups keep switching together
  across rails.
- **`BusinessDocsPage.layout?`**: single-page mode
  (`useBusinessDocsPage({ single: true }).page`) carries the resolved layout,
  and `<BusinessDocsPageBody>` renders it (with an optional
  `renderCodeRailSection`).
- **`BusinessDocsView` `layout?`** and **`SafeDocsMarkdown` `layout?`**
  (`"prose" | "codeRail"`); the view's article carries
  `data-layout="codeRail"`. The page state's `layout?` is the resolved
  value. Pages with no layout or `layout: prose` render exactly as before.

### Added — `<DocsSteps>` and `<DocsPageMeta>`

- **`<DocsSteps headingLevel?>` / `<DocsStep title id?>`**
  (`./components/docs-chrome`, also `./components`): a numbered timeline as
  an ordered list (`ol.fs-docs-steps`, `role="list"` so Safari keeps the
  list semantics). Each `li.fs-docs-step` has an `aria-hidden` rail
  (`.fs-docs-step-marker` with the number, `.fs-docs-step-line`), and the
  last step carries `data-last="true"`. Each title is a heading
  (`.fs-docs-step-title`, `h2` by default) whose id is `id` or `step-<n>-<title slug>`
  (`step-<n>` when the title has no text), so ids stay unique even when two
  steps share a title and a table of contents can link each one, and it starts with an `.fs-sr-only` "Step N: ". Steps inside a fragment
  (e.g. a conditional `<>…</>` group) are numbered one by one. No steps
  render nothing. `docsNodeText(node)` reads a node's text.
- **`<DocsPageMeta items label?>`**: facts about the page as chips in a
  `ul.fs-docs-page-meta` labelled "About this page"; an item is a string or
  `{ label, icon: "time" }` (adds a clock). Empty items are left out; none
  render nothing.

### Added — OpenAPI operation → `DocsEndpoint` adapter

- **`openApiOperationToEndpoint(input)`** (`./components/docs-chrome`, also
  `./components`): pure. The input names the `document`, the `path` and
  `method`, and optionally a `serverUrl` and the site's `languages`. It maps one OpenAPI 3.x operation to a `DocsEndpoint`: path / query / header
  and cookie parameters (the path item's, an operation's redefinition of the
  same `in` + `name` winning in place, then the operation's own;
  `#/components/parameters` refs resolved; path params always required),
  the JSON request body's (through `#/components/requestBodies` refs) top-level properties as body
  params (through `$ref`s and `allOf`, object fields nested as `children`,
  arrays of objects described by their items, cycles stopped; a required
  body whose fields are all optional is one required `body` row with the
  fields nested), responses by
  status with an example (`example`, the first `examples` value, or the
  schema's `example`; non-strings pretty-printed as JSON), `x-codeSamples`
  as `DocsCodeTab`s (language from the shared `classifyTabLanguage`), auth
  from `components.securitySchemes` (the operation's `security`, else the
  document's; `[]` or an optional `{}` is public), the first tag as `group`,
  and the server (override, operation, path, document). Every OpenAPI method maps,
  `trace` included. Returns `null` for a missing path or operation.
- **Shared OpenAPI helpers** now live in `docs-chrome/openapi-endpoint.ts`
  and `<BusinessApiReference>` imports them (no duplicate):
  `isOpenApiReference`, `openApiRefName`, `resolveOpenApiSchema`,
  `openApiSchemaLabel`, `openApiSchemaDescription`, `openApiParameters`
  (now takes the `document` to resolve parameter refs) and the new
  `resolveOpenApiRequestBody`. The
  `BusinessOpenApi*` types moved with them (still exported from
  `./components`, now also from `./components/docs-chrome`), with additive
  fields: `BusinessOpenApiDocument.security` and
  `components.securitySchemes` / `parameters` / `requestBodies`, `BusinessOpenApiSchemaObject.example`,
  `BusinessOpenApiOperationObject["x-codeSamples"]`, and the new
  `BusinessOpenApiSecuritySchemeObject` / `BusinessOpenApiCodeSample`. The
  API reference now also resolves parameter and request-body refs, and an
  operation's parameter overrides the path item's.

### Added — `DocsEndpoint.group?`

- **`DocsEndpoint.group?`**: the endpoint's section, e.g. shown as a page's
  eyebrow. Additive.

### Added — `<DocsAccessPanel>`

- **`<DocsAccessPanel access footer? headingLevel? id?>`**
  (`./components/docs-chrome`, also `./components`): the "Access and
  pricing" card (`section.fs-docs-access`). A plan table
  (`table.fs-docs-access-table`: Plan | Requests | Usage price) lists plans
  by display name, never key; each usage price is a `dimension · price` line;
  a plan with an empty `prices` list shows "No usage charge", and one whose
  prices are all incomplete shows "Price unavailable" (never free). The Requests column (and
  the note "Request limits are enforced by the gateway.") appears only when
  some plan has a limit. The facts render as a `dl.fs-docs-access-facts`
  grid; `accessFacts` drops empty values, adds "Callable from" from
  `access.auth`, and puts Auth, Callable from, Output cap, Timeout,
  Permission and Creates first (`DOCS_ACCESS_FACT_ORDER`). `footer` renders
  in `.fs-docs-access-footer` (any value but `null`/`undefined`/`false`, `0`
  included). With no plans, facts or footer it renders
  nothing. Unstyled.
- **`DocsAccessPlan.requests?`**: the plan's request limit on the endpoint,
  formatted (e.g. `60 / min`). Additive.

### Added — `<DocsResponsePanel>`

- **`<DocsResponsePanel responses label?>`** (`./components/docs-chrome`,
  also `./components`): an endpoint's documented responses as status tabs
  (`.fs-docs-response`). Each `.fs-docs-response-tab` shows a
  `.fs-docs-response-dot` and the status, with `data-tone` `ok` (2xx), `warn`
  (4xx), `error` (5xx) or `muted` (`default`, `1xx`, `3xx`, anything else;
  `4XX` follows its first digit). The tab list is labelled by "Response" (or
  `label`) and follows the ARIA tabs pattern: roving `tabIndex`, Left/Right
  (wrapping), Home and End move focus and select. The first 2xx is selected
  first, else the first response; the reader's pick is kept while its status
  remains and forgotten once it is gone; tabs are keyed by status, so focus
  survives a reorder. The panel is the example in `pre.fs-docs-response-example` (an
  empty-string example included), or the description in `.fs-docs-response-description`. No responses render
  nothing. Unstyled.
- **`responseTone(status)`** and **`defaultResponseIndex(responses)`** are
  exported for other renderers.

### Added — `<DocsParamList>` and `<DocsParamField>`

- **`<DocsParamList title items collapseAfter? id? headingLevel?>`**
  (`./components/docs-chrome`, also `./components`): a
  `section.fs-docs-params` with its heading (`.fs-docs-params-title`, id from
  `id` or the title as a slug) and a `ul.fs-docs-param-list` of rows. An
  empty list renders nothing.
- **`<DocsParamField param id? collapseAfter?>`**: one `li.fs-docs-param`
  with the name (`code.fs-docs-param-name`), type
  (`code.fs-docs-param-type`), `.fs-docs-param-required` or
  `.fs-docs-param-optional`, the description and an object's `children` in
  a nested `.fs-docs-param-children` list.
- **Anchors.** Rows get `<section id>-<name>` (nested:
  `<section id>-<parent>-<name>`); `docsParamId` and `docsSectionSlug` build
  them.
- **Collapsing.** Over `collapseAfter` rows (top level and each nested list)
  a `.fs-docs-param-toggle` button "Show all N" (`aria-expanded`,
  `aria-controls`) expands the list in place and stays focused as "Show
  fewer". A link to a hidden row opens its list (on load and when the hash
  changes; a parent re-render, even with a new `items` array, keeps the
  reader's choice).

### Fixed

- **`<UpgradePrompt>` with `variant` omitted** (the default card) no longer
  reads "…to raise null to N": the limit's dimension label now applies to
  every card, not only an explicit `variant="card"`.

### Docs

- Reference documentation for every exported component and helper function:
  prop and parameter descriptions, return values, a reference category, and
  usage examples for components. React hooks stay undocumented in the
  reference by design. Comments only; no behaviour change.

### Added — `<DocsEndpointBar>`

- **`<DocsEndpointBar method path baseUrl? actions?>`**
  (`./components/docs-chrome`, also `./components`): the endpoint header
  line. It renders `.fs-docs-endpoint-bar` holding the `<DocsMethodBadge>`, a
  `<code class="fs-docs-endpoint-path">` (the base URL in
  `.fs-docs-endpoint-base`, each `{param}` in `.fs-docs-endpoint-param` with
  `data-param`; `:id` shows as `{id}`), a `.fs-docs-endpoint-copy` button
  named "Copy URL" whose `data-state` is `idle`, `copied` or `failed` for
  two seconds after a click (a polite status announces every attempt, a
  repeat included), and the `actions` slot in `.fs-docs-endpoint-actions`.
  The glyph changes with the state (copy, check, cross), and a failure also
  renames the button and its `title` to the failure text, so it is never
  shown by colour alone. Unstyled: size the glyph with
  `.fs-docs-endpoint-copy svg`.
- The path's literal text carries a `<wbr>` after each `/`, so a long path
  wraps at its separators; a `{param}` is never split by one.
- **`docsEndpointUrl(baseUrl, path)`** builds the copied URL;
  **`copyToClipboard(text)`** uses the Clipboard API, falls back to a
  selection copy, and resolves `false` when neither works.

### Changed — service-account usage limits are always present

- `ServiceAccount.usageLimits` is required (an array, empty when none), as
  Core always sends it; mock mode now returns it too.

### Added — titled code tabs and API examples

- **Titled fences in `<CodeGroup>`.** A fence may name its tab after the
  language, as in Mintlify: ` ```golang Go ` labels the tab "Go". The title
  is display-only: the tab's language comes only from the raw fence language
  (`golang`), matched against the site's declared languages when the page
  renders, so a "Python" title on a `json` fence is not a Python tab.
  Untitled fences and `<CodeTab label>` keep matching by label first.
  Generated API references use titled fences for their cURL, language and
  Response tabs. A fence with text after its language used to be skipped.
- **One code block rule.** `parseCodeBlockInfo` and `codeBlockTab` (from
  `components/docs-chrome`) turn a code block into a tab the same way for every
  docs reader; a titled tab carries its raw language as
  `DocsLanguageTab.rawLang` (also on `BusinessDocsCodeTab`).
- **`BusinessApiReference` shows OpenAPI examples.** A request body's or
  response's `example` (or first `examples` value) renders under its schema
  instead of being dropped; `BusinessApiResponseEntry` content carries it as
  `example`.

### Added — endpoint reference model and method badge

- **`DocsEndpoint` and friends** (`./components/docs-chrome`, also
  `./components`): a pure, contracts-free model of one endpoint — `method`,
  `path`, `baseUrl`, `title`, `description`, `auth` (`DocsAuth | null`),
  `params` (`DocsParam`, sent in the `path`, `query`, `header`, `cookie` or
  `body`, nested through `children`), `responses`
  (`DocsResponse`), `access` (`DocsAccess`: who may call it, each plan's
  display name and per-dimension prices, labelled facts) and `samples`
  (`DocsCodeTab`, a `DocsLanguageTab` with its `code`). Helpers:
  `isHttpMethod`, `normalizeHttpMethod` (ignores case; the methods are GET,
  POST, PUT, PATCH, DELETE, HEAD, OPTIONS and TRACE), `methodTone` (HEAD,
  OPTIONS and TRACE are `muted`) and `pathSegments`, which splits a path into
  text and `{param}` runs and rewrites a `:name` segment to `{name}`. As in
  the platform's route normalizer, the whole segment after a leading `:` is
  the name (`/users/:user-id` → `/users/{user-id}`), and a colon inside a
  segment (`/v1/items:batch`) stays literal.
- **`<DocsMethodBadge method compact? decorative?>`** renders
  `<span class="fs-docs-method" data-method="get">GET</span>`, unstyled.
  `compact` adds `.fs-docs-method-compact` and shows DELETE as DEL and
  OPTIONS as OPT; the short text is `aria-hidden` and the full method sits in
  an `.fs-sr-only` span, so screen readers still hear it. `decorative`
  marks the whole badge `aria-hidden`.
- **Endpoint rows in the docs sidebar.** A page whose `badge` is an HTTP
  method (any case) shows the method in the icon's column, before the title,
  instead of the trailing badge pill. Other badges render as before. Style
  `.fs-docs-method[data-method]` to colour it. When the sidebar is collapsed
  the link is named by its page title (`aria-label`) and the badge is
  `aria-hidden`, so a screen reader hears "Create a summary", not "POST".

### Changed — one docs language, synced across every code group (BREAKING)

- **Declared languages.** `aliases` in `docs/_index.yaml` are read and used
  to match code tabs; aliases may contain spaces, and matching ignores case
  and spacing. Terminal and HTTP tabs (`bash`, `sh`, `shell`, `zsh`,
  `console`, `terminal`, `http`, `output`, `text`, `request`, `curl`,
  `response`, `rotate`, `json`) and config, data, query, markup and
  shell-session formats (`yaml`, `yml`, `toml`, `ini`, `env`, `dotenv`,
  `diff`, `xml`, `csv`, `markdown`, `md`, `txt`, `plaintext`, `sql`,
  `graphql`, `gql`, `proto`, `protobuf`, `dockerfile`, `docker`,
  `makefile`, `make`, `regex`, `html`, `css`, `jsonc`, `json5`, `jsonl`,
  `ndjson`, `log`, `plain`, `none`, `shell-session`, `sh-session`,
  `powershell`, `ps1`, `pwsh`, `cmd`, `bat`, `nginx`, `hcl`, `mermaid`,
  `prisma`) are not languages unless a site declares one (e.g. `curl`).
  Built-in aliases, used only for a declared language: `js`, `javascript`,
  `ts`, `typescript`, `tsx`, `jsx`, `mjs`, `cjs` → node; `py`, `py3`,
  `python3` → python; `golang` → go; `rs` → rust; `rb` → ruby; `kt` →
  kotlin; `cs`, `c#` → csharp. With declared languages a tab is matched by its label first,
  then its `lang`, so a declared alias beats a built-in one (`js` declared
  under `javascript` is not read as `node`).
- **Code blocks in a `<CodeGroup>` read as CommonMark.** ``` and `~~~`
  blocks of 3 or more characters, closed by the same character at least as
  long (so a longer block can hold a shorter one). A block indented 0–3
  spaces is now a tab (its indentation is removed from the code); 4 or more
  is indented code, not a tab. CRLF line endings read like LF, and a leading
  byte-order mark no longer hides a page's frontmatter. `parseCodeBlockInfo` also
  reads `ts title="index.ts"` and `title='…'`: the title labels the tab and
  the written language (`rawLang`) alone decides its language. A block with
  a `title="…"` and no language is no language variant.
- **Example code blocks stay text.** `<CodeGroup>`, `<CodeBlock>` and
  `<LangBlock>` markup shown inside an example code block is no longer parsed
  as a live component, and a closing tag inside a tab's code no longer closes
  the group.
- **Large pages parse in linear time.** The product docs segmenter
  remembers where each component tag is next, so a page with many
  components no longer takes seconds to parse.
- **MDX comments are never shown.** `{/* … */}` comments (single- or
  multi-line) are dropped from a page's markdown and its table of contents,
  and a commented-out component is not rendered. Code is never touched: a
  comment inside a fenced block, inline code, a `<CodeTab>` body or a
  `code={…}` value is kept, and an unterminated `{/*` stays as text instead
  of hiding the rest of the page.
- **Every tab shows.** A code card selects the active language's tab instead
  of hiding the others. Clicking (or arrow-keying to) a language tab sets the
  docs language for the page: every card follows, the choice is saved, and
  `?lang=` is updated in place while the clicked tab stays under the pointer.
  The card shows exactly the tab picked, even a second tab of that language.
  Other tabs switch only their own card; a pick lasts until the language
  changes. Cards follow the ARIA tabs pattern (one tab stop;
  Left/Right/Home/End, which scroll the tab strip — not the page — to the
  focused tab, see `focusCodeTab`; the code is the `tabpanel`).
- **Honest fallback.** A card without the active language keeps its first tab
  and says "Not available in <Label>" (`.fs-docs-code-card-note`, plain
  text). A page none of whose cards has the language says so once instead —
  "Examples on this page are in Node.js and Go"
  (`.fs-docs-language-coverage`, from `<DocsLanguageCoverage>`). Pass the
  page's code groups as `groups` (the docs page does, from its source): the
  line is then in the server render, and code inside a hidden `<LangBlock>`
  (which renders nothing) counts only through this list. The same component holds the page's one polite live region,
  which announces only the reader's own changes in this tab (context
  `changeCount`) — never a restore on hydration or another tab's change.
- **Pages are never scoped by language.** Per-page `languages` in
  `_index.yaml` is no longer read (Core rejects it); the nav, search and
  pager list every page. `isPageVisibleForLanguage`, `DocsLanguageScopedPage`
  and `BusinessDocsPageEntry.languages` are removed. Put language-specific
  prose in `<LangBlock>`, which renders its content when the docs declare no
  languages (previously nothing).
- **One saved choice.** `useDocsLanguageState` reads the saved choice during a
  client render (right on first paint; server renders resolve from
  `defaultLanguage` and hydrate cleanly). `?lang=` is a one-time seed saved as
  the choice; afterwards it only mirrors the choice, so Back/Forward or another
  tab never re-elevates an old one. A choice that storage refuses is kept in
  memory. The default `?lang=` writer (`replaceLangInUrl`) keeps the router's
  history state and works under the Next.js app router without a refetch
  (a fix-up during the first mount keeps the state whole, since the router
  may not have patched history yet); `reflectInUrl` replaces it (it must not
  navigate or refetch).
- **Removed: `useBusinessDocsPage().activeLanguage`, its `language` input,
  and the `<BusinessDocs language>` prop** (which had no effect).
  `useDocsLanguageState` is the one source of the active language; headless
  hosts read it from there.
- **Removed: `<DocsLanguageSelector>` and `DocsLanguageSelectorProps`.** The
  language is chosen on a code block's tabs; the docs-wide selector is
  removed. `<BusinessDocs>` renders no language control in its topbar,
  sidebar or mobile drawer, and its `.fs-docs-version` /
  `.fs-docs-mobile-version` hooks are gone. `useDocsLanguageState` and
  `DocsLanguageProvider` stay — the code tabs use them.
- `selectLanguageTabs` is removed: use `selectCodeGroupTab` or
  `useDocsCodeGroup`. New helpers: `codeTabLanguage`, `codeGroupLanguages`,
  `pageLanguageCoverageGap`, `joinLanguageLabels`, `codeTabKeyTarget`,
  `isLangBlockVisible`, `keepElementInPlace`, `coverageLineText` and
  `replaceLangInUrl`.

## [0.37.0] - 2026-10-13

### Changed — login is always the platform's on a served portal (BREAKING)

- On a portal the platform serves (announced by the injected
  `window.__FS_CONFIG__.managedPortal`; the CLI's signed-in persona preview
  mirrors it), `<FartherShoreRoot>` always mounts the managed sign-in layer:
  `skipAuth` is ignored, the `clerk` sign-in key override is ignored (only the
  injected connection is used), mock mode is ignored (`mock: true` in the
  config or injected), and `FsAuthProvider` takes its strategy from the
  environment rather than its `strategy` prop — also when `skipBootGate`
  leaves no resolved boot above it. Local development and tests keep all of
  these. Bring-your-own auth is no longer available on a served portal.
- The public auth strategy no longer names the identity vendor:
  `AuthStrategy`, `useFsAuth().strategy` and `boot.environment.authStrategy`
  are `"hosted"` (was `"clerk"`) or `"test-personas"`. No alias is kept;
  compare against `"hosted"`.
- The hosted sign-in client (`@clerk/clerk-react`) is a regular dependency
  instead of an optional peer, so every install ships it. It is still loaded
  lazily, so persona portals do not pay for it. Remove a direct dependency on
  it unless your own code imports it.
- `<FsSignIn>` rendered outside the managed sign-in layer tells the visitor
  "Sign-in isn't available on this page." and logs the developer hint to the
  console, instead of naming the identity vendor on the page.

### Added

- `useFsSignIn()` (from `/components`): `{ signIn, signUp }` for your own
  "Log in" / "Sign up" buttons, safe to pass straight to `onClick`.
  `<FsSignIn>` and `<FsSignInButton>` go through it.
- The managed sign-in layer carries a build stamp (`FsAuthProvider` only), and
  so do the sign-in controls (`useFsSignIn`, so `<FsSignIn>`,
  `<FsSignInButton>` and your own buttons built on it). Publishing a portal
  requires both in the built output at or above the platform's minimum SDK
  version: a portal that mounts the sign-in layer but offers signed-out
  visitors no sign-in control is refused too. A refused portal gets
  `FRONTEND_SIGN_IN_MISSING` or `FRONTEND_SDK_TOO_OLD`, and the current portal
  stays live. A custom sign-in button wired straight to `useFsAuth().signIn()`
  still works but does not count — build it on `useFsSignIn()`.

## [0.36.0] - 2026-10-12

A minor release: the rendered loading UI changes and the retired `addFunds`
request id is removed. Core's top-up endpoint no longer accepts `requestId`,
so portals must run 0.36.0 or newer to add funds.

### Removed

- **Breaking (pre-1.0 minor):** `billing.addFunds()` and
  `useBilling().addFunds()` no longer accept `requestId`, and the SDK no
  longer sends one. Each call starts its own checkout; nothing is funded until
  the subscriber completes it. Reconcile an uncertain result before starting
  another checkout.

### Added

- `FsChoosePlanPrompt`: an optional prompt with host-owned `href`
  or `onChoosePlan`, plus `action` for inline plan requirements. Passing both
  renders a link that uses the callback for unmodified primary clicks and keeps
  browser behavior for modified clicks. Missing account context renders nothing;
  paused customers see an access-paused message without an action.
- `FsApiKeysManager` and `ApiKeysPanel` accept `choosePlanHref` / `onChoosePlan`
  for their inline plan-gated state.
- `FsOnboardingPlanRail.headingLevel`: use `2` beneath a host page heading.

- `<FsSkeleton variant? className? />` and
  `<FsSkeletonGroup label? lines? className? children? />` from
  `/components`: the one loading primitive. Bars are `aria-hidden`; a group is
  a single `role="status"` region labelled for assistive tech, with no visible
  text. Class hooks: `.fs-skeleton`, `.fs-skeleton--line|title|block|pill|circle`,
  `.fs-skeleton-group`.
- `fs.prefetch.usageSummary()` and `fs.prefetch.billPreview()`: warm the
  reads behind `useUsageSummary()` and `useBillPreview()`. `PrefetchSurface`
  gains both members, so a hand-written implementation of it must add them
  (`createMockFartherShoreClient` already does).
- `<FsUsageEvents pending />`: renders skeleton rows instead of `emptyState`
  while the events read is in flight (class hook
  `.app-usageevents__pending`).
- `SubscriberContext.member: SubscriberSelf | null` (`fs.me()` / `useMe()`):
  the signed-in user's own team seat, `{ id, userExternalId }`. `id` is their
  roster row's `id` (and their personal keys' `memberId`); `userExternalId`
  is their roster row's `userExternalId`. These are the only ids to compare
  when finding "you". `SubscriberSelf` is exported from the package root.
  Host test doubles that build a `SubscriberContext` must now set `member`
  (`null` is fine).
- `TeamMember.independentOwner`: the member owns the subscribing
  organization, so they are an Owner of the team whatever their `teamRole`
  (their seat) says.

### Changed

- Free onboarding accepts accounts without managed billing. An existing paid
  subscription chooses Free through `fs.billing.changePlan`, which schedules
  the downgrade at period end. Onboarding and checkout refuse replacing an
  existing paid subscription.

- Plan selection uses the server-projected `subscriber.planChoiceAllowed` through
  the `plan_picker` component gate, independently of subscription permissions.
  `canChoosePlan` exposes that decision, and plan prompts hide unauthorized actions.

- The managed root keeps the app visible for customers without a plan.
  `OnboardingView` renders children after their account resolves, while keeping
  loading, retries, checkout reconciliation, and active-plan access confirmation.
- Both API key surfaces defer subscription reads until there is an active plan.
  Their permission gates protect the inline plan prompt as well as key management.
- Unpinned accounts show "No plan" once in subscriber status.
- Note: Core now starts a customer on the product's declared free plan the
  first time they open the portal, so most free-plan customers never see a
  picker. Products without a free plan open with no plan.

- Tier pricing displays the reset window and subscription-start anchor, including daily and custom-duration windows.

- `<FartherShoreRoot splash>` now covers EVERY managed hold before the app
  first paints, not only product resolve: auth initialization, the workspace
  reconcile, the payment gate's first read, the readiness gate and
  onboarding's first `/me`. Previously those painted "Checking customer
  access…", "Loading workspaces…", a "Loading…" card, or a blank frame, one
  after another. `<FartherShoreApp>` shows `<FsSplash />` for the same holds.
  Managed components mounted INSIDE the app (an `<OnboardingView>` in a
  page) keep their own inline skeleton instead.
- The managed gates hold only for their FIRST decision per workspace. A
  background refetch — any cache wake: a plan change, checkout reconciliation
  polling, an identity change — keeps the app mounted on what was last known
  instead of swapping it out for the hold: `PaymentRequiredGate` (subscription
  read), `CustomerReadinessGate` (workspace list), `OnboardingView` (`/me`,
  while it has a result to show). The payment gate also latches auth once it
  has settled, so a session re-read no longer re-holds the app. During
  checkout reconciliation this also stops the reconcile loop from being
  aborted and restarted on each of its own wakes.
- Test-persona auth keeps `loaded`, `signedIn` and the identity across
  session RE-reads (a wake or workspace switch no longer reports a signed-out
  frame). A logout is not a re-read: explicit sign-out, session expiry and
  mid-session 401 recovery share one path that, once Core has revoked the
  session, reports signed out at once with no identity — without waiting for
  the post-logout re-read. A failed revocation still throws and changes
  nothing.
- Every managed component renders its loading state as `FsSkeleton` shapes
  instead of "Loading…" text: API keys, service accounts, team, usage limits,
  usage card and summary (the meter labels stay; values are skeletons), bill
  preview, billing summary, plans table, subscriber status, audit log,
  resources, notification preferences, access control, sign-in, upgrade
  prompt, onboarding.
- No managed gate reads before auth is known. A read sent before sign-in
  resolves carries no credential; its 401 is cached as a signed-out `null`,
  and readers joining it after sign-in settled as signed out (empty
  permissions, the plan picker for an entitled subscriber):
  - `PaymentRequiredGate` no longer reads the subscription before auth
    settles or for a signed-out visitor (that read was a guaranteed miss that
    held the first paint twice).
  - `useLegalConsent()` / `<LegalConsentGate>` read the subscriber context
    only once a signed-in identity is known under managed auth (outside it,
    as before).
  - Under `<FartherShoreRoot>` the organization provider defers its first
    workspace-list read to the readiness gate's post-sign-in read instead of
    sending one that can only fail.
  - The managed Clerk bridge invalidates when the FIRST signed-in identity
    resolves (not only on a later identity change), before any child reads,
    so a pre-auth read made elsewhere cannot stick either.
- `setOrganizationId(id)` with the CURRENT id and selection is a no-op: it
  keeps the read cache and the gateway token. `setTokenProvider(fn)` with the
  provider already installed is a no-op. The managed Clerk bridge installs
  one provider for its lifetime instead of a fresh closure per render. Each
  of these cleared the read cache on boot, so readers that should have joined
  one `/me` fetched it two or three times.
- `<FsIcon />` / `<FsLogo />` read the Root's resolved bootstrap
  synchronously, so the brand paints in the same frame as the surrounding
  chrome.

### Fixed

- The Team page never recognised the signed-in user. Every roster compared
  roster ids with the subscribing organization's id, so no row was marked
  "You". Your own seat was offered for removal and role change; removing it
  re-created it as Member on the next visit, which demoted an owner's stored
  Owner seat. The Team members section, `FsMemberRoles` and `TeamPanel` now
  share one rule for what a row offers:
  - your own seat is marked "You" and is never offered for change or
    removal;
  - an organization owner's seat shows **Owner** and is never offered for
    change or removal;
  - the last owner stays locked;
  - no row is offered for change or removal until `/me` names the signed-in
    user (a roster that loads first cannot expose their own seat).
- The API key lists name your own personal key "You" (`FsApiKeysManager`)
  and mark only keys minted for someone else "For …" (`ApiKeysPanel`).
  `FsRequestAccess` lists only your own requests.
- The Owner role card counts organization owners on lower seats; other role
  cards count the seats that hold them, so a custom role's delete copy names
  the seats that move to Member.
- The mock backend (`mock: true`, `createMockFartherShoreClient`) matches the
  platform:
  - `/me` carries `member`, and roster rows carry `independentOwner`;
  - removing your own seat or an organization owner's seat is refused with
    409 `CONFLICT`;
  - the Owner card counts organization owners.

### Removed

- The root's full-page onboarding plan picker and its activation-error state.
- The internal `CustomerReadinessGate.boot` prop.

### Migration

Builder-customized portals: the root no longer renders a plan picker. Mount
`FsOnboardingPlanRail` on a billing or plan route and pass its href to
`FsChoosePlanPrompt` (`href`) / `FsApiKeysManager` / `ApiKeysPanel`
(`choosePlanHref`). Hosts own navigation and typed plan-selection error recovery.

### Note

Farther Shore starts a customer on the declared free plan at first entry when
available. This is platform behavior, rather than an SDK activation step.

## [0.35.0] - 2026-10-07

### Added

- `toPublicMessage(err, fallback?)`, from the package root and `/errors`:
  the text to show a visitor for a caught error. A `4xx` that carried a
  message reads as itself, a `401` asks the visitor to sign in again, and a
  network failure, any `5xx` or an error the SDK did not mint becomes neutral
  copy. Use it in custom UI over the hooks' `error`.
- `FartherShoreConfigError` takes an optional `cause`.
- `fs.team.roles` (`TeamRolesResource`): the team roles each member holds —
  what they can do in the account (billing, API keys, invites, team
  settings). `list()` (`GET /me/team-roles`: the permission catalog, every
  role with its member count and, for Admin / Member, the platform defaults,
  and its governed permission `version`, plus `caller` — what the signed-in member may grant and whether they hold
  owner authority; `caller.independentOwner` distinguishes organization ownership
  that survives changing the caller's subscriber seat), `create()`, `update()`, `remove()` (its members move to
  Member) and `assign()` (`PATCH /me/team/:id { teamRole }`). Types:
  `TeamRoleKind`, `TeamRoleDefinition`, `TeamPermissionGroup`, `TeamRoles`,
  `TeamRoleCaller`, `CreateTeamRoleInput`, `UpdateTeamRoleInput`,
  `TeamRoleDeleted`. `TeamMember`, `TeamInvitation` and
  `TeamInvitationAccepted` gain `teamRole` (`owner` / `admin` / `member` / a
  custom key), and `team.invites.create()` accepts `teamRole`.
  `TeamMemberRoleUpdated` and `TeamMemberProductRolesUpdated` describe the
  exact member PATCH projections; refetch `team.list()` for the full row.
  `update()` and `remove()` require the opaque `expectedRevision` captured when
  editing. Revisions bind to the role instance and advance on every write,
  including renames; deleting and recreating a key cannot reuse a draft. Stale writes
  return `ROLE_VERSION_CONFLICT` (409). The editor keeps its opening baseline,
  sends only edited fields, and closes stale actions so retrying requires reopening.
  Edit, rename, permission, restore-defaults and delete actions capture an immutable
  opening snapshot. Background refreshes show a change notice without retargeting
  the action; a removed role closes its action with an explanatory sentence. Product-role
  definition and assignment writes refresh caller authority. Product settings writes
  preserve an unrelated open team-role action. Request-access and approval controls
  obey inherited read-only gates.
  The key helpers `deriveTeamRoleKey`, `customTeamRoleKeyProblem`,
  `TEAM_ROLE_KEY_PATTERN`, `RESERVED_TEAM_ROLE_KEYS` and
  `MAX_CUSTOM_TEAM_ROLES` are public and pinned to the platform rules.
  The mock transport implements role CRUD, caller authority, assignments,
  invitations and typed failures; `createMockFartherShoreClient` accepts
  a team seed for the same behaviour (`MockFartherShoreClientOptions`,
  `MockTeamOptions`). Organization owners can be seeded separately with
  `organizationOwnerUserIds`. Caller seeds contain identity only; team actions,
  owner tier and grant ceilings derive from current membership, team roles,
  direct grants and assigned product roles on every request. `rbacSettings` seeds
  the enabled default product role for members without an explicit assignment;
  settings reads and writes share that authority state. The same resolver
  checks deferred invitations. The old caller authority and `permissions` seed
  fields have been removed; seed role/member grants instead.
- Team-role caller metadata separates `actions` (what the caller may do) from
  `grantable` (the permission ceiling). Direct action grants expose authorized
  controls without widening role options or editable permissions.
- The access-request inbox uses `team:manage_rbac` independently of invitations.
  Role writes preserve invitation drafts, manual acceptance links and pending
  sends within the current team. Inherited read-only gates suppress team writes.

### Removed

- **Breaking (pre-1.0 minor):** `team.updateRole(membershipId, role)` and
  `useTeam().updateRole` are removed, as is the legacy `{ role }` input to
  `team.invites.create`. Use `team.roles.assign(membershipId, teamRole)`
  and `team.invites.create({ email, teamRole })`; the built-in keys are
  `owner`, `admin` and `member` (formerly `OWNER`, `ADMIN`, `VIEWER`).
  Call `useTeam().refetch()` after a direct assignment when using the hook.
  Member and invitation `role` remains a read-only stored tier; every row's
  `teamRole` is the authoritative team role.

### Changed

- `<FsTeam/>` is the redesigned Team page: **Members** (an invite bar with
  inline validation over one table of members and pending invites — inline
  team-role select, product-role chips, last-owner protection, two-step
  Remove / Revoke) and **Roles & permissions** (a card per team role with a
  coverage bar, per-resource chips and member count; an inline grouped
  permission editor with changed-dots, Select all / Clear all, Restore
  defaults for Admin / Member and an unsaved-change count; "+ New role" with
  the platform's key preview; delete; then the product-role block), plus the
  access-request inbox, the request-access form and component access.
  Permissions the viewer can't grant are locked ("You can only grant
  permissions you have"); a viewer with `team:read` but not
  `team:manage_rbac` sees the roles read-only. Role-write failures map to one
  clear sentence per platform error code. `FsTeam` now includes the invite
  flow; `FsTeamMembersSection` gains `onMembersChanged` and
  `FsTeamRolesSection` gains `refreshSignal` (member counts stay current).
  Standalone `TeamPanel`, `FsMemberRoles` and `FsInviteMembers` also use
  `teamRole` and live caller authority, and keep their existing layouts.

- Portal visitors no longer see platform plumbing. A request that never
  reaches the platform now throws `FartherShoreNetworkError` with "We
  couldn't connect. Check your internet connection and try again." instead of
  `Core request failed: <transport error>` and its Gateway and `fs.fetch`
  variants; the transport error stays on `cause`. A managed portal without its platform route throws
  `FartherShoreConfigError` with "This portal is temporarily unavailable.
  Please try again later." and keeps the diagnostic on `cause`. Code that
  matched the old message text must use `instanceof` instead.
- Every managed component renders failures through `toPublicMessage`: no
  `5xx` message, payment-provider error text (such as "No such customer" on
  Add funds) or render-crash message reaches the page — including a crash
  inside a product docs page, which `SafeDocsMarkdown` catches itself. Each
  says what failed and that the visitor can try again.
- `<AuditLogTable>` labels actors in product terms, in the table and the CSV,
  and keeps credentials distinguishable without database ids: the person's
  name; an API key as `API key "<name>" (<keyPrefix>…)`; a maker token as
  `Maker token ••••<last4>`; else a teammate's user id, "Business team" for
  the business's own people, and "Automated platform action" for platform
  services — never a raw `actorType:actorUserId` such as `gateway:gw-node-7`.
  `AuditLogEntry.actorCredential` (new type `AuditLogActorCredential`) carries
  the handle Core resolves.

## [0.34.0] - 2026-10-03

### Removed

- **Breaking:** the Idempotency-Key request mechanism is gone from the
  platform, so the SDK no longer sends an `idempotency-key` header.
  `CoreRequest.idempotencyKey` is removed, and so is the trailing
  `options: ServiceAccountMutationOptions` argument of
  `serviceAccounts.create()` / `serviceAccounts.update()`. Drop that argument. Repeating
  the same `create` lands on the pending approval it already opened, or
  resumes a still-pending activation of that name. It never mints a second
  credential.

## [0.33.0] - 2026-10-03

### Added

- Renamed meters read by their current name (P-FAR-58,
  `fs.meter("api_calls", { id: "requests" })`). `Meter.displayKey` carries the
  author's current name and `Meter.key` stays the meter's identity. The new
  `format.meterLabel(meter)` helper prefers a declared `display` and otherwise
  humanizes the current name, never the identity. Usage rows, rate-limit copy
  (`buildRateLimits`, `describePlanLimit(limit, meters)`) and `<FsUsageLimits>`
  now use these names. Usage history stays keyed by the identity, so a renamed
  meter still shows one continuous series.
- `UsageSnapshot.meterLabels` / `UsageData.meterLabels` and
  `UsageLimit.quantityDisplayKey` / `quantityLabel` expose the identity-keyed
  meter names that Core now returns alongside usage and limits.
- `SubscriberContext.deniedPermissions` and
  `SubscriberContext.unassignedProductPermissions` mirror Core's `/me`
  response. The auth bridge's `hasPermission()` now also honours a current
  product permission that the subscriber's roles never reviewed (the
  product-evolution default of allow), matching the gateway. Platform and
  account permissions are never default-allowed.
- `credential_authority_pending` joins `FS_DENY_CODES` and
  `FS_RETRYABLE_DENY_CODES`: a 503 returned while a credential's authority is
  being re-pressed at the edge, safe to back off and retry.

## [0.32.0] - 2026-09-15

### Fixed

- Completing SIGN-UP on a managed portal no longer leaves the visitor on the
  signed-out landing page until they press refresh (FAR-1084 follow-up; stage
  repro on Recall 2026-09-16). The satellite session recovery watched
  `__client_uat` only at mount plus a 5-second window armed by the
  `signIn()`/`signUp()` click. Sign-in's cookie lands on the first return
  document, so that fit; sign-up reaches the portal across several documents
  (email-code verification, an `sso-callback` hop, clerk-js's dev-browser
  transfer) and spent the armed window on an earlier hop, so the document the
  cookie finally landed on had nothing watching. The recovery now watches the
  cookie for as long as the portal renders signed-out, and the armed
  `fs-signin-return-pending` latch is gone.

- A hosted-auth round-trip (sign-in or sign-up) now returns to the portal with
  the `#fs-sso` hint, so the satellite boot planner runs the cross-domain
  handshake on the return document. It previously had to infer "this is an auth
  return" from `document.referrer`, which Clerk's redirect back does not
  reliably carry: measured on stage 2026-09-16 with an empty referrer, the
  planner suppressed satellite auto-sync and the visitor landed on a portal that
  was signed-out with no session to recover — a state no reload fixes, and one
  that reads to the visitor as a CTA that did nothing. The hint is
  self-limiting: the planner short-circuits when the origin already has the
  session cookie, so the extra hop happens only where the flow was stuck.

- Every public portal CTA — "Sign Up", "Log in", each plan's "Get started" —
  now navigates to the hosted auth page directly instead of asking clerk-js to
  do it. Measured on the live Recall portal (stage 2026-09-16) with clerk-js
  loaded and `Clerk.buildSignUpUrl()` returning the correct destination,
  `await Clerk.redirectToSignUp({...})` RESOLVED WITHOUT NAVIGATING — no
  console error, no request — while a plain assignment to the same URL
  navigated fine, so every CTA read as a dead button. The SDK already computed
  that URL for the clerk-js-never-loaded path, which has always worked; the
  healthy and degraded paths now share it. The clerk-js call remains as the
  fallback for a host that configured no hosted-auth URL.

- `<BillPreviewCard>` no longer reports in-flight requests as permanently
  unpriceable. The unrated-usage caveat summed `pendingEventCount` and
  `unratableEventCount` and printed the TOTAL inside the "could not be priced,
  permanently" sentence, so a number presented to the subscriber as final moved
  as traffic settled (measured on stage: 24 → 33 → 24, while the builder plane
  correctly held at 24).

### Changed

- The bill-preview unrated-usage caveat is now two quiet statements instead of
  one alarming one: `"N requests could not be priced and will not be billed."`
  for the terminal set, and `"N requests are still being priced."` for the
  in-flight set. The "contact support before treating this as your final bill"
  escalation and the `since <date>` qualifier are gone — the date was derived
  from the oldest event across BOTH sets, so it dated the permanent claim by an
  in-flight event.

### Changed — cancelling actually cancels (BREAKING)

`billing.cancelSubscription()` / `useBilling().cancel()` now PERFORM the
cancellation and return a typed result. A paid subscription is scheduled on the
provider for the end of the current billing period; the result carries
`cancelsAt`, the boundary the provider confirmed (`null` when it reported
none — never inferred). `<CancelSubscription>` shows that date in its confirm
dialog instead of navigating away, and `<BillingSummary>` renders
"Cancels on &lt;date&gt;" for as long as the cancel is pending.

Breaking: `CancelSubscriptionResult.portalRedirect` is gone and
`cancelSubscription()` no longer accepts `returnUrl` — there is no hosted page
to come back from. Previously a paid cancel redirected into the Stripe Customer
Portal and scheduled nothing, so the dialog's promise and its effect had nothing
to do with each other (stage certification finding 68).

### Changed — a scheduled cancel can be taken back, in the product (BREAKING)

Finding 68 made cancelling real but left its undo as the shape it condemned:
`POST /me/restore` answered a paid restore with a Stripe Customer Portal URL,
and no SDK component had ever called it — so a subscriber who scheduled a
cancel had no way to reverse it except "Manage billing" and hunting for
Stripe's own "Renew" button on a hosted page.

- `billing.restoreSubscription()` / `useBilling().restore()` now return a typed
  `RestoreSubscriptionResult` carrying the platform's POST-restore
  `cancelAtPeriodEnd` (`null` only when the response carried no subscription
  state to read it from — never guessed). Core lifts Stripe's
  `cancel_at_period_end` in band under a scoped idempotency key, so a
  double-clicked undo collapses onto one provider mutation.
- `<BillingSummary>` renders a **"Keep subscription"** action beside its
  "Cancels on &lt;date&gt;" notice whenever a cancel is pending. It calls the
  platform operation and re-renders off the refreshed subscription, so the
  notice disappears because the platform says the cancel is gone — never
  optimistically. A failed restore surfaces its error and leaves the notice in
  place. Gated on `subscription:restore`, the permission core enforces for the
  route (stage certification finding 68b, FAR-1100).

Breaking: `restoreSubscription()` no longer resolves to `{ raw }` alone, and
neither it nor the route accepts `returnUrl` — there is no hosted page to come
back from.

### Added — prepaid plans can be funded from the portal

- `billing.addFunds({ amountCents })` / `useBilling().addFunds(...)` starts a
  provider checkout for more prepaid balance and returns its URL. Gated by core
  on `invoice:pay`.
- `<BillingSummary>` shows the remaining prepaid balance and an "Add &lt;amount&gt;"
  action for `prepaid` / `hybrid` plans that declare a prepaid funding bucket,
  under the existing `invoice:pay` gate. An unavailable or opaque balance
  renders as "—", never as `$0`.
- `format.prepaidFundingBucket(plan)` and `format.prepaidBalanceNanos(preview)`
  expose the same two readers.
- `format.planPriceHeadline()` headlines a fee-less prepaid plan with its
  declared amount ("$25" / "each period") instead of the bare word "Prepaid"
  over "priced per the catalog" (stage certification finding 70).

## [0.31.0] - 2026-09-13

### Changed

- Test-persona browser auth is now server-owned. The SDK uses the platform
  shell's host-only HttpOnly cookie for `/me`, Gateway context-token minting,
  and logout; it no longer exchanges access keys or handoff fragments, returns
  persona session bearers, or persists them in `sessionStorage`.
- `/me` hydrates the safe persona identity, organization, and expiry metadata
  used by the managed auth layer. `FsSignIn` directs preview users to the CLI
  instead of rendering a bearer-key form.

## [0.30.0] - 2026-09-10

### Added — signed-in customer readiness is automatic

`<FartherShoreRoot>` now keeps an authenticated customer on a managed plan
picker until the selected workspace has an ACTIVE subscriber pinned to a
compiled plan. Free activation re-reads entitlement before application code is
mounted; paid checkout stays router-agnostic by returning to the current page.
Custom applications no longer need to remember to compose onboarding around
their dashboard to prevent an authenticated-but-unusable state.

Organization selection now prefers an existing subscribed workspace over an
empty implicit personal workspace while preserving an explicit user choice.
`SubscriptionContext.subscriberId` is part of the public SDK type.

### Fixed

- `PlansTable` no longer says a visitor is already enrolled merely because the
  catalog contains a free plan.
- `plans.startOnboarding()` accepts an omitted `compiledPlanId`, allowing Core
  to select the single declared `fs.free()` plan safely.
- Managed legal and docs rendering now installs `react-markdown` and
  `remark-gfm` as SDK runtime dependencies. Applications do not need to discover
  and add those implementation dependencies themselves.

## [0.29.0] - 2026-09-09

### Added — read the usage summary without the recent-activity feed

`GET /portal/.../me/usage` returns the quota summary (a Postgres aggregate)
and the recent-activity feed (an R2 SQL scan of the event archive) together,
so the fast number could not render until the slow scan finished. A surface
that only shows the counter can now skip the scan:

- `usage.summary()` sends `events=false` and no longer pays for the feed.
- `usage.snapshot(range, { includeEvents: false })` does the same while
  keeping the snapshot shape.
- New `useUsageSummary()` hook — `useUsage()` is unchanged and still returns
  both in one request, which is right for a surface that renders the events.
- The two variants use DISTINCT read-cache keys; the responses differ (one
  carries `items`), so a shared key would hand an events table a body that
  never had any.

### Added — `FsUsageSummary` accepts `pending`

An empty `summary` used to render as a confident `0 / 10,000` at `0% used`
while the read was in flight — a wrong number rather than a loading state.
Pass `pending` to show a loading line instead. Defaults to `false`, so
existing callers are unaffected.

Requires a Core that understands `?events=false`. Against an older Core the
parameter is ignored and the feed comes back as before: slower, never wrong.

## [0.28.0] - 2026-09-03

### Changed — `FsUsageLimits` is now render-gated on `usage_limit:read` (BREAKING)

`FsUsageLimits` joined the managed component map as `usage_limits` and is
wrapped in `withGate`: a viewer WITHOUT `usage_limit:read` no longer mounts
the component (previously it mounted anywhere and attempted the load, then
surfaced the API error). A consumer mounting it outside an already-gated
route now sees the resolved deny rendering (`AccessDenied` by default, or
nothing/disabled per the org's configured mode) instead of the old
error-loading card. The three mutating controls keep their own
per-control `usePermissionAction` gates. Additionally, a viewer whose
policy resolves a MOUNTING deny mode (`readOnly` / `disable`) but who
cannot read the backing data renders `AccessDenied` — the panel's list
fetch requires `usage_limit:read` server-side, so a mounted-but-unfetchable
view would be an error card, not a read-only view.

### Changed — unconfigured component denies render an AccessDenied panel (BREAKING, visual)

The default gate mode for a component with NO configured mode (no builder
`registerComponent` gateMode, no subscriber-org override) is now **per-key**
via the new `defaultGateModeFor(componentKey)`: `"denied"` for most
components, `"hide"` only for the security-sensitive set (`audit_log`,
`api_keys_panel`, `team_panel`), whose existence is the confidential fact.
Previously every unconfigured deny was `"hide"`, which made a permission miss
look like a rendering bug.

What changes visually: an embedded data component (`UsageCard`,
`BillingSummary`, a `withGate`-wrapped custom component, …) shown to a member
without its permission now renders the explicit "you don't have access" panel
instead of vanishing. The dev-portal template's component-backed route gates
stop forcing `mode="denied"` and follow the resolver instead: most denied
route visits still render the AccessDenied panel (now via the per-key
default), but the SENSITIVE routes (`/dashboard/keys`, `/audit-log`) render
NOTHING for a denied member unless the org configured a mode — their
existence is the confidential fact, and the old forced mode leaked it. A
bare `<PermissionGate permission="…">` (no `component`) still defaults to
`hide` — hiding an affordance a member cannot use stays correct.

Also: `SENSITIVE_COMPONENT_KEYS`, `isSensitiveComponentKey`, and
`defaultGateModeFor` are exported publicly, and `registerComponent` /
`unregisterComponent` / `ComponentRegistration` are re-exported from
`@farthershore/farthershore-js/components`.

## [0.27.0] - 2026-08-31

### Removed — subscriber-facing "move to latest plan" (BREAKING)

The billing redesign decoupled meters from plans, which removed the reason this
control existed. A release's `measurement_schema` is built from the
business-wide commerce manifest (every measure, meter, and route binding), so
every plan in the release cohort sees a newly declared meter — and new measures
adopt the current published rate. A subscriber whose plan spec is unchanged
stays in the new release's cohort and picks the new meter up automatically. The
old failure mode this control worked around — "the feature I want reports a
meter my pinned plan's dimension map doesn't have, so I must move plans" — no
longer exists.

- **REMOVED `MoveToLatestPlan`** and its `MoveToLatestPlanProps`.
- **REMOVED `fs.billing.migrateToLatest()`** and **`useBilling().migrateToLatest`**.
- The backing `POST /portal/businesses/:businessId/me/migrate-latest` route is
  removed from core in the same change, along with the unused
  `POST /consumer/subscriptions/:subscriptionId/migrate-latest`.

Converging a subscriber whose plan's own economics changed (price, included
allowance, funding buckets, limits) is unchanged and remains an OPERATOR action:
the builder's Users tab, or `farthershore consumer migrate-latest`. Subscribers
still change plans with `changePlan()`.

## [0.26.0] - 2026-08-30

Three efforts ship together: the billing redesign (already on `main` but never
published — it was staged as `1.0.0`, corrected here to stay on the pre-1.0
line), managed docs collections, and the uniform legal surface.

### Changed — uniform legal documents (BREAKING)

Legal documents are now fully kind-generic and authored-only. `terms` and
`privacy` have no special status: they are ordinary kinds a builder declares in
`legal/_index.yaml`, exactly like `acceptable-use` or `dpa`.

- **REMOVED `TermsOfService` and `PrivacyPolicy`** (and their prop types). Use
  `<LegalDocument kind="terms" />` — one component for every kind.
- **REMOVED the platform-terms fallback** from `LegalDocument` and `DocsLegal`,
  along with `getPlatformLegalUrl`. A legal document exists only when the
  builder authored it; the platform's terms govern the BUILDER's use of Farther
  Shore, not a subscriber's use of the builder's product, so presenting them as
  a stand-in was misleading. Unpublished documents now say so plainly.
- **Uniform routing**: every document lives at `/legal/<kind>` and `/legal`
  indexes them. New `legalDocHref` / `legalIndexHref` / `parseLegalRoute`
  helpers (plus `LEGAL_ROUTE_PREFIX`, `LegalRoute`) are the single source of the
  path shape. Hosts that linked `/terms` or `/privacy` must move to
  `/legal/terms` and `/legal/privacy`.
- **Derived link lists**: `FsFooter` and `DocsLegal` now list every published
  document instead of a fixed Terms/Privacy pair. New `useLegalDocuments()`
  exposes the same list (type `PublishedLegalDocument`).
- **Consent gate is a per-document wizard** — one step per OUTSTANDING document
  (`none`-mode and already-accepted never appear), with a single atomic submit
  at the end. New `useLegalConsentWizard()` (`UseLegalConsentWizardResult`)
  holds all behavior; the component ships no CSS and no animation JS, exposing
  `data-fs-legal-step` / `-steps` / `-action` / `-direction` and keying the step
  card by kind so a host's enter animation replays per step.

### Added — docs collections

Managed docs can now be logically separated into multiple self-contained
bundles ("collections") — e.g. narrative **Docs** alongside an **API
reference** — rendered by the default portal as a tab bar. Strictly opt-in: an
index without `collections:` parses and renders byte-identically to before.

- `_index.yaml` gains optional `collections:` (each entry: `id`, `label`,
  optional `icon` image URL, `defaultPage`, its own `navigation`) and
  `defaultCollection`. When present, top-level `navigation`/`defaultPage` move
  into the collections.
- **Collection ids are route + storage prefixes.** Page slugs become
  collection-qualified (`<id>/<slug>`, e.g. `guides/intro`): the URL is
  `/docs/guides/intro`, the R2 object is `<prefix>/guides/intro.mdx`, and a
  bare `/docs/<id>` lands on that collection's `defaultPage`. Slugs in a
  collection's `navigation` are authored collection-relative; the parser
  qualifies them.
- New headless `docs-chrome` collections layer (mirrors the language layer):
  `resolveActiveCollection`, `DocsCollectionsProvider` /
  `useDocsCollections` / `useDocsCollectionsState`, and
  `DocsCollectionSelector` — an unstyled `role="group"` of
  `aria-pressed` buttons that renders nothing at ≤ 1 collection. Ships no CSS;
  hosts style `.fs-docs-collections`.
- New exports: the pieces above plus `DocsCollection`,
  `DocsCollectionsContextValue`, `DocsCollectionSelectorProps`,
  `UseDocsCollectionsStateOptions`, and the parsed-index element type
  `BusinessDocsCollection` (alongside `BusinessDocsIndex`);
  `BusinessDocsIndex` gains `collections?` / `defaultCollection?`, and
  `BusinessDocsView` accepts `activeCollection` to scope the shell to one
  bundle.
- Parser hardening shared with the reader: page-slug path segments are
  validated (`.`/`..`/`\`/empty dropped) and a collection `icon` must be an
  absolute/root-relative/`data:` URL (bare tokens are dropped rather than
  rendered as a broken `<img>`).

### Changed — billing redesign (FAR-912)

Plans carry no money; usage money comes ONLY from Core's bill preview, computed
by the same engine that invoices.

### Added

- **`fs.billing.getBillPreview()`** → `BillPreview` (`GET /me/bill-preview`).
  A discriminated union on `disclosure`: `TransparentBillPreview` (rating
  `windows`, `totals.{ratedNanos,fundedNanos,receivableNanos}`, nanodollar
  `allowances`) | `OpaqueBillPreview` (`allowances` with kind / state /
  expiry / authored `display` only — no windows, totals, or amounts). Every
  nanodollar field is a decimal STRING. The reader fails closed: anything not
  verbatim `disclosure: "transparent"` is read as opaque.
- **`useBillPreview()`** React hook (query key `["billPreview", businessId,
organizationId]`; re-reads on every entitlement mutation and org switch).
- **`<BillPreviewCard>`** component — renders the preview and honors
  disclosure (transparent: fee, rated / covered / due, windows, allowance
  balances; opaque: allowances only, no rates or amounts).
- **`format.formatNanos(nanos, { currency, locale })`** — formats a
  decimal-string / bigint nanodollar amount with bigint arithmetic (never
  `Number()`); cent precision ≥ 1¢, up to 6 fraction digits below.
- `Plan.kind: PlanKind` — the builder's DECLARED kind (`free` | `flat` |
  `usage` | `prepaid` | `hybrid` | `trial` | `custom`), read verbatim from the
  wire. `PlanPricePresentation.kind` is now this declared kind.
- Mock mode: `GET /me/bill-preview` served from `mockBillPreviewTransparent` /
  `mockBillPreviewOpaque` (`mockState.billPreviewDisclosure` toggles).
- Test-utils mock client: `billing.getBillPreview()` returns the empty
  transparent preview.
- **`format.describePlanKind(kind)`** → `{ kind, label, billsUsage }` — the
  ONE declared-kind label map (Free / Subscription / Usage-based / Prepaid /
  Subscription + usage / Free trial / Custom) plus whether the kind bills
  usage through a commerce binding (`usage` / `prepaid` / `hybrid` /
  `custom`). `<PlansTable>`, the portal template and the dashboard all read
  it, so a plan never shows two different kind labels across screens.
  `PlanKindDescription` is exported at the root.
- **`BucketState`** — the allowance lifecycle state, mirroring Core verbatim
  (`PENDING` | `AVAILABLE` | `EXPIRY_PENDING` | `FROZEN` | `EXPIRED` |
  `CANCELLED`). `BillPreviewAllowance.state` / `OpaqueBillPreviewAllowance.state`
  are typed to it; the reader drops an allowance whose state it cannot place.
- **`NanosAmount`** = `string | null`. Every nanodollar field on the preview
  (`totals.*`, `windows[].ratedNanos`, allowance balances) is now
  `NanosAmount`: a malformed wire value (`"1e9"`, `1.5`, `null`) maps to
  `null` = unavailable, never to `"0"`, and `<BillPreviewCard>` renders it as
  "unavailable" — never as a wrong `$0`.
- `bootstrap().availableModules` derives `billing` / `usage-metered` from
  each plan's DECLARED `kind` (+ recurring fee for `billing`), never from the
  structural meter list.

### Removed

- **BREAKING: `Plan.free` is gone** — read `plan.kind === "free"`.
- **BREAKING: plan meters carry no money.** `PlanMeter` is structural
  `{ dimension, kind? }`; `price_per_unit_micros`, `included_units`, and
  `tiered` no longer exist on the wire or the domain type, and `mapPlan`
  strips anything else.
- **BREAKING: the plan classifier and every meter-money helper are deleted**
  from `format`: `classifyPlan`, `isFreePlan`, `isDeclaredFreePlan`,
  `isPayAsYouGoPlan`, `formatPriceFromMicros`, `summarizeMeterPricing`,
  `describeMeterTiers`; the `MeterTierDescription` / `MeterTierLine` types;
  `PlanPricePresentation.usageSummary`. `quotaForDimension` reads month-window
  limit rules only. `sortPlansForDisplay` / `synthesizePlanFeatures*` /
  `describePlanSummary` / `selectAutoEnrollPlan` read `plan.kind`.
- **BREAKING: `<BillEstimator>` / `BillEstimatorProps` are removed** —
  use `<BillPreviewCard>` (no re-export shim).
- The `credit_balance` managed component id is removed from
  `MANAGED_COMPONENT_DEFAULTS` (never a shipped component).

### Changed

- `<PlansTable>` badges and hides the free tier by `plan.kind`, and no longer
  renders a per-meter price list under the card.
- `presentPlanPrice` / `formatPlanPrice` headline a fee-less plan by its
  declared kind ("Free", "Usage-based", "Prepaid", "Free trial", "Custom").

## [0.25.0] - 2026-08-10

Documentation versioning removed — product docs are now single, always-latest.

### Removed

- **BREAKING: the product-docs version selector is gone.**
  `BusinessDocsVersionSelector` and the `versionHref` route helper are removed;
  docs render the latest set only. `fetchBusinessDocs` no longer reads
  `versions.json` or accepts a `releaseTag` / `historyEnabled` option, and the
  `BusinessDocs` result drops its `versions` / `currentVersion` / `currentTag`
  fields. The `BusinessDocsVersions` / `BusinessDocsVersionEntry` types and
  `parseBusinessDocsVersions` are removed.
- **BREAKING: `docsHistoryEnabled`** is removed from the boot payload types —
  there is no docs history to gate. `docsEnabled` (docs on/off) is unchanged.

### Changed

- Product docs are fetched from a single `docs/{businessId}/current/` path
  (the SDK no longer resolves `releases/{tag}/`); `/docs/releases/{tag}` routes
  are no longer produced or parsed.

## [0.24.0] - 2026-08-08

In-app notifications removed — email is the only notification channel.

### Changed

- **BREAKING: notification preferences are now email-only.**
  `NotificationPreferences.master` is a single `boolean` (was
  `{ in_app, email }`), and `categories` maps each category to a `boolean` (was a
  per-channel object). `NotificationPreferencesPatch` follows the same shape.
  `true` = opted out of email for that scope; absent/`false` = opted in.

### Removed

- **BREAKING: `NotificationChannelOptOut`** — the per-channel opt-out type is
  gone; a per-category preference is now a bare email opt-out boolean.

## [0.23.3] - 2026-08-07

Managed auth recovery, and legible ids.

### Fixed

- **A session that lapsed in the wrong window silently never bounced to
  sign-in.** `ClerkAuthBridge` installs the token provider synchronously during
  render but installs the unauthorized handler in a `useEffect`, so there is a
  real window where a request already carries a bearer while no handler is
  listening. The once-per-session recovery latch fired anyway — burning its
  budget on a no-op and leaving managed recovery permanently disabled for that
  session. It now latches only when a handler actually receives the dispatch.

- **Raw UUIDs no longer leak into the keys roster.** When no roster label
  resolves for a member or key creator, a short recognizable stub is shown
  instead of a full identifier.

## [0.23.2] - 2026-07-30

Identity edges and roster legibility.

### Fixed

- **A direct account switch wakes your data.** Clerk's fast account switch —
  identity moves with no sign-out in between — left every mounted read
  showing the previous account until an unrelated refetch. The managed
  bridge now observes the resolved user id and invalidates exactly when it
  changes. BYO hosts swapping accounts under one installed provider owe the
  same signal: call `invalidate()` (the `setTokenProvider` docs state the
  contract).
- **No more double-refetch when `getToken`'s identity changes.** The token
  bridge re-ran its uninstall/install pair on any `getToken` change —
  provider→null→provider, both wake transitions. The provider closure now
  reads through a ref and the effect only uninstalls on unmount.
- **Sign-in survives a dead Clerk.** When clerk-js fails to load, the
  signed-out fallback's Sign in action now navigates to your configured
  hosted sign-in page (with a return URL) instead of doing nothing.
- **`<ApiKeysPanel>` never shows a naked id.** A roster seat with no name
  and no email (an invite not yet completed) labels as `Member 1a2b3c4d…`
  in the mint-for picker. Pairs with the platform roster now carrying each
  member's email, so named labels appear wherever an address exists.

## [0.23.1] - 2026-07-29

The 0.23.0 wake, tamed. **Fixes a portal-breaking regression — upgrade
immediately from 0.23.0.**

### Fixed

- **Re-asserting an unchanged credential no longer refetches the fleet.**
  0.23.0 made `setSessionToken`/`setTokenProvider` wake every mounted data
  hook on EVERY call. Hosts legitimately re-assert credentials from render
  paths and effects — the managed Clerk bridge does it per render — so each
  render became a refetch burst, and composed with the boot gate below it
  could storm a portal into a blank page while exhausting the API rate
  budget. `setSessionToken` is now a no-op when the value is unchanged;
  `setTokenProvider` wakes only on install/uninstall transitions (a
  provider→provider swap still drops cached reads, as before 0.23.0).
- **`<FartherShoreRoot>` never unmounts your app after first boot.** A
  background resolve refetch (or its transient failure) used to swap the
  whole tree for the splash and back — destroying component state and
  re-running every mount effect. The boot gate now holds the last-good
  resolve: the splash and the error view appear only before the FIRST
  success.
- **A Clerk that fails to load degrades to signed-out instead of a splash
  forever.** clerk-js `load()` can reject (a dev-instance satellite
  handshake, an ad-blocker, an outage) and surfaces only as `isLoaded`
  never flipping. A watchdog inside the provider now observes clerk-react's
  error status — or an 8s deadline on any version — and renders the
  signed-out portal; data reads work, and sign-in stays one click away.

## [0.23.0] - 2026-07-29

Cache invalidation reaches the screen. **Behavior change, no API break.**

### Fixed

- **Data hooks now refetch when the session identity changes.** Busting the
  read cache only cleared the map, so reads ALREADY on screen never re-ran —
  a surface kept rendering pre-bust data until something happened to remount
  it. Two consequences, both fixed:
  - A host resolving its own token (`skipAuth` / BYO-auth) issues the first
    `/me` read before the token exists. It 401s; `setSessionToken()` lands
    moments later and busts — but nothing re-read, so `PaymentRequiredGate`
    stayed on its signed-out result and let unpaid traffic through for the
    rest of the session.
  - After `migrateToLatest()` (or cancel / restore / top-up), sibling billing
    surfaces kept showing the OLD plan. Only the hook that performed the
    mutation refreshed.

### Changed

- **Custom hooks built on `useAsync` now refetch on a session or entitlement
  change.** This is the fix above, and it is the one thing to know when
  upgrading: your `fn` runs at moments it previously did not. It must be safe
  to re-run at any time — which it already had to be, since `deps` changes and
  `refetch()` could always re-run it.
- The wake is **selective by design**, so ordinary writes stay quiet: an
  identity change or an entitlement move wakes every mounted reader; a
  resource mutation (keys, team, account) does not, because the hook that
  performed it refetches itself; an org switch does not, because org-scoped
  hooks already carry `organizationId` in their deps.

### Added

- **`fs.readCache.subscribe(listener)`** — read-cache invalidation as an
  external store, alongside the existing `fs.rateLimit` / `fs.limitState`
  stores. Every `useAsync`-backed hook subscribes automatically; reach for
  this only for state held OUTSIDE a hook (your own store or imperative
  cache) that must invalidate in step with ours.

## [0.22.0] - 2026-07-28

The free tier becomes a floor, and the control plane goes same-origin.
**Breaking.**

### Breaking

- **`<PaymentHealthBanner>` removed.** `<FartherShoreRoot>` now mounts
  `PaymentRequiredGate` itself, so a host wires nothing. A subscriber whose
  payment failed and whose plan declares no grace has had access CUT — the
  edge refuses every call — so a banner in the corner of a still-rendered app
  was the wrong shape twice over: it assumed the app still worked, and it only
  appeared if the host had remembered to mount it on the screen the subscriber
  happened to be on. The gate replaces the app entirely and sends them straight
  to Stripe's billing portal, auto-redirecting at most once per tab so a
  subscriber who backs out without paying is never trapped in a bounce loop.
- **`paymentHealth()` now reads core's real vocabulary** and gained a
  `blocked` state. It previously tested for `past_due` / `incomplete`,
  strings core never sends (the wire is `CURRENT` | `GRACE_PERIOD` |
  `OVERDUE`), so a subscriber in grace — or cut off outright — read as
  perfectly healthy and every payment-status surface showed nothing.

- **`useBoot`, `useFsAuth`, and `useOptionalFsAuth` ship from
  `@farthershore/farthershore-js/react`,** not `/components`. They are data
  bindings, not UI, and the `/react` subpath is where a host without the
  managed components can still reach them. Update imports; the hooks
  themselves are unchanged.

### Changed

- **The declared free tier is hidden from `<PlansTable>` / `<FsPricing>`.**
  A plan built with `fs.free()` is the auto-enrolment floor, not a choice —
  new subscribers land on it at first sign-in, and a cancelled paid plan
  lands back on it at period end (when the business declares one). Plan
  cards therefore show only the plans a subscriber can actually choose.
- **Cancelled subscribers can buy again.** `<OnboardingView>` routes a
  CANCELLED subscription to the plan picker (`signedOut`) instead of a dead
  app whose every call the gateway denies, and checkout components support
  the resubscribe path end to end.
- **Same-origin control plane.** On a platform-served portal the client
  resolves core through the host's own `/_fs/api` proxy when the runtime
  config says so (`window.__FS_CONFIG__.coreProxy`) — no CORS preflight, no
  third-party cookies, no platform hostname in DevTools. Zero host-app
  change; direct `coreUrl` configs behave exactly as before.
- **A managed component's failure stays in its own box.** Every managed
  component renders inside its own error boundary, so one component
  crashing (or one denied call) degrades that card, not the page.

## [0.21.1]

### Changed

- Refresh the generated contracts fingerprint after the plan
  delta-classification change. No public API change.

## [0.21.0] - 2026-07-26

Managed integrations + the feature-gate excision. **Breaking.**

- **`integrations.ts` (new): managed integration handles.** `integrationUrl(id)`
  and the `ManagedIntegration` handle (`fetch` / `transport` / `url`) call a
  builder-declared upstream through the edge, which injects the secret
  server-side. The browser receives an opaque same-origin `/_fs/secure/<id>`
  handle and never the upstream origin, the secret reference, or the injection
  config. Integration calls are platform-billable and never customer-billable.
- **`<FeatureGate>` removed** (`components/feature-gate.tsx` deleted). Feature
  membership is not an authorization source on this platform — authorization is
  route-grant based. Use `<PermissionGate>` for permission-shaped gating.
- **`<ManifestNav>` removed** (`components/manifest-nav.tsx` deleted).
- **`<Feature>` renamed to `<RoutePanel>`**, and `<UsageCard>`'s resource-limit
  variant renamed to `<ResourceLimitUsageCard>`.
- **`<MoveToLatest>` (new)** — subscriber-initiated early upgrade to the latest
  plan version.
- `entitlements` and the shared `types` surface shrank accordingly; the
  entitlement snapshot no longer carries feature membership.

## [0.20.0] - 2026-07-20

Consumer-principal key model — audit fixes to the two-kind (PERSONAL / SERVICE)
API-key surface:

- `keys.create()` / `keys.rotate()` now return the subject binding + provenance
  on the created key: `kind` (non-null, as `CreatedApiKey` already promised),
  `memberId`, `serviceAccountId`, `serviceAccountName`, and `createdBy`. Core's
  create/rotate responses previously omitted these, so `CreatedApiKey.kind` could
  be `undefined` at a non-null type. No SDK type change — the platform response is
  now honest with the existing contract.
- `keys.list()` ("Your keys") is CALLER-SCOPED server-side: a member receives
  only their OWN personal keys plus, for admins (`team:assign_product_role`),
  the org's service keys. Another member's personal-key rows are no longer
  returned. Revoking or rotating a key is authorized at member level — a
  personal key's bound member may manage it; anyone else needs the admin
  provisioning permission (this closes a gap where a non-admin could revoke a
  colleague's key).
- `<ApiKeysPanel>` personal ("Your keys") rows now offer a Rotate action
  alongside Revoke (the bound member manages their own key).

Breaking — aligned with the platform's Product → Business excision and the
variables / gateway-API cleanup:

- Gateway calls are now verb methods on `fs.route`: `fs.route.post()`, `.get()`,
  `.put()`, `.patch()`, `.delete()`, and `.fetch()` (raw escape hatch). This
  replaces `fs.feature(...)` / `fs.api`; `fs.feature` and `fs.invoke` are
  removed. The rate-limit hook is now `useRouteRateLimit`.
- Removed the publishable-variable reader (`fsVarsGet` / `fs.vars`): business
  variables are backend-only encrypted secrets injected at the edge, with no
  browser-exposure path.
- `product` → `business` naming across bootstrap/config/branding types.
- The public `createFartherShoreClient(config)` no longer accepts the
  platform-infrastructure knobs `coreUrl`, `portalHost`, `businessId`,
  `environmentId`, or `gatewayUrl`. They were never part of the builder-facing
  `FartherShoreConfig` type, but a plain-JS or `as any` caller could previously
  smuggle them through at runtime (TypeScript's excess-property check only
  rejects object literals); the public factory now **strips them at runtime**, so
  they are physically unreachable through this entry point. The edge supplies
  them via `window.__FS_CONFIG__`; a platform harness that must target a non-prod
  environment uses `createFartherShoreClientWithPlatformConfig` from
  `@farthershore/farthershore-js/internal`.

## [0.18.2] - 2026-07-18

Added mock mode: `window.__FS_CONFIG__.mock === true` (or
`createFartherShoreClient({ mock: true })`) boots the SDK against a
lazy-loaded fixture transport — a deterministic placeholder business served
in the real wire envelope shapes with auth bypassed (no Clerk), so every
portal page renders locally with no backend. Pairs with the CLI's
`frontend dev` / `frontend preview`, which default to mock mode locally.

## [0.18.1] - 2026-07-17

Fixed the portal usage card rendering an empty box for fresh subscribers on
metered plans: `quotaForDimension` now falls back to a non-tiered meter's
`included_units` when the plan has no month-window limit rule (an explicit
month-window limit still wins), and `buildMeterUsageRows` renders every
catalog meter — "0 / N included" with a progress bar, or "N this period" —
instead of dropping zero-usage/no-quota rows. Bill estimation is unchanged.

## [0.18.0] - 2026-07-17

Added SDK-owned plan catalog derivations for portal plan/pricing/grant/usage
surfaces, including display sorting, upgrade filtering, lean feature synthesis,
rate-limit summaries, primary usage summaries, structured meter tier
descriptions, bill scenario rows, capability rows, and the `usePinnedPlan()`
React hook.

## [0.17.0] - 2026-07-16

Added legal SDK components: `TermsOfService`, `PrivacyPolicy`, and
`LegalConsentGate`.

## [0.16.0] - 2026-07-14

Added a `notifications` resource (`preferences()` / `updatePreferences(patch)`)
and a `useNotificationPreferences()` hook for the per-category notification
preferences surface, plus the notification-category vocabulary
(`NOTIFICATION_CATEGORIES`, `NOTIFICATION_CATEGORY_META`,
`notificationCategoriesForPlane`) so generated frontends render the preferences
page without depending on the private contracts package.

## [0.15.0] - 2026-07-10

Zero styling, absolutely — the SDK ships behavior, markup, and class hooks;
every visual decision (theming included) lives in the host's CSS.

### Removed (BREAKING)

- The theme system: `FsThemeProvider`, `FsThemeToggle`, `useFsTheme`,
  `useOptionalFsTheme`, `FsAppearance`, the `fs-theme` localStorage key, and
  all `data-fs-theme` DOM stamping. There is no built-in dark mode; theming
  is a host-CSS decision under a selector the host owns. `FartherShoreRoot`'s
  `skipTheme` prop is now `skipAppShell` (skips the bare `.fs-app` wrapper).
- `FsBranding` — replaced by two zero-prop primitives matching the platform
  data split: `FsIcon` (uploaded `iconUrl`, else the brand-dot placeholder)
  and `FsLogo` (uploaded `logoUrl`, else the display name as text). Class
  hooks: `.fs-icon` / `.fs-icon--dot` / `.fs-logo` / `.fs-logo--text`.
- The docs styling props: `BusinessDocsTheme`, `docsThemeStyle`,
  `mergeDocsStyle`, and `BusinessDocs`'s `theme` prop — retune `--docs-*`
  custom properties in your stylesheet instead. The docs overlay portal no
  longer copies theme attributes or inline variables.
- The `@clerk/themes` optional peer (Clerk renders with its default theme;
  style it via Clerk's own appearance in your app if desired).

### Added

- `FsAppShell` — the plain `.fs-app` class-hook wrapper (no attributes, no
  inline styles), mounted by `FartherShoreRoot`.
- `FsCodeSample` — a generic, opt-in code snippet card (content-driven props,
  clipboard copy; `.fs-code*` hooks). Nothing renders it by default.
- The favicon default mark for products with no uploaded icon is colored by
  the HOST stylesheet's resolved `--fs-color-brand` (the one variable the SDK
  reads; a favicon is the one surface CSS cannot paint). No host brand token
  → nothing is generated.
- `BusinessDocs` sets the tab title from the product's `displayName`
  (`Documentation · <name>`), never a hardcoded product-type assumption.

### Changed

- `FsSplash` no longer reads theme state or paints inline colors — the boot
  splash is styled entirely by the host's `.fs-boot-splash*` rules.
- Default-surface copy is product-type-agnostic (no API assumptions), and
  everything business-specific renders from resolved product data.

## [0.14.0] - 2026-07-08

Headless SDK — the package now ships **zero CSS**.

### Changed (BREAKING)

- The managed components are fully headless: they render markup with stable
  `.fs-*` class names and carry no styling of their own. The package no longer
  ships or exports any stylesheet — the two component-CSS subpath exports are
  **removed**, `sideEffects` is `false`, and no CSS is emitted into `dist/`.
- All default styling moved into the provisioned frontend repo as plain,
  editable CSS (`src/styles/components.css` + `src/styles/docs.css`), imported
  locally. Consumers style the `.fs-*` class hooks (and the `--fs-*` CSS
  variable tokens the components read) themselves — edit, extend, or replace
  freely. See the template's `STYLING.md`.
- Components carry no static inline styles (guard-tested); the only inline
  styles left are data-driven (usage-bar `--fs-bar-pct`, a11y
  `display: contents` wrappers).
- The default skin (in the provisioned repo, not this package) defaults the
  brand to the platform cyan (`#0891b2` light / `#22d3ee` dark) instead of
  the old indigo, with the derived gradient sweeping cyan→lime.

## [0.13.0] - 2026-07-08

Granular key permissions in the managed key surface.

### Added

- `keys.create` + `useApiKeys` thread `roleKeys` and `restrictedPermissions`;
  `ApiKeysPanel` exposes role-binding + per-verb restriction (fed by
  `rbac.catalog()`) on RBAC-enabled orgs. RBAC-off orgs keep the simple form.

### Fixed

- RBAC grant context (enabled flag, roles, catalog) re-keys on the active
  organization — no stale form state after an org switch.

## [0.12.0] - 2026-07-06

Unified Authorization — permission gating as a first-class UI primitive.

### Added

- `usePermissionGate(permission)` + `<PermissionGate permission mode fallback>`
  (`hide | disable | readOnly | fallback`): declarative RBAC gating for ANY
  component — managed template or fully custom builder UI — with a
  no-flash `loading` status until the auth claim resolves. `disable` renders
  a real `<fieldset disabled>` with `inert` (applied via ref, React 18 + 19
  compatible); `readOnly` exposes `PermissionReadOnlyContext`.
- `<AccessDenied variant requiredPermission onRequestAccess>` — the deny
  surface that names the missing `<subject>:<verb>`.
- Component self-gating: SDK data components gate on their own permission key
  (`componentPermission` map — `audit_log:read`, `team:read`, `apikey:read`,
  …), overridable by prop.
- `useFsAuth()` exposes `authzLoaded`; `hasPermission` now evaluates the
  canonical `permissionSatisfies` rule (`*` / `<subject>:*` / exact) plus the
  `permissionWithin` subset-check parity.
- Deny codes: `permission_denied`, `permission_unresolved`, and
  `context_unverified` join the typed gateway deny-code set.

## [0.11.0] - 2026-07-04

Managed RBAC frontend.

### Added

- `useFsAuth()` now returns `{ roles, permissions, hasPermission }` (from
  `/portal/me`) for UX-level gating — the edge remains the enforcement boundary.
- `requirePermission` prop on `<AuthGuard>`.
- RBAC client methods (org RBAC settings, role CRUD, member role assignment)
  and the audit-log **"Access control"** category in `<AuditLogTable />`.

### Fixed

- Clerk dev-instance satellite-login session recovery — auto-recovers the
  "click login → had to refresh to see the portal" case (one-shot, cookie-gated,
  no-op on the primary domain).

## [0.10.0] - 2026-07-02

Frontend SDK ergonomics redesign — the headless client + hooks are now the
default surface and the styled portal is an opt-in layer.

### Changed (BREAKING)

- **`productId` → `businessId`** across the public surface (config,
  `ClientContext`, resources, hooks, params). No `productId` remains in the
  public API.
- **Ecosystem hook shape:** every data hook returns
  `{ data, error, isLoading, isError, isSuccess, refetch, queryKey }`. The bare
  `loading` field and `refresh` alias are removed (use `isLoading` / `refetch`).
- **`/errors` subpath:** the full error taxonomy + parse/predicate helpers moved
  to `@farthershore/farthershore-js/errors`. The root re-exports only
  `FartherShoreError`, `FartherShoreApiError`, `LimitExceededError`,
  `FartherShoreRateLimitedError`, and `FartherShoreConfigError`.
- **`format` namespace:** the catalog display/derivation helpers are grouped
  under `format` (`import { format } from "@farthershore/farthershore-js"`);
  they are no longer flat root exports.
- Removed the SSR/`createServerClient` surface (platform is browser-only).

### Added

- **Zero-config client:** `createFartherShoreClient()` with no args on-platform
  (lazy `window.__FS_CONFIG__`, `businessId` discovered from the portal host);
  manual `{ coreUrl, portalHost, businessId, getToken }` is a documented
  dev/test escape hatch.
- **`fs.fetch(url, opts)`** drop-in secure fetch with a client-side variable
  registry + `PROVIDER_CATALOG` host inference.
- **`/react`:** prop-free `<FartherShoreProvider>`; `useReadScope()`;
  `useFetch()`; a TanStack-Query / SWR adapter (`fsQueryOptions`,
  `createFsFetcher`) with no runtime dependency on either library.
- **Composable components:** data components render under a bare
  `<FartherShoreProvider>` (no forced `FartherShoreRoot`);
  `PlansTable`/`UsageCard` gain `renderRow`, `BillingSummary` gains
  `slots.actions`; themeable z-index via `--fs-*-z` CSS variables.
- **`FartherShoreRoot`** is now a composition of `FsBootGate` /
  `FsAuthProvider` / `FsThemeProvider` with `skipAuth` / `skipTheme` /
  `skipBootGate` flags.
- **`/test-utils` subpath:** `createMockFartherShoreClient`,
  `<FartherShoreTestProvider>`, and typed error builders
  (`mockLimitExceeded` / `mockRateLimited` / `mockApiError`).

### Fixed

- `<OrgSwitcher>` read a non-existent `organizationName` field and showed raw
  organization ids; it now reads the `name` field the platform actually sends.
- `fs.fetch` variable resolution no longer silently hands a lone host-less
  variable to a call targeting a _different_ recognized provider host (e.g. a
  sole `STRIPE_SECRET_KEY` against `api.openai.com`) — it throws
  `FartherShoreConfigError` on that ambiguity, as documented.
- `sideEffects` now allowlists `*.css` (was `false`), so webpack-based
  consumers no longer tree-shake away the component side-effect stylesheets in
  production builds. (Superseded in 0.13.0 — the SDK ships no CSS.)

## [0.9.0] - 2026-06-29

### Changed (BREAKING)

- Removed the no-code theming surface as part of the platform/repo branding
  separation: `FsAppearance` is trimmed to `{ theme, brandColor, variables }`
  (the `fontFamily`/`radius`/`density`/`colorScheme` dimensions and the
  `FsFontFamily`/`FsRadius`/`FsDensity`/`FsColorScheme` types are gone), and
  `BusinessAppearance` + `primaryColor` are dropped from the branding/bootstrap
  types. Theme color is now the hardcoded base token `--fs-color-brand: #6366f1`;
  fonts/radius/density are editable template CSS. Light/dark mode + the
  `variables` escape hatch are unchanged.

### Added

- `<CodeGroup>` component: a tabbed code block container for the docs surface.
- Open-languages docs boot: the SDK now accepts and forwards an
  `openLanguages` hint to the docs primitives so the builder's configured
  language tabs open on first load.
- `docsEnabled` boot bit: bootstrapped `Business` now carries a `docsEnabled`
  flag; the docs surface renders only when this is `true`.

## [0.8.7] - 2026-06-28

### Fixed

- Best-effort authenticated reads (`/me/*` etc.) no longer trip the
  `onUnauthorized` redirect on a transient 401: a `recoverAuth` transport flag
  lets those reads fail soft instead of bouncing the portal through sign-in
  (fixes the dev-portal `/docs` auth loop).

## [0.8.6] - 2026-06-28

### Fixed

- Treat the clean return after a failed Clerk development-browser
  `__clerk_db_jwt` transfer as terminal. Hosted portals now suppress satellite
  auto-sync after that failed handoff instead of re-entering the platform
  sign-in loop.

## [0.8.5] - 2026-06-28

### Fixed

- Disabled Clerk satellite auto-sync after terminal signed-out handoff returns
  on hosted portals. Repeated `#fs-sso`, `__clerk_db_jwt`, or
  `__clerk_synced` returns now load locally instead of giving Clerk another
  automatic primary-domain bounce.

## [0.8.4] - 2026-06-28

### Fixed

- Bounded the Clerk development-browser `__clerk_db_jwt` transfer path on
  satellite portals. A repeated failed transfer now marks the URL synced and
  stops the portal from looping between the portal host and platform sign-in.

## [0.8.3] - 2026-06-28

### Added

- Published the docs/API reference component surface used by generated customer
  frontends: `<BusinessDocs />`, `<BusinessApiReference />`, docs language
  controls, page-body primitives, and the related public types.

### Fixed

- Republished the `Bootstrap.business` type shape expected by the current
  dev-portal template so standalone generated frontend builds typecheck and
  bundle outside the monorepo.

## [0.8.2] - 2026-06-24

### Changed

- Release guidance now treats `@farthershore/farthershore-js`,
  `@farthershore/business`, and `@farthershore/backend` as independently
  versioned packages. Historical releases below describe the temporary grouped
  publishing policy that was in effect for those versions.

- Temporary grouped release `0.8.1` → `0.8.2`, republishing the SDK family in
  sync with the branch HEAD. This release lands the CLI-complete product lifecycle
  (first-class `product publish` with auto-semver, `product status`, operate
  `plan migrate`), the migration→operate refactor (the declarative `@Migration`
  decorator was removed from `@farthershore/business`), and the BYO-backend V1
  simplification (two transport modes `direct` + `tunnel`; mTLS removed).
  `@farthershore/farthershore-js` itself is unchanged behaviourally; the bump
  kept the published family versions aligned under the temporary REL-1 policy.

## [0.8.1] - 2026-06-23

### Fixed

- **`startOnboarding` cache/token bust.** The onboarding helper now invalidates
  the cached session/token after kicking off onboarding, so the next call sees
  the freshly-provisioned state instead of a stale read.

### Changed

- Temporary grouped release `0.8.0` → `0.8.1` to republish shipped drift since
  the `0.8.0` cut. Companion SDK fixes in this family release:
  `@farthershore/backend` route-canon `{rest}` → `{__fs_rest}` parity plus
  HEAD-route reflection; `@farthershore/business` inherited-decorator-config
  guard.

## [0.8.0] - 2026-06-22

### Changed

- **Temporary grouped SDK publish.** `@farthershore/farthershore-js`,
  `@farthershore/business`, and `@farthershore/backend` were published at one
  shared version (`0.8.0`) for this release. The frontend SDK jumped `0.2.0` →
  `0.8.0` to align with the temporary family floor.

### Added

- `X-FS-SDK-Version` request header on every Core call — a one-way client
  annotation (value = the SDK version) for platform observability. The platform
  does not branch on it.
- A compat fingerprint (`CONTRACTS_FP`) is stamped into the generated catalog
  types — a stable hash over the canonical `@farthershore/contracts` DTO set so
  CI can detect when an SDK projection drifts from contracts.
- The resolve/bootstrap DTO now carries an additive `schemaVersion` for future
  negotiation (read tolerantly; absent = `1`).

## [0.2.0] - 2026-06-18

### Added

- Usage events now expose `dimensions`, a canonical per-event meter map keyed by
  the product's declared meters. `requests` and `tokens` remain convenience
  aliases for existing displays, but custom meters such as credits, seats, or
  compute units no longer need SDK changes to appear in portal usage data.

## [0.1.15] - 2026-06-10

### Added

- **Default favicon for products without an uploaded icon.** The Root now
  generates a monogram mark (the product's initial on its brand color, canvas
  PNG with an SVG fallback) and applies it as the favicon when
  `branding.iconUrl` is unset — instead of leaving the browser's blank
  default page icon. It only ever replaces a placeholder (a missing link, the
  template's `data:,`, or a previous monogram), so custom builds shipping
  their own favicon are never clobbered. `<FsSplash/>` and the template's
  inline boot splash show the same monogram in place of the neutral dot.
  (`monogram.ts` — `productMonogramDataUri` / `applyProductFavicon`.)

## [0.1.14] - 2026-06-10

### Changed

- **Satellite portals no longer redirect public visitors.** clerk-js v5
  auto-syncs a satellite with the primary domain on every document load that
  has no local session — bouncing every anonymous visit through the primary
  sign-in page (portal → sign-in → portal, three paints). The new satellite
  boot planner (`satellite-boot.ts`) pre-marks the URL `__clerk_synced=true`
  before clerk-js loads, so public pages render instantly with zero redirects.
  An explicit "Sign in" click still round-trips through the primary and
  completes silently when a platform session exists.
- A `#fs-sso` URL fragment (appended by trusted platform surfaces, e.g. the
  dashboard's "Open portal" links) now triggers the handshake **before
  clerk-js loads** — and in the dev-portal template, before first paint — so
  opening a portal from the dashboard lands signed in with one quiet hop
  instead of multiple full-page flashes.
- Removed the dead `SatelliteAutoSync` reload hack (clerk-js v5 redirects
  during `load()`, before `isLoaded` ever turns true — the effect never ran).

### Added

- `FsAuth.pendingSsoRedirect` — true while the page is navigating to the
  primary for the SSO handshake; hosts keep their splash up instead of
  flashing the signed-out portal.
- `<FsSplash/>` — the branded boot splash (product mark + name from the
  edge-injected branding, theme-aware before providers mount). Used by
  `<FartherShoreRoot>`'s resolve gate; exported for host apps.
- `FS_SSO_FRAGMENT` constant for platform surfaces that build portal links.

## [0.1.1] - 2026-06-09

### Added

- `createServerClient()` — a documented SSR/server entry point (explicit `portalHost` + injectable `fetch` + per-request `getToken`; no `window`/`location` assumption).
- Request cancellation: the read methods (`auth.getSession`, `keys.list`, `usage.*`, `billing.subscription`/`creditBalance`) accept `{ signal }`, and the React hooks abort the in-flight request on unmount / dep-change.
- `FartherShoreAbortError` — mapped from a fetch `AbortError`; ignored by the hooks (a cancelled read is never a user-facing error).
- `FartherShoreConfigError` for construction/misconfiguration; an ESLint guard on `src/**` ensures every failure stays a typed `FartherShore*` error.
- Contract **drift-detection** test that guards the SDK's mapped shapes against `@farthershore/contracts` (compile-time + runtime), plus exhaustive unit coverage (35 → 65 tests) and a tree-shaking verification test.
- Docs: Getting Started, Versioning & stability sections, and this CHANGELOG.

## [0.1.0] - 2026-06-08

### Added

- Initial public release: a framework-agnostic client + `/react` hooks + `catalog.ts` display helpers; the `auth` (Clerk `setToken` + persona `signIn`), `keys`, `usage`, `billing`, `plans`, `product`, and Gateway `feature()` resources. ESM, tree-shakeable (`sideEffects: false`), with the domain types re-exported from the `/react` subpath.

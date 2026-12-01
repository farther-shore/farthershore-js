// The dependency graph every customer frontend is checked against: what a
// customer must be able to see or do, and why.
//
// Two ideas, declared once:
//  - what the product sells decides what must be reachable (a metered product
//    shows usage; a paid plan shows the plan, the billing records and a way
//    to cancel);
//  - anything a customer can create they must be able to see and remove.
//
// Each node lists the parts that provide it. `parts` are the thing itself
// wherever they are written. `defaults` are parts and default components that
// carry it only when written with no children (`<ApiKeys.Row />`): give one
// children and you name the inner part yourself. Every `defaults` entry was
// checked against the source of that part or component.
//
// THE RULE for which list a part goes in: if content a caller passes
// (`children`, a function child, a `render` that drops the content) can
// replace what makes the part provide the node, it is a `default`.
//  - A CONTROL is the element with the handler. Its children are only a
//    label, so a button stays a `part` whatever it says.
//  - Something SHOWN (a list, a row, a value, the plan) is its content. Every
//    part can have its content replaced (`<Usage.Rows>{() => null}</…>`,
//    `<Billing.Plan>Soon</…>`), so a node that is shown has NO `parts`: it is
//    provided by a default left with its default content, down to the part
//    that prints the thing (`<Usage.RowValue />`), or by your own element
//    marked `data-fs-satisfies`.
// `dependency-graph-integrity.test.ts` holds every `parts` entry to this: it
// must be a `<button>` part, or be exempted there with the reason.
//
// A list or a row with its content replaced provides nothing, but the
// frontend still has that list. Those are the node's `holders`: they keep
// the rules that START from the node applying (a members list you fill
// yourself still needs a way to remove a member).
//
// Not in `defaults` on purpose:
//  - `Plans.Card`: its `pricing` variant renders no purchase button;
//  - `FartherShoreApp` outside `plan-purchase`: `renderDashboard` replaces the
//    dashboard that carries the other nodes.
//
// A control that asks first ("Revoke" → "Revoke this key? Confirm / Cancel")
// does nothing by itself: the click moves the flow to a confirm step that a
// SEPARATE part renders. Each such pair has a `…-confirm` node, required by a
// `part` rule: it applies where the frontend writes the asking button itself,
// not where a default arrangement (which carries both) or the builder's own
// marked element provides the control.
//
// The part that renders a confirm step is a WRAPPER: its two buttons are its
// default children, so `<Team.MemberRemoveConfirm>Soon</…>` confirms nothing.
// A wrapper is therefore a `default` (credited only with no children), and
// the confirming button inside it is the `part`, where the family exports it
// as one (`ApiKeys.RevokeConfirmButton`). The team page's three wrappers
// render their buttons themselves, so those nodes have no `parts`: replace a
// wrapper's children there and you mark your own confirming button
// `data-fs-satisfies`. The same holds for any part whose children carry the
// thing (`Team.RoleCreateForm`: the form's own body is what creates).
//
// Not paired, because nothing can be
// left without its confirm step:
//  - `Account.Erasure.EraseButton`: `Account.Erasure.Root` mounts the confirm
//    step itself when the arrangement has none;
//  - `Account.CancelEntry`: it always renders the whole cancel control;
//  - `Team.RosterRemoveButton`, `Team.InvitesRevokeButton`,
//    `UsageLimits.RemoveButton`: they act at once.
//
// `scripts/gen-parts-contract.mjs` publishes this graph as the `dependencies`
// section of `parts-contract.json`.
/** The default components that arrange the whole team page, or its members
 *  half. */
const TEAM_PAGES = ["FsTeam", "FsTeamMembersSection"];
const ROLE_PAGES = [
    "FsTeam",
    "FsTeamRolesSection",
    "FsRoleEditor",
    "FsAccessControl",
];
/** The default components that arrange the team page's members table. */
const TEAM_MEMBER_TABLES = [
    "Team.MembersBody",
    "Team.MembersTable",
    ...TEAM_PAGES,
];
const nodes = {
    /* ── What the product sells ──────────────────────────────────── */
    "usage-view": {
        label: "a view of the customer's usage this period",
        parts: [],
        defaults: [
            "Usage.Rows",
            "Usage.Row",
            "Usage.RowValue",
            "Usage.Meters",
            "Usage.MeterRows",
            "Usage.Meter",
            "Usage.MeterValue",
            "Usage.Body",
            "Usage.SummaryBody",
            "UsageCard",
            "FsUsageSummary",
            "MeterUsageRows",
        ],
        fix: "Add `<UsageCard />`, or place `<Usage.Rows />` inside `<Usage.Root>`.",
    },
    "current-plan": {
        label: "the plan the customer is on",
        parts: [],
        defaults: ["Billing.Plan", "Billing.Root", "BillingSummary"],
        fix: "Add `<BillingSummary />`, or place `<Billing.Plan />` inside `<Billing.Root>`.",
    },
    "billing-records": {
        label: "a way to reach invoices and the payment method",
        parts: ["Billing.ManageButton"],
        defaults: ["Billing.Root", "BillingSummary"],
        fix: "Add `<BillingSummary />`, or place `<Billing.ManageButton />` inside `<Billing.Root>`.",
    },
    "subscription-cancel": {
        label: "a way to cancel the subscription",
        parts: ["Cancel.Trigger", "Account.CancelEntry"],
        defaults: ["CancelSubscription"],
        fix: "Add `<Account.CancelEntry />` to the account or billing page.",
    },
    "subscription-cancel-confirm": {
        label: "the step that confirms cancelling the subscription",
        parts: ["Cancel.ConfirmButton", "Account.CancelEntry"],
        defaults: ["CancelSubscription"],
        fix: "Add `<Cancel.ConfirmButton />` inside a `<Cancel.Dialog>` in the same `<Cancel.Root>`, or use `<Account.CancelEntry />`.",
    },
    "data-export": {
        label: "a way for the customer to download their data",
        parts: ["Account.DataExport.Button"],
        defaults: ["Account.DataExport.Root", "FsCustomerDataExport"],
        fix: "Add `<Account.DataExport.Root />` to the account page.",
    },
    "data-erasure": {
        label: "a way for the customer to delete their data",
        parts: ["Account.Erasure.EraseButton"],
        defaults: ["Account.Erasure.Root", "FsCustomerDataErasure"],
        fix: "Add `<Account.Erasure.Root onCompleted={…} />` to the account page.",
    },
    "email-preferences": {
        label: "a way to choose which emails the customer gets",
        parts: ["Account.EmailPreferences.Toggle"],
        defaults: [
            "Account.EmailPreferences.Root",
            "Account.EmailPreferences.Master",
            "Account.EmailPreferences.Categories",
            "Account.EmailPreferences.Category",
            "FsNotificationPreferences",
        ],
        fix: "Add `<Account.EmailPreferences.Root />` to a settings page.",
    },
    /* ── API keys ────────────────────────────────────────────────── */
    "key-create": {
        label: "a control that creates an API key",
        parts: ["ApiKeys.CreateButton"],
        defaults: ["ApiKeysPanel"],
        fix: "Place `<ApiKeys.CreateButton />` inside `<ApiKeys.Root>`.",
    },
    "key-list": {
        label: "the list of the customer's API keys",
        parts: [],
        defaults: ["ApiKeys.List", "ApiKeys.Row", "ApiKeys.Prefix", "ApiKeysPanel"],
        holders: ["ApiKeys.List", "ApiKeys.Row"],
        fix: "Add `<ApiKeysPanel />`, or place `<ApiKeys.List />` inside `<ApiKeys.Root>`.",
    },
    "key-revoke": {
        label: "a way to revoke an API key",
        parts: ["ApiKeys.RevokeButton"],
        defaults: ["ApiKeys.Row", "ApiKeys.List", "ApiKeysPanel"],
        fix: "Add `<ApiKeys.RevokeButton />` and `<ApiKeys.RevokeConfirm />` inside each `<ApiKeys.Row>`, or leave `<ApiKeys.Row />` without children.",
    },
    "key-revoke-confirm": {
        label: "the step that confirms revoking an API key",
        parts: ["ApiKeys.RevokeConfirmButton"],
        defaults: [
            "ApiKeys.RevokeConfirm",
            "ApiKeys.Row",
            "ApiKeys.List",
            "ApiKeysPanel",
        ],
        fix: "Add `<ApiKeys.RevokeConfirm />` beside `<ApiKeys.RevokeButton />` in each `<ApiKeys.Row>`.",
    },
    "key-rotate-confirm": {
        label: "the step that confirms rotating an API key",
        parts: ["ApiKeys.RotateConfirmButton"],
        defaults: [
            "ApiKeys.RotateConfirm",
            "ApiKeys.Row",
            "ApiKeys.List",
            "ApiKeysPanel",
        ],
        fix: "Add `<ApiKeys.RotateConfirm />` beside `<ApiKeys.RotateButton confirm />` in each `<ApiKeys.Row>`.",
    },
    "key-reveal": {
        label: "the place that shows a new secret, once",
        parts: [],
        defaults: ["ApiKeys.RevealValue", "ApiKeys.Reveal", "ApiKeysPanel"],
        holders: ["ApiKeys.RevealValue"],
        fix: "Place `<ApiKeys.Reveal />` inside `<ApiKeys.Root>`: it appears only while a new secret is on screen.",
    },
    "key-reveal-copy": {
        label: "a button that copies the new key's secret",
        parts: ["ApiKeys.RevealCopyButton"],
        defaults: ["ApiKeys.Reveal", "ApiKeysPanel"],
        fix: "Add `<ApiKeys.RevealCopyButton />` inside `<ApiKeys.Reveal>`, or leave `<ApiKeys.Reveal />` without children.",
    },
    "service-account-create": {
        label: "a control that creates a service account",
        parts: ["ApiKeys.ServiceAccountCreateButton"],
        defaults: ["ApiKeys.ServiceAccountForm", "ApiKeysPanel"],
        fix: "Place `<ApiKeys.ServiceAccountForm />` inside `<ApiKeys.ServiceAccounts>`.",
    },
    "service-account-list": {
        label: "the list of the organization's service accounts",
        parts: [],
        defaults: [
            "ApiKeys.ServiceAccountsList",
            "ApiKeys.ServiceAccount",
            "ApiKeys.ServiceAccountName",
            "ApiKeysPanel",
        ],
        holders: ["ApiKeys.ServiceAccountsList", "ApiKeys.ServiceAccount"],
        fix: "Place `<ApiKeys.ServiceAccountsList />` inside `<ApiKeys.ServiceAccounts>`.",
    },
    "service-account-revoke": {
        label: "a way to revoke a service account",
        parts: ["ApiKeys.ServiceAccountRevokeButton"],
        defaults: [
            "ApiKeys.ServiceAccountActions",
            "ApiKeys.ServiceAccount",
            "ApiKeys.ServiceAccountsList",
            "ApiKeysPanel",
        ],
        fix: "Add `<ApiKeys.ServiceAccountActions />` inside each `<ApiKeys.ServiceAccount>`, or leave `<ApiKeys.ServiceAccount />` without children.",
    },
    "service-account-revoke-confirm": {
        label: "the step that confirms revoking a service account",
        parts: ["ApiKeys.ServiceAccountRevokeConfirmButton"],
        defaults: [
            "ApiKeys.ServiceAccountRevokeConfirm",
            "ApiKeys.ServiceAccountActions",
            "ApiKeys.ServiceAccount",
            "ApiKeys.ServiceAccountsList",
            "ApiKeysPanel",
        ],
        fix: "Add `<ApiKeys.ServiceAccountRevokeConfirm />` beside `<ApiKeys.ServiceAccountRevokeButton />` in each `<ApiKeys.ServiceAccount>`.",
    },
    /* ── Team ────────────────────────────────────────────────────── */
    "team-invite-send": {
        label: "a control that sends a team invitation",
        parts: ["Team.InviteSubmit", "Team.InvitesSendButton"],
        defaults: [
            "Team.InviteForm",
            "Team.InvitesForm",
            ...TEAM_PAGES,
            "FsInviteMembers",
            "FsAccessControl",
        ],
        fix: "Place `<Team.InviteForm />` inside `<Team.Members>`.",
    },
    "team-invite-list": {
        label: "the list of pending team invitations",
        parts: [],
        defaults: [
            "Team.MembersBody",
            "Team.InviteRow",
            "Team.InviteIdentity",
            "Team.InvitesPendingList",
            "Team.InvitesPending",
            "Team.InvitesPendingSummary",
            "Team.MembersTable",
            ...TEAM_PAGES,
            "FsInviteMembers",
            "FsAccessControl",
        ],
        holders: [
            "Team.MembersBody",
            "Team.InviteRow",
            "Team.InvitesPendingList",
            "Team.InvitesPending",
        ],
        fix: "Add `<Team.MembersTable />` inside `<Team.Members>`, or `<Team.InvitesPendingList />` inside `<Team.Invites>`.",
    },
    "team-invite-revoke": {
        label: "a way to revoke a pending team invitation",
        parts: ["Team.InviteRevokeButton", "Team.InvitesRevokeButton"],
        defaults: [
            "Team.InviteActions",
            "Team.InviteRow",
            "Team.MembersBody",
            "Team.MembersTable",
            "Team.InvitesPending",
            "Team.InvitesPendingList",
            ...TEAM_PAGES,
            "FsInviteMembers",
            "FsAccessControl",
        ],
        fix: "Add `<Team.InviteActions />` inside each `<Team.InviteRow>`, or leave `<Team.InviteRow />` without children.",
    },
    "team-invite-revoke-confirm": {
        label: "the step that confirms revoking a team invitation",
        parts: [],
        defaults: [
            "Team.InviteRevokeConfirm",
            "Team.InviteActions",
            "Team.InviteRow",
            ...TEAM_MEMBER_TABLES,
        ],
        fix: "Add `<Team.InviteRevokeConfirm />` beside `<Team.InviteRevokeButton />` in each `<Team.InviteRow>`.",
    },
    "team-member-list": {
        label: "the list of team members",
        parts: [],
        holders: [
            "Team.MembersBody",
            "Team.MemberRow",
            "Team.RosterList",
            "Team.RosterRow",
            "MemberRoles.Table",
            "MemberRoles.Member",
        ],
        defaults: [
            "Team.MembersBody",
            "Team.MemberRow",
            "Team.MemberIdentity",
            "Team.RosterList",
            "Team.RosterRow",
            "Team.RosterIdentity",
            "MemberRoles.Table",
            "MemberRoles.Member",
            "MemberRoles.MemberName",
            "Team.MembersTable",
            ...TEAM_PAGES,
            "TeamPanel",
            "FsMemberRoles",
            "FsAccessControl",
        ],
        fix: "Place `<Team.MembersTable />` inside `<Team.Members>`.",
    },
    "team-member-remove": {
        label: "a way to remove a team member",
        parts: [
            "Team.MemberRemoveButton",
            "Team.RosterRemoveButton",
            "MemberRoles.RemoveButton",
        ],
        defaults: [
            "Team.MemberActions",
            "Team.MemberRow",
            "Team.MembersBody",
            "Team.MembersTable",
            "Team.RosterActions",
            "Team.RosterRow",
            "Team.RosterList",
            "MemberRoles.Member",
            "MemberRoles.Table",
            ...TEAM_PAGES,
            "TeamPanel",
            "FsMemberRoles",
            "FsAccessControl",
        ],
        fix: "Add `<Team.MemberActions />` inside each `<Team.MemberRow>`, or leave `<Team.MemberRow />` without children.",
    },
    "team-member-remove-confirm": {
        label: "the step that confirms removing a team member",
        parts: [],
        defaults: [
            "Team.MemberRemoveConfirm",
            "Team.MemberActions",
            "Team.MemberRow",
            ...TEAM_MEMBER_TABLES,
        ],
        fix: "Add `<Team.MemberRemoveConfirm />` beside `<Team.MemberRemoveButton />` in each `<Team.MemberRow>`.",
    },
    "member-roles-remove-confirm": {
        label: "the step that confirms removing a member in the roles table",
        parts: ["MemberRoles.RemoveConfirmButton"],
        defaults: [
            "MemberRoles.RemoveConfirm",
            "MemberRoles.Member",
            "MemberRoles.Table",
            "FsMemberRoles",
            "FsAccessControl",
        ],
        fix: "Add `<MemberRoles.RemoveConfirm />` beside `<MemberRoles.RemoveButton />` in each `<MemberRoles.Member>`.",
    },
    "team-role-create": {
        label: "a control that creates a role",
        parts: [
            "Team.RoleCreateButton",
            "Team.ProductRoleCreateButton",
            "AccessControl.NewRoleButton",
        ],
        defaults: [
            "Team.RoleCreateForm",
            "Team.ProductRolesActions",
            ...ROLE_PAGES,
        ],
        fix: 'Place `<Team.RoleCreateButton />` and `<Team.RoleCreateForm scope="team" />` inside `<Team.Roles>`.',
    },
    "team-role-list": {
        label: "the list of roles",
        parts: [],
        defaults: [
            "Team.RoleList",
            "Team.ProductRoleList",
            "Team.RoleCard",
            "AccessControl.RoleList",
            "AccessControl.Role",
            "AccessControl.RoleSummary",
            ...ROLE_PAGES,
        ],
        fix: "Place `<Team.RoleList />` inside `<Team.Roles>`.",
    },
    "team-role-delete": {
        label: "a way to delete a role",
        parts: ["Team.RoleDeleteButton", "AccessControl.DeleteRoleButton"],
        defaults: [
            "Team.RoleActions",
            "Team.RoleCard",
            "Team.RoleList",
            "Team.ProductRoleList",
            "AccessControl.RoleActions",
            "AccessControl.Role",
            "AccessControl.RoleList",
            ...ROLE_PAGES,
        ],
        fix: "Add `<Team.RoleActions />` inside each `<Team.RoleCard>`, or leave `<Team.RoleList />` without children.",
    },
    "team-role-delete-confirm": {
        label: "the step that confirms deleting a role",
        parts: [],
        defaults: [
            "Team.RoleDeleteConfirm",
            "Team.RoleActions",
            "Team.RoleCard",
            "Team.RoleList",
            "Team.ProductRoleList",
            "FsTeam",
            "FsTeamRolesSection",
        ],
        fix: "Add `<Team.RoleDeleteConfirm />` beside `<Team.RoleDeleteButton />` in each `<Team.RoleCard>`.",
    },
    "access-role-delete-confirm": {
        label: "the step that confirms deleting a role in the role editor",
        parts: ["AccessControl.DeleteRoleConfirmButton"],
        defaults: [
            "AccessControl.DeleteRoleConfirm",
            "AccessControl.RoleActions",
            "AccessControl.Role",
            "AccessControl.RoleList",
            "FsRoleEditor",
            "FsAccessControl",
        ],
        fix: "Add `<AccessControl.DeleteRoleConfirm />` beside `<AccessControl.DeleteRoleButton />` in each `<AccessControl.Role>`.",
    },
    /* ── Usage limits ────────────────────────────────────────────── */
    "usage-limit-set": {
        label: "a control that saves a usage limit",
        parts: ["UsageLimits.SubmitButton"],
        defaults: ["UsageLimits.Form", "FsUsageLimits"],
        fix: "Place `<UsageLimits.Form />` inside `<UsageLimits.Root>`.",
    },
    "usage-limit-list": {
        label: "the list of usage limits",
        parts: [],
        defaults: [
            "UsageLimits.List",
            "UsageLimits.Row",
            "UsageLimits.RowScope",
            "UsageLimits.RowUsage",
            "FsUsageLimits",
        ],
        holders: ["UsageLimits.List", "UsageLimits.Row"],
        fix: "Place `<UsageLimits.List />` inside `<UsageLimits.Root>`.",
    },
    "usage-limit-remove": {
        label: "a way to remove a usage limit",
        parts: ["UsageLimits.RemoveButton"],
        defaults: [
            "UsageLimits.RowActions",
            "UsageLimits.Row",
            "UsageLimits.List",
            "FsUsageLimits",
        ],
        fix: "Add `<UsageLimits.RemoveButton />` inside each `<UsageLimits.Row>`, or leave `<UsageLimits.Row />` without children.",
    },
    /* ── Access requests ─────────────────────────────────────────── */
    "access-request-submit": {
        label: "a form a member uses to ask for access",
        parts: ["RequestAccess.SubmitButton"],
        defaults: [
            "RequestAccess.Form",
            "FsRequestAccess",
            "FsAccessControl",
            "FsTeam",
        ],
        fix: "Place `<RequestAccess.SubmitButton />` inside `<RequestAccess.Form>`.",
    },
    "access-request-decide": {
        label: "a place where access requests are approved or denied",
        parts: ["AccessRequests.ApproveButton"],
        defaults: [
            "AccessRequests.List",
            "AccessRequests.Request",
            "AccessRequests.RequestActions",
            "FsAccessRequestsInbox",
            "FsTeamAccessRequestsSection",
            "FsAccessControl",
            "FsTeam",
        ],
        fix: "Add `<FsAccessRequestsInbox />`, or place `<AccessRequests.List />` inside `<AccessRequests.Root>`.",
    },
    /* ── Plans ───────────────────────────────────────────────────── */
    "plan-purchase": {
        label: "a control that buys or changes a plan",
        parts: ["Plans.CheckoutButton", "Plans.StartButton", "Plans.ChangeButton"],
        defaults: [
            "Plans.Grid",
            "Plans.LimitCard",
            "PlansTable",
            "FsPricing",
            "FsOnboardingPlanRail",
            "UpgradePrompt",
            "FartherShoreApp",
        ],
        fix: "Place `<Plans.CheckoutButton />` inside a `<Plans.Card>`.",
    },
};
/** Why approving a request needs the account list, after the subject. */
const APPROVING = "can activate a service account, so customers need to see and revoke their service accounts";
const graph = {
    nodes,
    rules: [
        /* What the product sells. */
        {
            when: { fact: "meteredUsage" },
            requires: "usage-view",
            because: "this product meters usage",
        },
        {
            when: { fact: "paidPlan" },
            requires: "current-plan",
            because: "this product has a paid plan",
        },
        {
            when: { fact: "paidPlan" },
            requires: "billing-records",
            because: "this product has a paid plan",
        },
        {
            when: { fact: "paidPlan" },
            requires: "subscription-cancel",
            because: "this product has a paid plan",
        },
        {
            when: { fact: "apiKeys" },
            requires: "key-list",
            because: "customers call this product with API keys",
        },
        {
            // The only key can be revoked, and a customer with none cannot call
            // the product: they need a way to make another.
            when: { fact: "apiKeys" },
            requires: "key-create",
            because: "customers call this product with API keys",
        },
        {
            when: { fact: "customerAccounts" },
            requires: "data-export",
            because: "customers sign in to this product",
        },
        {
            when: { fact: "customerAccounts" },
            requires: "data-erasure",
            because: "customers sign in to this product",
        },
        {
            when: { fact: "customerAccounts" },
            requires: "email-preferences",
            because: "customers sign in to this product",
        },
        /* Anything a customer can create they can see and remove. */
        {
            when: { node: "key-create" },
            requires: "key-list",
            because: "customers can create API keys here",
        },
        {
            when: { node: "key-list" },
            requires: "key-revoke",
            because: "a customer must be able to revoke any API key they have",
        },
        {
            when: { node: "key-reveal" },
            requires: "key-reveal-copy",
            because: "a secret shown only once must be easy to copy",
        },
        {
            when: { node: "service-account-create" },
            requires: "service-account-list",
            because: "customers can create service accounts here",
        },
        {
            when: { node: "service-account-list" },
            requires: "service-account-revoke",
            because: "a customer must be able to revoke any service account they have",
        },
        {
            when: { node: "team-invite-send" },
            requires: "team-invite-list",
            because: "customers can invite people to their team here",
        },
        {
            // An accepted invite leaves the pending list and becomes a member, so
            // inviting needs the member list (and through it, a way to remove).
            when: { node: "team-invite-send" },
            requires: "team-member-list",
            because: "an invite that is accepted becomes a team member the customer must be able to see and remove",
        },
        {
            when: { node: "team-invite-list" },
            requires: "team-invite-revoke",
            because: "a customer must be able to take back an invitation they sent",
        },
        {
            when: { node: "team-member-list" },
            requires: "team-member-remove",
            because: "a customer must be able to remove a member of their team",
        },
        {
            when: { node: "team-role-create" },
            requires: "team-role-list",
            because: "customers can create roles here",
        },
        {
            // From creating, not from the list: a list may show only built-in
            // roles, which cannot be deleted.
            when: { node: "team-role-create" },
            requires: "team-role-delete",
            because: "a customer must be able to delete a role they created",
        },
        {
            when: { node: "usage-limit-set" },
            requires: "usage-limit-list",
            because: "customers can set usage limits here",
        },
        {
            when: { node: "usage-limit-list" },
            requires: "usage-limit-remove",
            because: "a customer must be able to remove a usage limit they set",
        },
        {
            // A request nobody can answer leaves the member waiting for good.
            when: { node: "access-request-submit" },
            requires: "access-request-decide",
            because: "members can ask for access here",
        },
        {
            // Approving gives someone access: the customer must be able to see who
            // holds it and take it back (the member list requires removal).
            when: { node: "access-request-decide" },
            requires: "team-member-list",
            because: "approving a request gives a member access the customer must be able to see and take back",
        },
        {
            when: { node: "plan-purchase" },
            requires: "subscription-cancel",
            because: "customers can buy a plan here",
        },
        /* A control that makes a new secret needs the place that shows it. The
           secret is shown once and never again, and only `<ApiKeys.Reveal>` shows
           it: without one the customer gets a credential they can never use (and
           a rotated key stops working with nothing to replace it). Checked in
           `flows/api-keys.ts`: `create`, `rotate`, `createServiceAccount` and
           `rotateServiceAccount` always set `revealed`. (`approve` sets it only
           for a request to create an account: see the approval rules below.)
           Written-part rules, not node rules: the reveal is not on a freshly
           rendered page. The `default` rules cover the same buttons where a part
           left without children brings them in unnamed. `<ApiKeysPanel />`
           carries its own reveal. */
        makesSecret("ApiKeys.CreateButton", "creates an API key"),
        makesSecret("ApiKeys.RotateButton", "replaces an API key's secret"),
        makesSecret("ApiKeys.ServiceAccountCreateButton", "creates a service account's credential"),
        makesSecret("ApiKeys.ServiceAccountRotateButton", "replaces a service account's credential"),
        ...["ApiKeys.Row", "ApiKeys.List"].map((name) => includesSecretMaker(name, "a rotate button", "a rotated key's new")),
        includesSecretMaker("ApiKeys.ServiceAccountForm", "the create button", "a new service account's"),
        ...[
            "ApiKeys.ServiceAccountActions",
            "ApiKeys.ServiceAccount",
            "ApiKeys.ServiceAccountsList",
        ].map((name) => includesSecretMaker(name, "a rotate button", "a rotated service account's new")),
        /* Approving a request needs the list of service accounts. Approving a
           request to create an account activates it (and its credential), and the
           customer must then be able to see it and revoke it; approving a
           permission change presupposes they can see the account it changed.
           Checked in `flows/api-keys.ts` (`approve`).
           It does NOT require the reveal: approving a permission change makes no
           secret, and the source does not say which requests a page approves, so
           a page that only approves changes would be refused for nothing. The
           default account list brings a rotate button, which requires it. */
        {
            when: { part: "ApiKeys.ApproveButton" },
            requires: "service-account-list",
            because: `\`<ApiKeys.ApproveButton>\` approves a request, which ${APPROVING}`,
        },
        ...["ApiKeys.Approval", "ApiKeys.ApprovalsList", "ApiKeys.Approvals"].map((name) => ({
            when: { default: name },
            requires: "service-account-list",
            because: `\`<${name} />\` left without children includes an approve button, and approving a request ${APPROVING}`,
        })),
        /* A control that asks first needs its confirm step beside it. */
        asksFirst("ApiKeys.RevokeButton", "key-revoke-confirm", "it revokes"),
        {
            when: { part: "ApiKeys.RotateButton", prop: "confirm" },
            requires: "key-rotate-confirm",
            because: "`<ApiKeys.RotateButton confirm>` asks for confirmation before it rotates",
        },
        asksFirst("ApiKeys.ServiceAccountRevokeButton", "service-account-revoke-confirm", "it revokes"),
        asksFirst("Team.InviteRevokeButton", "team-invite-revoke-confirm", "it revokes"),
        asksFirst("Team.MemberRemoveButton", "team-member-remove-confirm", "it removes"),
        asksFirst("MemberRoles.RemoveButton", "member-roles-remove-confirm", "it removes"),
        asksFirst("Team.RoleDeleteButton", "team-role-delete-confirm", "it deletes"),
        asksFirst("AccessControl.DeleteRoleButton", "access-role-delete-confirm", "it deletes"),
        asksFirst("Cancel.Trigger", "subscription-cancel-confirm", "it cancels"),
    ],
};
/** The rule for a button whose click only opens a confirm step. */
function asksFirst(part, requires, before) {
    return {
        when: { part },
        requires,
        because: `\`<${part}>\` asks for confirmation before ${before}`,
    };
}
/** The rule for a button whose click makes a secret that is shown once. */
function makesSecret(part, does) {
    return {
        when: { part },
        requires: "key-reveal",
        because: `\`<${part}>\` ${does}, and the secret is shown only once`,
    };
}
/** The same, for a part whose default content includes such a button. */
function includesSecretMaker(name, button, secret) {
    return {
        when: { default: name },
        requires: "key-reveal",
        because: `\`<${name} />\` left without children includes ${button}, and ${secret} secret is shown only once`,
    };
}
function deepFreeze(value) {
    if (value && typeof value === "object" && !Object.isFrozen(value)) {
        Object.freeze(value);
        for (const inner of Object.values(value))
            deepFreeze(inner);
    }
    return value;
}
/**
 * The dependency graph a customer frontend has to satisfy. Frozen.
 *
 * ```ts
 * const scan = scanFrontendSource(dependencyGraph, files);
 * const report = evaluateDependencies(dependencyGraph, {
 *   provided: scan.provided,
 *   facts: { apiKeys: true, meteredUsage: true },
 * });
 * ```
 */
export const dependencyGraph = deepFreeze(graph);
/** Part family (the JSX name before the part) → the feature its `data-slot`
 *  values start with. */
export const DEPENDENCY_FAMILY_FEATURES = Object.freeze({
    AccessControl: "access-control",
    AccessRequests: "access-requests",
    Account: "account",
    "Account.DataExport": "data-export",
    "Account.EmailPreferences": "email-preferences",
    "Account.Erasure": "data-erasure",
    ApiKeys: "api-keys",
    Billing: "billing",
    Cancel: "cancel",
    MemberRoles: "member-roles",
    Plans: "plans",
    RequestAccess: "request-access",
    Team: "team",
    Usage: "usage",
    UsageLimits: "usage-limits",
});
/** Names that add no element of their own, so they have no `data-slot`:
 *  each renders the rows of another part. */
export const DEPENDENCY_SLOTLESS_PARTS = Object.freeze([
    "Usage.Rows",
    "Usage.MeterRows",
]);
const kebabPart = (name) => name.replace(/[A-Z]/g, (letter, index) => index === 0 ? letter.toLowerCase() : `-${letter.toLowerCase()}`);
/**
 * The `data-slot` a part emits, from its JSX name (`ApiKeys.RevokeButton` →
 * `api-keys-revoke-button`), or `null` for a name that is not a part of a
 * known family or that adds no element of its own.
 */
export function dependencyPartSlot(name) {
    if (DEPENDENCY_SLOTLESS_PARTS.includes(name))
        return null;
    const split = name.lastIndexOf(".");
    const feature = DEPENDENCY_FAMILY_FEATURES[name.slice(0, split)];
    if (split < 0 || !feature)
        return null;
    return `${feature}-${kebabPart(name.slice(split + 1))}`;
}
const slotsOf = (names) => names.map(dependencyPartSlot).filter((slot) => slot !== null);
/**
 * The `data-slot` values that provide a node wherever they are on a rendered
 * page: one per entry of the node's `parts` (`ApiKeys.RevokeButton` →
 * `api-keys-revoke-button`). Empty for a node that is shown rather than
 * clicked (see {@link dependencyDefaultSlots}), and for unknown ids.
 */
export function dependencySlots(nodeId) {
    return slotsOf(dependencyGraph.nodes[nodeId]?.parts ?? []);
}
/**
 * The `data-slot` values of the node's `defaults` that are parts
 * (`Billing.Plan` → `billing-plan`). An element carrying one provides the node
 * only while the part renders its DEFAULT content, which the slot alone does
 * not say: the rendered-page check in `/test-utils` looks at how the part was
 * written. Unknown ids give an empty list.
 */
export function dependencyDefaultSlots(nodeId) {
    return slotsOf(dependencyGraph.nodes[nodeId]?.defaults ?? []);
}
/**
 * The `data-slot` values of the node's `holders`: a rendered page carrying
 * one has the node (the rules that start from it apply), whatever fills it.
 */
export function dependencyHolderSlots(nodeId) {
    return slotsOf(dependencyGraph.nodes[nodeId]?.holders ?? []);
}

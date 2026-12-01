// The registry behind the generated public contract (parts-contract.json):
// one entry per feature, pairing its parts with its actions. Add a feature
// here when it gets a flow; `scripts/gen-parts-contract.mjs` reads this file.
import { apiKeysActions, apiKeysParts } from "./api-keys.js";
import { accessControlActions, accessControlParts } from "./access-control.js";
import { accessRequestsInboxActions, accessRequestsInboxParts, } from "./access-requests-inbox.js";
import { auditLogActions, auditLogParts } from "./audit-log.js";
import { componentAccessActions, componentAccessParts, } from "./component-access.js";
import { memberRolesActions, memberRolesParts } from "./member-roles.js";
import { requestAccessActions, requestAccessParts } from "./request-access.js";
// Legal and account site kit (FAR-1913).
import { accountActions, accountParts } from "./account.js";
import { billingSummaryActions, billingSummaryParts, } from "./billing-summary.js";
import { dataErasureActions, dataErasureParts } from "./data-erasure.js";
import { dataExportActions, dataExportParts } from "./data-export.js";
import { emailPreferencesActions, emailPreferencesParts, } from "./email-preferences.js";
import { legalConsentActions, legalConsentParts } from "./legal-consent.js";
import { legalActions, legalParts } from "./legal-site.js";
import { teamActions, teamParts } from "./team.js";
import { balanceActions, balanceParts } from "./balance.js";
import { billPreviewActions, billPreviewParts } from "./bill-preview.js";
import { usageActions, usageParts } from "./usage.js";
import { usageLimitsActions, usageLimitsParts } from "./usage-limits.js";
import { cancelActions, cancelParts } from "./cancel.js";
import { plansActions, plansParts } from "./plans.js";
export const flowContracts = [
    { parts: apiKeysParts, actions: apiKeysActions },
    { parts: teamParts, actions: teamActions },
    { parts: usageParts, actions: usageActions },
    { parts: usageLimitsParts, actions: usageLimitsActions },
    { parts: balanceParts, actions: balanceActions },
    { parts: billPreviewParts, actions: billPreviewActions },
    { parts: plansParts, actions: plansActions },
    { parts: cancelParts, actions: cancelActions },
    { parts: accessControlParts, actions: accessControlActions },
    { parts: memberRolesParts, actions: memberRolesActions },
    { parts: requestAccessParts, actions: requestAccessActions },
    { parts: accessRequestsInboxParts, actions: accessRequestsInboxActions },
    { parts: componentAccessParts, actions: componentAccessActions },
    { parts: auditLogParts, actions: auditLogActions },
    // Legal and account site kit (FAR-1913).
    { parts: legalParts, actions: legalActions },
    { parts: legalConsentParts, actions: legalConsentActions },
    { parts: accountParts, actions: accountActions },
    { parts: dataExportParts, actions: dataExportActions },
    { parts: dataErasureParts, actions: dataErasureActions },
    { parts: emailPreferencesParts, actions: emailPreferencesActions },
    { parts: billingSummaryParts, actions: billingSummaryActions },
];

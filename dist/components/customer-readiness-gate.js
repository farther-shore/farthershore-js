"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
// Managed account readiness before portal entry. Resolved customers can browse
// without a plan; OnboardingView keeps loading, retries and checkout/access
// confirmation here. Plan selection belongs to optional and inline host pages.
import { useEffect, useState } from "react";
import { useFsAuth } from "../react/mounted-context.js";
import { useOrganization } from "../react/organization-context.js";
import { OnboardingView } from "./onboarding-view.js";
import { ManagedPending } from "./skeleton.js";
export function CustomerReadinessGate({ children, signedOut, }) {
    const auth = useFsAuth();
    const organization = useOrganization();
    const [signedInOrganizationsReady, setSignedInOrganizationsReady] = useState(false);
    const [checkoutReturn, setCheckoutReturn] = useState(() => {
        if (typeof window === "undefined")
            return null;
        const search = new URLSearchParams(window.location.search);
        if (search.get("fs-checkout") !== "success")
            return null;
        return { organizationId: search.get("organizationId")?.trim() || null };
    });
    const [requestedOrganizationId, setRequestedOrganizationId] = useState(() => {
        if (typeof window === "undefined")
            return null;
        const value = new URLSearchParams(window.location.search)
            .get("organizationId")
            ?.trim();
        return value || null;
    });
    useEffect(() => {
        let active = true;
        if (!auth.loaded || !auth.signedIn) {
            setSignedInOrganizationsReady(false);
            return () => {
                active = false;
            };
        }
        // The provider begins loading before managed auth settles. Its first
        // best-effort read can therefore be the legitimate signed-out empty
        // result. Require one read started after sign-in before showing an org or
        // app; this closes the production race where the workspace list stayed
        // empty until an application manually refreshed it.
        setSignedInOrganizationsReady(false);
        const markSignedInOrganizationsReady = () => {
            if (active)
                setSignedInOrganizationsReady(true);
        };
        // The organization provider preserves the failed-read error for the
        // retry panel below. Settle this gate on either outcome so that panel is
        // reachable rather than leaving a signed-in customer on a permanent
        // loading state after a transient rejection.
        void organization
            .refetchOrganizations()
            .then(markSignedInOrganizationsReady, markSignedInOrganizationsReady);
        return () => {
            active = false;
        };
    }, [auth.loaded, auth.signedIn, organization.refetchOrganizations]);
    useEffect(() => {
        const selectedOrganizationId = organization.organizationId;
        if (!checkoutReturn || !selectedOrganizationId)
            return;
        if (checkoutReturn.organizationId === null) {
            setCheckoutReturn({ organizationId: selectedOrganizationId });
            return;
        }
        if (checkoutReturn.organizationId === selectedOrganizationId)
            return;
        if (requestedOrganizationId === checkoutReturn.organizationId)
            return;
        // The marker belongs to the workspace that returned from checkout. Once
        // the user selects another workspace it must not claim checkout success or
        // start reconciliation in that unrelated scope.
        const url = new URL(window.location.href);
        url.searchParams.delete("fs-checkout");
        window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
        setCheckoutReturn(null);
    }, [checkoutReturn, organization.organizationId, requestedOrganizationId]);
    const requestedOrganization = requestedOrganizationId
        ? organization.organizations.find((candidate) => candidate.organizationId === requestedOrganizationId)
        : undefined;
    const selectingRequestedOrganization = Boolean(requestedOrganization &&
        organization.organizationId !== requestedOrganization.organizationId);
    useEffect(() => {
        if (!auth.loaded || !auth.signedIn || !signedInOrganizationsReady) {
            return;
        }
        if (!requestedOrganization) {
            setRequestedOrganizationId(null);
            return;
        }
        if (organization.organizationId === requestedOrganization.organizationId) {
            const url = new URL(window.location.href);
            url.searchParams.delete("organizationId");
            window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
            setRequestedOrganizationId(null);
            return;
        }
        organization.setOrganization(requestedOrganization.organizationId);
    }, [
        auth.loaded,
        auth.signedIn,
        organization,
        organization.organizationId,
        requestedOrganization,
        signedInOrganizationsReady,
    ]);
    // Only the first signed-in workspace read holds. Once it has settled, a
    // background refetch of the list (every cache wake re-reads it — checkout
    // reconciliation wakes on each attempt) keeps the app mounted instead of
    // swapping it for the pending view and restarting onboarding's reconcile
    // loop. A sign-in/out transition resets `signedInOrganizationsReady`, so the
    // next identity's first read holds again.
    const [organizationsSettled, setOrganizationsSettled] = useState(false);
    if (!organizationsSettled &&
        signedInOrganizationsReady &&
        !organization.loading) {
        setOrganizationsSettled(true);
    }
    if (organizationsSettled && !signedInOrganizationsReady) {
        setOrganizationsSettled(false);
    }
    // Every undecided state below renders the Root's single pending view (the
    // host's shell skeleton / the branded splash) — never interim copy. Before
    // this, a sign-in walked the visitor through "Checking customer access…",
    // then "Loading workspaces…", then onboarding's "Loading…", each a bare
    // text frame painted where the app would later be.
    if (!auth.loaded)
        return _jsx(ManagedPending, {});
    // Public product pages remain public; account reads start after sign-in.
    if (!auth.signedIn)
        return _jsx(_Fragment, { children: signedOut });
    if ((organization.loading && !organizationsSettled) ||
        !signedInOrganizationsReady ||
        selectingRequestedOrganization) {
        return _jsx(ManagedPending, {});
    }
    if (organization.error) {
        return (_jsxs("div", { className: "fs-customer-readiness", children: [_jsx("p", { className: "fs-error fs-inline-alert", role: "alert", children: "We couldn\u2019t load your workspaces. Please try again." }), _jsx("button", { type: "button", className: "fs-btn fs-btn--outline fs-btn--sm", onClick: () => void organization.refetchOrganizations(), children: "Retry workspaces" })] }));
    }
    // A null organization id can be an intentional request for the user's
    // default subscription (no organization header). Only an empty contexts
    // response means there is no customer workspace/subscription path to use.
    if (organization.organizations.length === 0) {
        return (_jsxs("div", { className: "fs-customer-readiness", children: [_jsx("p", { className: "fs-error fs-inline-alert", role: "alert", children: "No customer workspace is available. Retry after joining or creating an organization." }), _jsx("button", { type: "button", className: "fs-btn fs-btn--outline fs-btn--sm", onClick: () => void organization.refetchOrganizations(), children: "Retry workspaces" })] }));
    }
    return (_jsx(OnboardingView, { reconcileCheckout: checkoutReturn !== null &&
            (checkoutReturn.organizationId === null ||
                checkoutReturn.organizationId === organization.organizationId), onCheckoutReturnConsumed: () => setCheckoutReturn(null), signedOut: signedOut, children: children }));
}

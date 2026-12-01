// The data export flow: a signed-in customer downloads the data this site
// holds about them, with no markup.
import { mePath } from "../resources/_shared.js";
import { createInputFlow } from "./input-flow.js";
import { clientScope, defineActions, defineParts, failed, FLOW_ERRORS, succeeded, } from "./kit/index.js";
/** Every action the data export flow offers. */
export const dataExportActions = defineActions({
    download: { label: "Download my data for this site" },
});
/** Every `DataExport.*` part and the state attributes it emits. */
export const dataExportParts = defineParts("data-export", {
    root: ["status"],
    button: ["disabled", "pending"],
    status: [],
    error: ["code"],
});
export const dataExportCopy = Object.freeze({
    label: "Download site data",
    download: "Download my data for this site",
    ready: "Your data download is ready.",
    errors: Object.freeze({}),
});
const DOWNLOAD_FAILED = Object.freeze({
    code: "download_failed",
    message: "Could not download your data. Please try again.",
});
/** Merge copy overrides onto the defaults. */
export function resolveDataExportCopy(overrides) {
    if (!overrides)
        return dataExportCopy;
    return {
        ...dataExportCopy,
        ...overrides,
        errors: { ...dataExportCopy.errors, ...overrides.errors },
    };
}
/** The file name of the default download. */
export const DATA_EXPORT_FILE_NAME = "site-customer-data.json";
/** Offer `data` as a JSON file download. Browser only. */
export function saveDataExportFile(data) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    try {
        const link = document.createElement("a");
        link.href = url;
        link.download = DATA_EXPORT_FILE_NAME;
        document.body.append(link);
        link.click();
        link.remove();
    }
    finally {
        URL.revokeObjectURL(url);
    }
}
/**
 * Create the data export flow.
 *
 * ```ts
 * const flow = createDataExportFlow({ fs });
 * await flow.actions.download(); // saves site-customer-data.json
 * ```
 *
 * In React use `useDataExportFlow()`.
 */
export function createDataExportFlow(options) {
    const { fs } = options;
    const core = createInputFlow({
        initial: () => ({ phase: "idle" }),
        input: {},
        derive: (state, _input, disposed) => ({
            status: disposed ? "closed" : state.phase,
            data: {},
            loading: false,
            error: null,
            pending: state.phase === "downloading" ? { action: "download" } : null,
            confirming: null,
            errors: {
                action: state.phase === "failed" ? DOWNLOAD_FAILED : null,
                fields: {},
            },
            can: { download: !disposed && state.phase !== "downloading" },
            access: disposed ? "denied" : "granted",
        }),
        // The export is one organization's: after a switch it is not saved.
        scope: () => clientScope(fs),
    });
    const actions = {
        async download() {
            if (core.disposed())
                return failed(FLOW_ERRORS.disposed);
            if (core.state().phase === "downloading")
                return failed(FLOW_ERRORS.busy);
            // Personal data: it is neither requested nor saved for a flow that
            // was disposed, or an organization the customer has left, meanwhile.
            // `drop` lets go of "downloading" only if it is still this run's: a
            // download started since (for the next organization) keeps its own.
            const op = core.operation();
            const stale = () => op.drop({ phase: "idle" });
            core.update({ phase: "downloading" });
            try {
                await fs.bootstrap();
                if (!op.live())
                    return stale();
                const data = await fs.core({
                    method: "GET",
                    path: mePath(fs.context.businessId ?? "", "/data-export"),
                });
                if (!op.live())
                    return stale();
                (options.save ?? saveDataExportFile)(data);
                core.update({ phase: "ready" });
                return succeeded;
            }
            catch {
                if (!op.live())
                    return stale();
                core.update({ phase: "failed" });
                return failed(DOWNLOAD_FAILED);
            }
        },
    };
    return {
        getSnapshot: core.getSnapshot,
        subscribe: core.subscribe,
        hasSubscribers: core.hasSubscribers,
        setInput: core.setInput,
        dispose: core.dispose,
        actions,
    };
}

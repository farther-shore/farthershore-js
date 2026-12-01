import type { FartherShoreClient } from "../client.js";
import { type InputFlow } from "./input-flow.js";
import { type ActionName, type FlowSnapshot } from "./kit/index.js";
/** Every action the data export flow offers. */
export declare const dataExportActions: Readonly<{
    readonly download: {
        readonly label: "Download my data for this site";
    };
}>;
export type DataExportAction = ActionName<typeof dataExportActions>;
/** Every `DataExport.*` part and the state attributes it emits. */
export declare const dataExportParts: import("./index.js").PartsDefinition<{
    readonly root: readonly ["status"];
    readonly button: readonly ["disabled", "pending"];
    readonly status: readonly [];
    readonly error: readonly ["code"];
}>;
/** Stable codes for this flow's failures. */
export type DataExportErrorCode = "download_failed";
/** Every string the data export surface shows. */
export interface DataExportCopy {
    /** The accessible name of the section. */
    label: string;
    download: string;
    ready: string;
    /** Text for a failure code. */
    errors: Partial<Record<DataExportErrorCode, string>>;
}
export declare const dataExportCopy: DataExportCopy;
/** Merge copy overrides onto the defaults. */
export declare function resolveDataExportCopy(overrides?: Partial<DataExportCopy>): DataExportCopy;
/**
 * Where the flow is: `closed` (disposed), `downloading`, `ready` (the last
 * download finished), `failed` (the last download failed), `idle`.
 */
export type DataExportStatus = "closed" | "downloading" | "ready" | "failed" | "idle";
export type DataExportSnapshot = FlowSnapshot<DataExportStatus, Record<never, never>, DataExportAction>;
export type DataExportFlow = InputFlow<DataExportSnapshot, Record<never, never>, typeof dataExportActions>;
export interface CreateDataExportFlowOptions {
    fs: Pick<FartherShoreClient, "bootstrap" | "core" | "context"> & Partial<Pick<FartherShoreClient, "getOrganizationId">>;
    /** Hand the exported data to the customer. Defaults to
     *  {@link saveDataExportFile}, a JSON file download in the browser. */
    save?: (data: unknown) => void;
}
/** The file name of the default download. */
export declare const DATA_EXPORT_FILE_NAME = "site-customer-data.json";
/** Offer `data` as a JSON file download. Browser only. */
export declare function saveDataExportFile(data: unknown): void;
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
export declare function createDataExportFlow(options: CreateDataExportFlowOptions): DataExportFlow;

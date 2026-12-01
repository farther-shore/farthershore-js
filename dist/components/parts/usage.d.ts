import { type ComponentPropsWithoutRef, type ReactNode, type Ref } from "react";
import type { MeterUsageRow } from "../../format/catalog-display.js";
import { fundingLines, type UsageCopyOverrides, type UsageFlow, type UsageSummaryInput, type UsageTimeRange } from "../../flows/usage.js";
import type { UsageEvent, UsageUnit } from "../../types.js";
declare const RootElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLElement>, HTMLElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{
        status: import("./part.js").PartStateValue;
        exact: import("./part.js").PartStateValue;
    }> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
type RootElementProps = Omit<ComponentPropsWithoutRef<typeof RootElement>, "render">;
export interface UsageRootProps extends RootElementProps {
    /** Use this flow instead of creating one — the `flow` a `useUsageFlow()`
     *  call elsewhere returned — so distant parts of a page share one state. */
    flow?: UsageFlow;
    /** Replace any of the default strings, for every part below. */
    copy?: UsageCopyOverrides;
    /** Show the quotas of this plan instead of the subscriber's own, where the
     *  subscriber's pinned plan has no usage rows. */
    activeCompiledPlanId?: string | null;
    /** Shown instead when the member may not see usage. */
    denied?: ReactNode;
    /** Shown instead when a part throws while rendering. Defaults to a small
     *  notice with a retry button. */
    crashed?: (error: Error, reset: () => void) => ReactNode;
}
/** Props of {@link Usage.Rows}. */
interface RowsProps {
    /** Renders one row. Defaults to `<Usage.Row rowKey={row.key} />`. */
    children?: (row: MeterUsageRow, index: number) => ReactNode;
}
/**
 * Renders each of the card's rows — `<Usage.Row>` by default, or what
 * `children` returns for a row. Adds no element of its own.
 */
declare function Rows({ children }: RowsProps): ReactNode;
declare namespace Rows {
    var displayName: string;
}
declare const SummaryElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{
        pending: import("./part.js").PartStateValue;
    }> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
type SummaryElementProps = Omit<ComponentPropsWithoutRef<typeof SummaryElement>, "render">;
export interface UsageSummaryRootProps extends SummaryElementProps, UsageSummaryInput {
    /** The usage read is still in flight: rows show placeholders, never an
     *  unmeasured zero. */
    pending?: boolean;
    /** Extra right-side header content after the rate-limit text. */
    headMeta?: ReactNode;
    /** Replace any of the default strings, for every part below. */
    copy?: UsageCopyOverrides;
    /** Shown instead when the member may not see usage. */
    denied?: ReactNode;
    /** Shown instead when a part throws while rendering. */
    crashed?: (error: Error, reset: () => void) => ReactNode;
}
declare const FundingElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{}> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
export interface UsageFundingRowsRootProps extends Omit<ComponentPropsWithoutRef<typeof FundingElement>, "render" | "children"> {
    /** The bill preview that carries the plan's money allowances. */
    preview: Parameters<typeof fundingLines>[0];
    /** The unit amounts are in, usually `planUsageUnit(plan)`. Defaults to US
     *  dollars. */
    usageUnit?: UsageUnit | null;
    children?: ReactNode;
}
/** Props of {@link Usage.Meters}. */
type MetersOwn = {
    /** Renders one meter. Defaults to `<Usage.Meter rowKey={row.key} />`. */
    children?: (row: MeterUsageRow) => ReactNode;
};
declare const MetersElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{
        pending: import("./part.js").PartStateValue;
    }> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
export interface UsageMeterRowsRootProps extends Omit<ComponentPropsWithoutRef<typeof MetersElement>, "render" | "children"> {
    /** The rows to render, from `format.buildMeterUsageRows`. */
    rows: readonly MeterUsageRow[];
    /** True on a plan with no billing period: totals do not read "this period". */
    periodless?: boolean;
    /** Replace any of the default strings, for every part below. */
    copy?: UsageCopyOverrides;
    /** Renders one meter. Defaults to `<Usage.Meter rowKey={row.key} />`. */
    children?: (row: MeterUsageRow) => ReactNode;
}
declare const EventsElement: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
    children?: ReactNode;
    render?: import("./part.js").PartRender<{
        pending: import("./part.js").PartStateValue;
        range: import("./part.js").PartStateValue;
    }> | undefined;
} & import("react").RefAttributes<HTMLElement>>;
type EventsElementProps = Omit<ComponentPropsWithoutRef<typeof EventsElement>, "render">;
export interface UsageEventsRootProps extends EventsElementProps {
    /** The usage events to list, or `null` before they load. */
    events: readonly UsageEvent[] | null;
    /** Cap the rendered rows (a "recent activity" list shows a few). */
    limit?: number;
    /** Accessible name of the table. Defaults to "Usage events". */
    ariaLabel?: string;
    /** Shown by `<Usage.EventsEmpty>` when there are no events. */
    emptyState?: ReactNode;
    /** Show the range picker and CSV export. */
    showControls?: boolean;
    /** The selected time range; you keep it (for example in your URL). */
    range?: UsageTimeRange;
    /** Called when the customer picks a time range. */
    onRangeChange?: (range: UsageTimeRange) => void;
    /** Start of the current billing period (ISO date), returned with usage. */
    periodStart?: string | null;
    /** End of the current billing period (ISO date), returned with usage. */
    periodEnd?: string | null;
    /** Prefix for the downloaded file; defaults to `usage`. */
    exportFilenamePrefix?: string;
    /** The events read is still in flight: placeholder rows, not the empty
     *  state. */
    pending?: boolean;
    /** Replace any of the default strings, for every part below. */
    copy?: UsageCopyOverrides;
    /** Shown instead when the member may not see usage. */
    denied?: ReactNode;
    /** Shown instead when a part throws while rendering. */
    crashed?: (error: Error, reset: () => void) => ReactNode;
}
/**
 * Shows `children` (by default the top's `emptyState`) once the events have
 * loaded and there are none. Adds no element of its own.
 */
declare function EventsEmpty({ children }: {
    children?: ReactNode;
}): ReactNode;
declare namespace EventsEmpty {
    var displayName: string;
}
/**
 * The usage surfaces as parts you arrange yourself, under one of four tops:
 *
 * - `Usage.Root` — the live usage card: reads usage itself (`Head`, `Title`,
 *   `ApproximateBadge`, `Loading`, `Error`, `Empty`, `Body`, `Period`,
 *   `Rows`, `Row`, `RowLabel`, `RowValue`, `RowBar`, `RowPct`, `EventCount`).
 * - `Usage.Summary` — a usage summary over usage you pass in (`SummaryHead`,
 *   `SummaryTitle`, `SummaryMeta`, `SummaryPeriod`, `RateLimit`,
 *   `SummaryBody`, `Funding`, `FundingRow`, `MetersLoading`, `Meters`,
 *   `Meter`, `MeterLabel`, `MeterValue`, `MeterBar`, `MeterPct`, `Breakdown`).
 * - `Usage.MeterRows` / `Usage.FundingRows` — just the meter rows or the
 *   money allowances, over data you pass in.
 * - `Usage.Events` — a usage events table over events you pass in
 *   (`EventsControls`, `RangeBar`, `RangeLabel`, `RangeTabs`, `RangeTab`,
 *   `ExportButton`, `EventsLoading`, `EventsEmpty`, `EventsTable`,
 *   `EventRow`, `EventDate`, `EventKey`, `EventOperation`, `EventType`,
 *   `EventStatus`).
 *
 * Leave a part out and that piece is simply absent. Every part takes
 * `className`, DOM props, a ref and `render` (an element, or `(props, state)
 * => node`) to swap its element, and always carries `data-slot="usage-<part>"`
 * plus its state as `data-*` attributes. `Rows` and `EventsEmpty` add no
 * element. `<UsageCard>`, `<FsUsageSummary>`, `<MeterUsageRows>` and
 * `<FsUsageEvents>` are arrangements of these parts.
 *
 * @category Usage
 * @example A usage card with custom rows
 * ```tsx
 * import { Usage } from "@farthershore/farthershore-js/components";
 *
 * export function CompactUsage() {
 *   return (
 *     <Usage.Root>
 *       <Usage.Head />
 *       <Usage.Loading />
 *       <Usage.Error />
 *       <Usage.Empty />
 *       <Usage.Body>
 *         <Usage.Rows>
 *           {(row) => (
 *             <Usage.Row rowKey={row.key}>
 *               <Usage.RowLabel />: <Usage.RowValue />
 *             </Usage.Row>
 *           )}
 *         </Usage.Rows>
 *       </Usage.Body>
 *     </Usage.Root>
 *   );
 * }
 * ```
 */
export declare const Usage: {
    Root: import("react").ForwardRefExoticComponent<UsageRootProps & import("react").RefAttributes<HTMLElement>>;
    Head: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Title: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLHeadingElement>, HTMLHeadingElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    ApproximateBadge: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Loading: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Error: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            code: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Empty: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Body: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Period: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Rows: typeof Rows;
    Row: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children" | "rowKey"> & {
        rowKey: string;
        children?: ReactNode;
    } & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            quota: import("./part.js").PartStateValue;
            meter: import("./part.js").PartStateValue;
            tone: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    RowLabel: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    RowValue: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    RowBar: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            tone: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    RowPct: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    EventCount: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLParagraphElement>, HTMLParagraphElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Summary: import("react").ForwardRefExoticComponent<UsageSummaryRootProps & import("react").RefAttributes<HTMLElement>>;
    SummaryHead: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    SummaryTitle: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    SummaryMeta: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    SummaryPeriod: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    RateLimit: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    SummaryBody: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Funding: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    FundingRows: import("react").ForwardRefExoticComponent<UsageFundingRowsRootProps & import("react").RefAttributes<HTMLElement>>;
    FundingRow: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children" | "lineKey"> & {
        lineKey: string;
        children?: ReactNode;
    } & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            kind: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    MetersLoading: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Meters: (props: Omit<ComponentPropsWithoutRef<typeof MetersElement>, "children"> & MetersOwn & {
        ref?: Ref<HTMLElement>;
    }) => ReactNode;
    MeterRows: import("react").ForwardRefExoticComponent<UsageMeterRowsRootProps & import("react").RefAttributes<HTMLElement>>;
    Meter: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children" | "rowKey"> & {
        rowKey: string;
        children?: ReactNode;
    } & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            quota: import("./part.js").PartStateValue;
            pending: import("./part.js").PartStateValue;
            meter: import("./part.js").PartStateValue;
            tone: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    MeterLabel: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    MeterValue: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    MeterBar: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            tone: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    MeterPct: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Breakdown: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    Events: import("react").ForwardRefExoticComponent<UsageEventsRootProps & import("react").RefAttributes<HTMLElement>>;
    EventsControls: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    RangeBar: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    RangeLabel: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    RangeTabs: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    RangeTab: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "value" | "children"> & {
        value: UsageTimeRange;
        children?: ReactNode;
    } & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            selected: import("./part.js").PartStateValue;
            range: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    ExportButton: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").ButtonHTMLAttributes<HTMLButtonElement>, HTMLButtonElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            disabled: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    EventsLoading: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    EventsEmpty: typeof EventsEmpty;
    EventsTable: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLDivElement>, HTMLDivElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    EventRow: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").HTMLAttributes<HTMLTableRowElement>, HTMLTableRowElement>, "ref">, "children" | "index"> & {
        index: number;
        children?: ReactNode;
    } & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            status: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    EventDate: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").TdHTMLAttributes<HTMLTableDataCellElement>, HTMLTableDataCellElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    EventKey: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").TdHTMLAttributes<HTMLTableDataCellElement>, HTMLTableDataCellElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    EventOperation: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").TdHTMLAttributes<HTMLTableDataCellElement>, HTMLTableDataCellElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    EventType: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").TdHTMLAttributes<HTMLTableDataCellElement>, HTMLTableDataCellElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{}> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
    EventStatus: import("react").ForwardRefExoticComponent<Omit<Omit<import("react").DetailedHTMLProps<import("react").TdHTMLAttributes<HTMLTableDataCellElement>, HTMLTableDataCellElement>, "ref">, "children"> & Record<never, never> & {
        children?: ReactNode;
        render?: import("./part.js").PartRender<{
            status: import("./part.js").PartStateValue;
        }> | undefined;
    } & import("react").RefAttributes<HTMLElement>>;
};
export {};

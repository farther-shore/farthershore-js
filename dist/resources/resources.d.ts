import type { ClientContext } from "../config.js";
import { type RouteRequestInit } from "./route.js";
/** A resource verb's options — the standard request init plus an optional
 *  `subjectId` for SUBJECT-scoped resources (W5.4). When set, it's forwarded as
 *  the `x-fs-subject-id` header so core keys the count on that subject. */
export type ResourceRequestInit = RouteRequestInit & {
    subjectId?: string;
};
/** One record of a declared resource, as owned and returned by core. */
export interface ResourceRecord<TPayload = unknown> {
    id: string;
    resource: string;
    payload: TPayload;
    createdAt: string;
    updatedAt: string;
}
/** The authoritative current count + cap for a resource on the caller's
 *  subscription (W5.2). `count` is the system-of-record count read from core;
 *  `cap` is the per-plan ceiling (a number, or `null` when uncapped/unlimited).
 *  Works even for Model-1 backend-managed resources the SDK can't `list()`. */
export interface ResourceUsage {
    count: number;
    cap: number | null;
}
export interface ResourcesResource<TPayload = unknown> {
    /** List this subscriber's records of the resource. */
    list(init?: ResourceRequestInit): Promise<ResourceRecord<TPayload>[]>;
    /** Fetch one record by id. */
    get(id: string, init?: ResourceRequestInit): Promise<ResourceRecord<TPayload>>;
    /** Create a record. Throws `LimitExceededError` (402) at the plan cap. */
    create(payload: TPayload, init?: ResourceRequestInit): Promise<ResourceRecord<TPayload>>;
    /** Replace a record's payload. */
    update(id: string, payload: TPayload, init?: ResourceRequestInit): Promise<ResourceRecord<TPayload>>;
    /** Delete a record (frees one unit of the quota). */
    delete(id: string, init?: ResourceRequestInit): Promise<void>;
    /** Authoritative `{ count, cap }` for this resource on the caller's
     *  subscription (W5.2). Reads core (the system of record), so it works for
     *  backend-managed resources the SDK can't `list()`. Signed-out / no
     *  subscription → `{ count: 0, cap: null }`. */
    count(init?: {
        signal?: AbortSignal;
        subjectId?: string;
    }): Promise<ResourceUsage>;
}
export declare function createResourcesResource<TPayload = unknown>(ctx: ClientContext, name: string): ResourcesResource<TPayload>;

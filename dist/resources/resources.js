// fs.resources(name) — typed CRUD over a product-declared, quota-counted
// resource. Rides the gateway (the single entry point): the customer calls the
// product's reserved resource path, the gateway diverts it to core (which owns
// the count + the record). A create at the cap throws LimitExceededError, which
// the upgrade prompt consumes. `fs.keys`/`fs.billing` stay on the core portal
// API — they are platform primitives, not product-declared resources.
import { afterWrite } from "../flows/kit/resource-signal.js";
import { cachedRead } from "../cache.js";
import { coreFetch } from "../http.js";
import { FartherShoreApiError } from "../errors/index.js";
import { createRouteResource } from "./route.js";
import { mePath, requireBusinessId } from "./_shared.js";
// The edge transport for subject identity on a subject-scoped resource: the
// gateway resolves `ctx.interactionSubject` from this header (matched by
// resolveInteractionSubject) and threads it onto the divert to core, which keys
// the count on the subject. The subjectType comes from the product's declared
// catalog (server-side), so the SDK only needs to convey the id.
const SUBJECT_ID_HEADER = "x-fs-subject-id";
// Split `{ subjectId }` out of the init and fold it into the gateway headers.
function withSubject(init) {
    if (!init?.subjectId) {
        if (!init)
            return undefined;
        const { subjectId: _omit, ...rest } = init;
        void _omit;
        return rest;
    }
    const { subjectId, ...rest } = init;
    const headers = new Headers(rest.headers);
    headers.set(SUBJECT_ID_HEADER, subjectId);
    return { ...rest, headers };
}
// Pull a required field out of a resource response, keeping an empty/garbled
// 2xx body (parseJson yields `undefined`) inside the SDK error model instead of
// leaking a raw `TypeError: Cannot read properties of undefined`.
function field(body, key) {
    if (body && typeof body === "object" && key in body) {
        return body[key];
    }
    throw new FartherShoreApiError(502, "invalid_response", `Expected '${key}' in the resource response but the gateway returned an empty or malformed body`, body);
}
// The reserved gateway path the gateway diverts to core. A product declares
// `product.resource("widgets")` and the gateway sends every CRUD call under
// this prefix to the platform. It sits under the gateway-owned `/_fs` space so
// a builder's own `/resources/**` routes reach their backend.
const RESOURCE_DIVERT_BASE = "/_fs/resources";
function resourcePath(name, id) {
    const base = `${RESOURCE_DIVERT_BASE}/${encodeURIComponent(name)}`;
    return id ? `${base}/${encodeURIComponent(id)}` : base;
}
// A 401/403/404 from the core count read means "signed out / no subscription"
// — the read degrades to an empty usage rather than throwing (mirrors the
// entitlement reads), so app code renders a 0-of-cap state without an auth
// guard.
function isAuthOrMissing(err) {
    return (err instanceof FartherShoreApiError &&
        (err.status === 401 || err.status === 403 || err.status === 404));
}
export function createResourcesResource(ctx, name) {
    const api = createRouteResource(ctx);
    function read(id, init) {
        const path = resourcePath(name, id);
        if (init &&
            Object.keys(init).some((key) => !["signal", "subjectId", "fresh"].includes(key)))
            return api.get(path, withSubject(init));
        return cachedRead(ctx, [
            id === undefined ? "resourcesList" : "resource",
            ctx.businessId,
            path,
            init?.subjectId,
            ctx.apiKey,
        ], () => api.get(path, withSubject({ subjectId: init?.subjectId })), init, false);
    }
    return {
        async list(init) {
            return field(await read(undefined, init), "resources");
        },
        async get(id, init) {
            return field(await read(id, init), "resource");
        },
        async create(payload, init) {
            const body = await afterWrite(ctx, "resource", () => api.post(resourcePath(name), payload, withSubject(init)), name);
            return field(body, "resource");
        },
        async update(id, payload, init) {
            const body = await afterWrite(ctx, "resource", () => api.patch(resourcePath(name, id), payload, withSubject(init)), name);
            return field(body, "resource");
        },
        async delete(id, init) {
            await afterWrite(ctx, "resource", () => api.delete(resourcePath(name, id), withSubject(init)), name);
        },
        async count(init) {
            const businessId = requireBusinessId(ctx);
            return cachedRead(ctx, ["resourceUsage", businessId, name, init?.subjectId], () => coreFetch(ctx, {
                method: "GET",
                path: mePath(businessId, `/resources/${encodeURIComponent(name)}/count`),
                query: init?.subjectId ? { subjectId: init.subjectId } : undefined,
                recoverAuth: false, // best-effort: 401 → {count:0,cap:null}, no loop
            }), init, false)
                .then((raw) => ({
                count: typeof raw?.count === "number" ? raw.count : 0,
                cap: typeof raw?.cap === "number" ? raw.cap : null,
            }))
                .catch((err) => {
                if (isAuthOrMissing(err))
                    return { count: 0, cap: null };
                throw err;
            });
        },
    };
}

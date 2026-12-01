// @farthershore/farthershore-js/internal — PLATFORM-INTERNAL channel.
//
// NOT part of the builder-facing SDK. This subpath exists ONLY so the
// platform's own harnesses — this repo's unit tests and the
// dev-portal-template dev bridge — can steer a client at a non-production
// environment by supplying the platform-infrastructure knobs (coreUrl,
// portalHost, businessId, gatewayUrl, environmentId) that the edge normally
// injects via `window.__FS_CONFIG__`.
//
// Builders never import this. `createFartherShoreClient()` is zero-config: the
// platform injects the environment at the edge, and bootstrap discovers the
// rest. If you are writing product/app code and reach for this module, STOP —
// you want the injected channel, not an explicit override.
//
// Keeping this OUT of the package root (`.`) is the whole point: the platform
// knobs never surface in builder types, autocomplete, docs, or examples.
export { createFartherShoreClientWithPlatformConfig } from "../client.js";

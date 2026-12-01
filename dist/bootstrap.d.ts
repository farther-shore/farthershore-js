import { type ClientContext } from "./config.js";
import type { Bootstrap, Plan } from "./types.js";
import type { PortalPlanWire } from "./generated/catalog-types.js";
export type RawPortalPlan = PortalPlanWire;
/** Map a snake_case wire `PortalPlan` → the camelCase domain {@link Plan}.
 *  INTERNAL helper shared by `resolveBootstrap` (catalog) and the `/me`
 *  account surface (`availablePlans`) — NOT part of the public API. */
export declare function mapPlan(p: RawPortalPlan): Plan;
export declare function resolveBootstrap(ctx: ClientContext, assertCurrent: () => void): Promise<Bootstrap>;

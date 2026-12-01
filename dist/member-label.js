// Seat labels shared by flows and components. Framework-free.
/** Raw ids mean nothing to a subscriber — when no roster label resolves, show
 *  a short recognizable stub instead of a full UUID. */
export function shortId(id) {
    return id.length > 10 ? `${id.slice(0, 8)}…` : id;
}
/** A member's human-friendly label: name → email → a LABELED short id.
 *
 *  The last step is never the naked external id: a roster row can arrive with
 *  neither name nor email (a seat provisioned by invite the person hasn't
 *  completed, a synthetic test member, a provider that projects no profile),
 *  and a bare UUID reads as a bug, not an identity. "Member b553f029…" stays
 *  distinguishable — the prefix is unique enough to pick the right seat —
 *  while saying what the thing is.
 *
 *  Shared by every surface that names a seat (the API-keys "Mint for" picker,
 *  the roster, the team panel) so they cannot drift apart. */
export function memberLabel(m) {
    const name = typeof m.name === "string" && m.name.length > 0 ? m.name : null;
    const email = typeof m.email === "string" && m.email.length > 0 ? m.email : null;
    return name ?? email ?? `Member ${shortId(m.userExternalId)}`;
}

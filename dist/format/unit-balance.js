// Usage-unit balance formatting — string and bigint arithmetic only, never a
// float. A balance amount is an exact decimal string with up to 9 fraction
// digits, possibly negative (usage ran past the balance).
import { formatNanos } from "./catalog-display.js";
const BALANCE_DECIMAL = /^(-?)(0|[1-9][0-9]*)(?:\.([0-9]{1,9}))?$/;
/** A balance decimal → integer nano-units, or null when it does not parse. */
function toNanos(amount) {
    const m = BALANCE_DECIMAL.exec(amount.trim());
    if (!m)
        return null;
    const [, sign, whole, fraction = ""] = m;
    const value = BigInt(whole) * 1000000000n + BigInt(fraction.padEnd(9, "0"));
    return sign === "-" ? -value : value;
}
/**
 * Format a balance amount in its unit — money in its currency ("$12.50",
 * "€3", "-$0.40"), credits as an exact grouped count labelled with the credit
 * key as declared ("1,250.5 tokens"). Money uses the same formatter as every
 * other money amount ({@link formatNanos}); credits are never rounded. "" for
 * an amount that does not parse.
 */
export function formatUnitBalance(amount, unit, opts) {
    const nanos = toNanos(amount);
    if (nanos === null)
        return "";
    if (unit.kind === "money") {
        return formatNanos(nanos, { ...opts, currency: unit.code.toUpperCase() });
    }
    const negative = nanos < 0n;
    const abs = negative ? -nanos : nanos;
    const whole = new Intl.NumberFormat(opts?.locale ?? "en-US").format(abs / 1000000000n);
    const fraction = (abs % 1000000000n)
        .toString()
        .padStart(9, "0")
        .replace(/0+$/, "");
    const body = fraction ? `${whole}.${fraction}` : whole;
    return `${negative ? "-" : ""}${body} ${unit.displayName}`;
}
/** True when a balance amount is below zero (usage ran past the balance). */
export function isNegativeBalance(amount) {
    const nanos = toNanos(amount);
    return nanos !== null && nanos < 0n;
}
/** The absolute value of a balance amount, as a decimal string. */
export function absoluteBalance(amount) {
    return amount.startsWith("-") ? amount.slice(1) : amount;
}
/**
 * A share in basis points (0..10000) as a whole percentage. Never rounds a
 * non-zero share to "0%" or a partial one up to "100%": "<1%" and ">99%"
 * keep the edge cases honest.
 */
export function formatBalanceShare(basisPoints) {
    if (!Number.isFinite(basisPoints) || basisPoints <= 0)
        return "0%";
    if (basisPoints >= 10_000)
        return "100%";
    if (basisPoints < 100)
        return "<1%";
    if (basisPoints > 9_900)
        return ">99%";
    return `${Math.floor(basisPoints / 100)}%`;
}

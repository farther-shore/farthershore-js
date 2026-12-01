import type { UnitBalanceUnit } from "../types.js";
import { type MoneyFormatOptions } from "./catalog-display.js";
/**
 * Format a balance amount in its unit — money in its currency ("$12.50",
 * "€3", "-$0.40"), credits as an exact grouped count labelled with the credit
 * key as declared ("1,250.5 tokens"). Money uses the same formatter as every
 * other money amount ({@link formatNanos}); credits are never rounded. "" for
 * an amount that does not parse.
 */
export declare function formatUnitBalance(amount: string, unit: Pick<UnitBalanceUnit, "kind" | "code" | "displayName">, opts?: Pick<MoneyFormatOptions, "locale">): string;
/** True when a balance amount is below zero (usage ran past the balance). */
export declare function isNegativeBalance(amount: string): boolean;
/** The absolute value of a balance amount, as a decimal string. */
export declare function absoluteBalance(amount: string): string;
/**
 * A share in basis points (0..10000) as a whole percentage. Never rounds a
 * non-zero share to "0%" or a partial one up to "100%": "<1%" and ">99%"
 * keep the edge cases honest.
 */
export declare function formatBalanceShare(basisPoints: number): string;

import { randomBytes } from "node:crypto";
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const genCode = (n: number) => Array.from(randomBytes(n), (b) => ALPHA[b % ALPHA.length]).join("");

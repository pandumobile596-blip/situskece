import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const pointsFmt = new Intl.NumberFormat("en-US");
const usdFmt = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function formatPoints(points: number | string | bigint) {
  return pointsFmt.format(Number(points));
}

export function formatUsd(amount: number | string) {
  return usdFmt.format(Number(amount));
}

/** Points → USD, rounded down to the cent (matches the database). */
export function pointsToUsd(points: number, pointsPerUsd: number) {
  return Math.floor((points * 100) / pointsPerUsd) / 100;
}

export function maskEmail(email: string) {
  const [local = "", domain = ""] = email.split("@");
  return `${local.slice(0, 1)}***@${domain}`;
}

export function formatDateTime(value: string | Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export function formatDate(value: string | Date) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(
    new Date(value),
  );
}

/** "in ~31h", "in ~3 days", "any moment now" */
export function formatEta(target: string | Date) {
  const ms = new Date(target).getTime() - Date.now();
  if (ms <= 0) return "any moment now";
  const hours = Math.ceil(ms / 3_600_000);
  if (hours < 1) return "in under an hour";
  if (hours <= 48) return `in ~${hours}h`;
  return `in ~${Math.round(hours / 24)} days`;
}

export function timeAgo(value: string | Date) {
  const s = Math.max(1, Math.round((Date.now() - new Date(value).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

/** Only allow same-site relative redirects ("/earn"), never "//evil.com". */
export function safeNextPath(next: string | null | undefined, fallback = "/earn") {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}

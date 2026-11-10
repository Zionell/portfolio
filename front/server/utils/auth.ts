import { timingSafeEqual } from "node:crypto";
import type { H3Event } from "h3";

export const normalizeEmail = (value: unknown): string =>
	typeof value === "string" ? value.trim().toLowerCase() : "";

// NUXT_ADMIN_EMAILS — адреса через запятую
export const parseAdminEmails = (value: unknown): string[] =>
	String(value || "")
		.split(",")
		.map(normalizeEmail)
		.filter(Boolean);

export const safeEqual = (a: string, b: string): boolean => {
	const left = Buffer.from(a);
	const right = Buffer.from(b);

	if (left.length !== right.length) return false;

	return timingSafeEqual(left, right);
};

export const hasValidSkeletonToken = (event: H3Event): boolean => {
	const { skeletonApiToken } = useRuntimeConfig(event);

	if (!skeletonApiToken) return false;

	const authorization = getRequestHeader(event, "authorization") || "";
	const bearer = authorization.toLowerCase().startsWith("bearer ")
		? authorization.slice(7).trim()
		: "";
	const custom = getRequestHeader(event, "x-api-token")?.trim() || "";
	const provided = bearer || custom;

	return Boolean(provided) && safeEqual(provided, skeletonApiToken);
};

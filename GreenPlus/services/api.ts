import type { DatabaseSnapshot } from "@/types/models";
import Constants from "expo-constants";

const DEFAULT_API_BASE_URL = "http://10.0.2.2:3000/api";
const REQUEST_TIMEOUT_MS = 5000;

function getExpoHostIp(): string | null {
	const candidates: Array<string | undefined> = [
		Constants.expoConfig?.hostUri,
		(Constants as unknown as { expoGoConfig?: { debuggerHost?: string } }).expoGoConfig?.debuggerHost,
		(Constants as unknown as { manifest?: { debuggerHost?: string } }).manifest?.debuggerHost,
	];

	for (const candidate of candidates) {
		if (!candidate) {
			continue;
		}

		const [host] = candidate.split(":");
		if (host) {
			return host;
		}
	}

	return null;
}

function withNoTrailingSlash(url: string): string {
	return url.replace(/\/$/, "");
}

function normalizeConfiguredApiUrl(rawUrl: string, fallbackHost: string | null): string {
	try {
		const parsed = new URL(rawUrl);
		if (
			fallbackHost &&
			(parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1" || parsed.hostname === "::1")
		) {
			parsed.hostname = fallbackHost;
		}

		return withNoTrailingSlash(parsed.toString());
	} catch {
		return withNoTrailingSlash(rawUrl);
	}
}

function resolveApiBaseUrl(): string {
	const configuredUrl = (process.env.EXPO_PUBLIC_API_URL ?? "").trim();
	const expoHost = getExpoHostIp();

	if (configuredUrl.length > 0) {
		return normalizeConfiguredApiUrl(configuredUrl, expoHost);
	}

	if (expoHost) {
		return `http://${expoHost}:3000/api`;
	}

	return DEFAULT_API_BASE_URL;
}

const API_BASE_URL = resolveApiBaseUrl();

function asObject(value: unknown): Record<string, unknown> | null {
	if (typeof value !== "object" || value === null) {
		return null;
	}

	return value as Record<string, unknown>;
}

async function request<TResponse>(
	path: string,
	init: RequestInit = {},
): Promise<TResponse> {
	const controller = new AbortController();
	const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

	try {
		const headers = new Headers(init.headers);
		headers.set("Accept", "application/json");

		if (init.body) {
			headers.set("Content-Type", "application/json");
		}

		const response = await fetch(`${API_BASE_URL}${path}`, {
			...init,
			headers,
			signal: controller.signal,
		});

		if (!response.ok) {
			throw new Error(`Request failed: ${response.status}`);
		}

		const text = await response.text();
		if (!text) {
			return undefined as TResponse;
		}

		return JSON.parse(text) as TResponse;
	} finally {
		clearTimeout(timeoutId);
	}
}

function unwrapDataField(payload: unknown): unknown {
	const source = asObject(payload);
	if (!source) {
		return payload;
	}

	if ("data" in source) {
		return source.data;
	}

	return payload;
}

export async function getDatabaseFromServer(): Promise<unknown> {
	const response = await request<unknown>("/db");
	return unwrapDataField(response);
}

export function getApiBaseUrl(): string {
	return API_BASE_URL;
}

export async function sendDatabaseToServer(snapshot: DatabaseSnapshot): Promise<void> {
	await request<unknown>("/db", {
		method: "POST",
		body: JSON.stringify(snapshot),
	});
}

export async function getTransactionFromServer(id: number): Promise<unknown> {
	const response = await request<unknown>(`/transaction/${id}`);
	const unwrapped = unwrapDataField(response);
	const source = asObject(unwrapped);

	if (source && "transaction" in source) {
		return source.transaction;
	}

	return unwrapped;
}

import type { TransactionRecord } from "@/types/models";

function asObject(value: unknown): Record<string, unknown> | null {
	if (typeof value !== "object" || value === null) {
		return null;
	}

	return value as Record<string, unknown>;
}

function pickFirst(source: Record<string, unknown>, keys: string[]): unknown {
	for (const key of keys) {
		if (key in source) {
			return source[key];
		}
	}

	return undefined;
}

function toSafeString(value: unknown, fallback: string): string {
	if (typeof value === "string") {
		const trimmed = value.trim();
		return trimmed.length > 0 ? trimmed : fallback;
	}

	if (typeof value === "number" && Number.isFinite(value)) {
		return `${value}`;
	}

	return fallback;
}

function toSafeNumber(value: unknown, fallback: number): number {
	if (typeof value === "number" && Number.isFinite(value)) {
		return value;
	}

	if (typeof value === "string") {
		const normalized = value.replace(",", ".").trim();
		const parsed = Number.parseFloat(normalized);
		if (Number.isFinite(parsed)) {
			return parsed;
		}
	}

	return fallback;
}

function toSafeInteger(value: unknown, fallback: number): number {
	const parsed = toSafeNumber(value, fallback);
	if (!Number.isFinite(parsed)) {
		return fallback;
	}

	return Math.max(0, Math.trunc(parsed));
}

export function toSqlDateTime(date: Date): string {
	const year = date.getFullYear();
	const month = `${date.getMonth() + 1}`.padStart(2, "0");
	const day = `${date.getDate()}`.padStart(2, "0");
	const hours = `${date.getHours()}`.padStart(2, "0");
	const minutes = `${date.getMinutes()}`.padStart(2, "0");
	const seconds = `${date.getSeconds()}`.padStart(2, "0");

	return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

function normalizeDateTime(value: unknown): string {
	const fallback = toSqlDateTime(new Date());
	const asText = toSafeString(value, fallback);

	if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(asText)) {
		return asText;
	}

	const parsed = new Date(asText);
	if (!Number.isNaN(parsed.getTime())) {
		return toSqlDateTime(parsed);
	}

	return fallback;
}

export function normalizeTransactionRecord(input: unknown): TransactionRecord | null {
	const source = asObject(input);
	if (!source) {
		return null;
	}

	const id = toSafeInteger(pickFirst(source, ["id"]), -1);
	if (id <= 0) {
		return null;
	}

	return {
		id,
		datetime: normalizeDateTime(
			pickFirst(source, ["datetime", "dateTime", "date_time"]),
		),
		amount: toSafeNumber(pickFirst(source, ["amount"]), 0),
		category: toSafeString(pickFirst(source, ["category"]), "Uncategorized"),
		storeName: toSafeString(
			pickFirst(source, ["storeName", "store_name", "store"]),
			"",
		),
		description: toSafeString(
			pickFirst(source, ["description", "comment"]),
			"",
		),
		updatedAt: toSafeInteger(
			pickFirst(source, [
				"updatedAt",
				"updated_at",
				"lastUpdated",
				"last_updated",
			]),
			Date.now(),
		),
	};
}

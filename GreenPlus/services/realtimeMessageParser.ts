import { normalizeTransactionRecord } from "@/utils/transactionNormalization";
import type {
	BudgetAlertRecord,
	BudgetAlertSeverity,
	IncomeUsageAlertRecord,
	RealtimeEvent,
	ServerEventRecord,
	ServerEventType,
} from "@/types/realtime";

function asObject(value: unknown): Record<string, unknown> | null {
	if (typeof value !== "object" || value === null) {
		return null;
	}

	return value as Record<string, unknown>;
}

function asString(value: unknown, fallback: string): string {
	if (typeof value === "string") {
		const trimmed = value.trim();
		return trimmed.length > 0 ? trimmed : fallback;
	}

	return fallback;
}

function asNumber(value: unknown, fallback: number): number {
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

function asSeverity(value: unknown): BudgetAlertSeverity {
	if (value === "critical" || value === "warning" || value === "info") {
		return value;
	}

	return "info";
}

function parseBudgetAlert(value: unknown): BudgetAlertRecord | null {
	const source = asObject(value);
	if (!source) {
		return null;
	}

	const createdAt = Math.max(
		0,
		Math.trunc(asNumber(source.createdAt ?? source.created_at, Date.now())),
	);

	const relatedTransactionId =
		typeof source.relatedTransactionId === "number"
			? source.relatedTransactionId
			: typeof source.related_transaction_id === "number"
				? source.related_transaction_id
				: undefined;
	const amount = typeof source.amount === "number" ? source.amount : undefined;

	return {
		id: asString(source.id, `alert-${createdAt}`),
		title: asString(source.title, "Budget update"),
		message: asString(source.message, "New finance activity received."),
		severity: asSeverity(source.severity),
		createdAt,
		...(relatedTransactionId !== undefined
			? { relatedTransactionId }
			: {}),
		...(amount !== undefined ? { amount } : {}),
	};
}

function parseIncomeUsageAlert(value: unknown): IncomeUsageAlertRecord | null {
	const source = asObject(value);
	if (!source) {
		return null;
	}

	const createdAt = Math.max(
		0,
		Math.trunc(asNumber(source.createdAt ?? source.created_at, Date.now())),
	);

	return {
		id: asString(source.id, `income-alert-${createdAt}`),
		title: asString(source.title, "Income usage alert"),
		message: asString(source.message, "Monthly spending reached the current income threshold."),
		severity: asSeverity(source.severity),
		usedPercent: asNumber(source.usedPercent ?? source.used_percent, 0),
		createdAt,
	};
}

function parseServerEventRecord(
	value: unknown,
	fallbackTitle: string,
	fallbackMessage: string,
): ServerEventRecord | null {
	const source = asObject(value);
	if (!source) {
		return null;
	}

	const createdAt = Math.max(
		0,
		Math.trunc(asNumber(source.createdAt ?? source.created_at, Date.now())),
	);

	const relatedTransactionId =
		typeof source.relatedTransactionId === "number"
			? source.relatedTransactionId
			: typeof source.related_transaction_id === "number"
				? source.related_transaction_id
				: undefined;
	const amount = typeof source.amount === "number" ? source.amount : undefined;
	const severity =
		source.severity === undefined ? undefined : asSeverity(source.severity);
	const usedPercent =
		source.usedPercent === undefined && source.used_percent === undefined
			? undefined
			: asNumber(source.usedPercent ?? source.used_percent, 0);

	return {
		id: asString(source.id, `event-${createdAt}`),
		title: asString(source.title, fallbackTitle),
		message: asString(source.message, fallbackMessage),
		createdAt,
		...(severity !== undefined ? { severity } : {}),
		...(usedPercent !== undefined ? { usedPercent } : {}),
		...(relatedTransactionId !== undefined ? { relatedTransactionId } : {}),
		...(amount !== undefined ? { amount } : {}),
	};
}

function parseServerRealtimeEvent(
	type: ServerEventType,
	payload: unknown,
	receivedAt: number,
): RealtimeEvent | null {
	if (type === "income_usage_alert") {
		const alert = parseIncomeUsageAlert(payload);
		if (!alert) {
			return null;
		}

		return {
			type,
			payload: alert,
			receivedAt,
		};
	}

	if (type === "budget_alert") {
		const alert = parseBudgetAlert(payload);
		if (!alert) {
			return null;
		}

		return {
			type,
			payload: alert,
			receivedAt,
		};
	}

	if (type === "goals_check_requested") {
		const source = asObject(payload);
		if (!source) {
			return null;
		}

		return {
			type,
			payload: {
				reason: asString(source.reason, "server_sync"),
			},
			receivedAt,
		};
	}

	const fallbackByType: Record<
		Exclude<ServerEventType, "budget_alert" | "goals_check_requested" | "income_usage_alert">,
		{ title: string; message: string }
	> = {
		sync_completed: {
			title: "Sync completed",
			message: "Sync completed successfully.",
		},
		server_notice: {
			title: "Server notice",
			message: "New financial recommendation available.",
		},
		spending_limit_warning: {
			title: "Spending limit warning",
			message: "Monthly expenses are close to your limit.",
		},
	};

	const fallback = fallbackByType[type];
	const event = parseServerEventRecord(payload, fallback.title, fallback.message);
	if (!event) {
		return null;
	}

	return {
		type,
		payload: event,
		receivedAt,
	};
}

export function parseRealtimeEventData(payload: unknown): RealtimeEvent | null {
	const source = asObject(payload);
	if (!source || typeof source.type !== "string") {
		return null;
	}

	const receivedAt = Math.max(
		0,
		Math.trunc(asNumber(source.receivedAt ?? source.received_at, Date.now())),
	);

	if (source.type === "transaction_created") {
		const transaction = normalizeTransactionRecord(source.payload);
		if (!transaction) {
			return null;
		}

		return {
			type: "transaction_created",
			payload: transaction,
			receivedAt,
		};
	}

	if (
		source.type === "goals_check_requested" ||
		source.type === "income_usage_alert" ||
		source.type === "budget_alert" ||
		source.type === "sync_completed" ||
		source.type === "server_notice" ||
		source.type === "spending_limit_warning"
	) {
		return parseServerRealtimeEvent(source.type, source.payload, receivedAt);
	}

	return null;
}

export function deserializeRealtimeEvent(rawMessage: string): RealtimeEvent | null {
	const parsed = JSON.parse(rawMessage) as unknown;
	return parseRealtimeEventData(parsed);
}

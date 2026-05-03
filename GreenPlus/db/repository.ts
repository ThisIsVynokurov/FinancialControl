import { and, desc, eq } from "drizzle-orm";

import {
	normalizeTransactionRecord as normalizeSharedTransactionRecord,
	toSqlDateTime as toSharedSqlDateTime,
} from "@/utils/transactionNormalization";
import { db } from "./client";
import {
	monthlyGoalsTable,
	notificationsTable,
	transactionsTable,
	type MonthlyGoalRow,
	type NotificationRow,
	type TransactionRow,
	userSettingsTable,
	type UserSettingsRow,
} from "./schema";
import type {
	DatabaseSnapshot,
	MonthlyGoalInput,
	MonthlyGoalRecord,
	NewTransactionInput,
	NotificationInput,
	NotificationRecord,
	TransactionRecord,
	UserSettingsInput,
	UserSettingsRecord,
} from "@/types/models";

const DEFAULT_USER_SETTINGS: Omit<UserSettingsRecord, "updatedAt"> = {
	id: 1,
	nickname: "GreenUser",
	averageIncome: 0,
	familyStatus: "Single",
	age: 25,
};

const SEED_TRANSACTIONS: Array<Omit<TransactionRecord, "id" | "updatedAt">> = [
	{
		datetime: "2023-05-11 15:54:38",
		amount: -3198.94,
		category: "Transport",
		storeName: "Houston Group",
		description: "Recently company detail form range a.",
	},
	{
		datetime: "2024-04-21 22:21:55",
		amount: 129.93,
		category: "Grocery",
		storeName: "Anderson-Phillips",
		description: "Anything son baby power heart will not up.",
	},
];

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
	return toSharedSqlDateTime(date);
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

function normalizeMonthKey(value: unknown): string {
	const fallback = (() => {
		const date = new Date();
		return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
	})();
	const asText = toSafeString(value, fallback);

	if (/^\d{4}-\d{2}$/.test(asText)) {
		return asText;
	}

	if (/^\d{4}-\d{2}-\d{2}/.test(asText)) {
		return asText.slice(0, 7);
	}

	const parsed = new Date(asText);
	if (!Number.isNaN(parsed.getTime())) {
		return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}`;
	}

	return fallback;
}

function mapTransactionRow(row: TransactionRow): TransactionRecord {
	return {
		id: row.id,
		datetime: row.datetime,
		amount: row.amount,
		category: row.category,
		storeName: row.storeName,
		description: row.description,
		updatedAt: row.updatedAt,
	};
}

function mapUserSettingsRow(row: UserSettingsRow): UserSettingsRecord {
	return {
		id: row.id,
		nickname: row.nickname,
		averageIncome: row.averageIncome,
		familyStatus: row.familyStatus,
		age: row.age,
		updatedAt: row.updatedAt,
	};
}

function mapMonthlyGoalRow(row: MonthlyGoalRow): MonthlyGoalRecord {
	return {
		id: row.id,
		title: row.title,
		type: row.type as MonthlyGoalRecord["type"],
		category: row.category,
		targetAmount: row.targetAmount,
		month: row.month,
		isActive: row.isActive === 1,
		createdAt: row.createdAt,
	};
}

export function normalizeTransactionRecord(input: unknown): TransactionRecord | null {
	return normalizeSharedTransactionRecord(input);
}

export function normalizeUserSettingsRecord(input: unknown): UserSettingsRecord | null {
	const source = asObject(input);
	if (!source) {
		return null;
	}

	return {
		id: Math.max(1, toSafeInteger(pickFirst(source, ["id"]), 1)),
		nickname: toSafeString(pickFirst(source, ["nickname", "nick", "name"]), DEFAULT_USER_SETTINGS.nickname),
		averageIncome: toSafeNumber(
			pickFirst(source, ["averageIncome", "avgIncome", "average_income", "avg_income"]),
			DEFAULT_USER_SETTINGS.averageIncome,
		),
		familyStatus: toSafeString(
			pickFirst(source, ["familyStatus", "family_status"]),
			DEFAULT_USER_SETTINGS.familyStatus,
		),
		age: toSafeInteger(pickFirst(source, ["age"]), DEFAULT_USER_SETTINGS.age),
		updatedAt: toSafeInteger(
			pickFirst(source, ["updatedAt", "updated_at", "lastUpdated", "last_updated"]),
			Date.now(),
		),
	};
}

export function computeSnapshotUpdatedAt(
	transactions: TransactionRecord[],
	userSettings: UserSettingsRecord | null,
): number {
	let latest = 0;

	for (const transaction of transactions) {
		if (transaction.updatedAt > latest) {
			latest = transaction.updatedAt;
		}
	}

	if (userSettings && userSettings.updatedAt > latest) {
		latest = userSettings.updatedAt;
	}

	return latest;
}

export function normalizeDatabaseSnapshot(input: unknown): DatabaseSnapshot | null {
	const source = asObject(input);
	if (!source) {
		return null;
	}

	const rawTransactions = Array.isArray(source.transactions) ? source.transactions : [];
	const transactions = rawTransactions
		.map((item) => normalizeTransactionRecord(item))
		.filter((item): item is TransactionRecord => item !== null)
		.sort((a, b) => b.datetime.localeCompare(a.datetime));

	const settingsRaw = pickFirst(source, ["userSettings", "user_settings", "settings"]);
	const userSettings = normalizeUserSettingsRecord(settingsRaw);
	const parsedUpdatedAt = toSafeInteger(
		pickFirst(source, ["updatedAt", "updated_at", "lastUpdated", "last_updated"]),
		0,
	);

	const fallbackUpdatedAt = computeSnapshotUpdatedAt(transactions, userSettings);
	const updatedAt = parsedUpdatedAt > 0 ? parsedUpdatedAt : fallbackUpdatedAt;

	return {
		transactions,
		userSettings,
		updatedAt,
	};
}

export async function seedDatabaseIfEmpty(): Promise<void> {
	const existingTransaction = await db
		.select({ id: transactionsTable.id })
		.from(transactionsTable)
		.limit(1);

	if (!existingTransaction.length) {
		const baseUpdatedAt = Date.now();
		await db.insert(transactionsTable).values(
			SEED_TRANSACTIONS.map((transaction, index) => ({
				...transaction,
				updatedAt: baseUpdatedAt - index,
			})),
		);
	}

	const existingSettings = await db
		.select()
		.from(userSettingsTable)
		.where(eq(userSettingsTable.id, DEFAULT_USER_SETTINGS.id))
		.limit(1);

	if (!existingSettings.length) {
		await db.insert(userSettingsTable).values({
			...DEFAULT_USER_SETTINGS,
			updatedAt: Date.now(),
		});
	}
}

export async function listTransactions(): Promise<TransactionRecord[]> {
	const rows = await db
		.select()
		.from(transactionsTable)
		.orderBy(desc(transactionsTable.datetime), desc(transactionsTable.id));

	return rows.map(mapTransactionRow);
}

export async function getTransactionById(id: number): Promise<TransactionRecord | null> {
	const rows = await db
		.select()
		.from(transactionsTable)
		.where(eq(transactionsTable.id, id))
		.limit(1);

	if (!rows.length) {
		return null;
	}

	return mapTransactionRow(rows[0]);
}

export async function createTransaction(input: NewTransactionInput): Promise<TransactionRecord> {
	const now = Date.now();
	const toInsert: typeof transactionsTable.$inferInsert = {
		datetime: normalizeDateTime(input.datetime),
		amount: toSafeNumber(input.amount, 0),
		category: toSafeString(input.category, "Uncategorized"),
		storeName: toSafeString(input.storeName, ""),
		description: toSafeString(input.description, ""),
		updatedAt: now,
	};

	await db.insert(transactionsTable).values(toInsert);

	const insertedRows = await db
		.select()
		.from(transactionsTable)
		.orderBy(desc(transactionsTable.id))
		.limit(1);

	if (!insertedRows.length) {
		throw new Error("Failed to save transaction");
	}

	return mapTransactionRow(insertedRows[0]);
}

export async function updateTransaction(
	id: number,
	input: NewTransactionInput,
): Promise<TransactionRecord | null> {
	const existing = await getTransactionById(id);
	if (!existing) {
		return null;
	}

	const nextValue = {
		datetime: normalizeDateTime(input.datetime),
		amount: toSafeNumber(input.amount, 0),
		category: toSafeString(input.category, "Uncategorized"),
		storeName: toSafeString(input.storeName, ""),
		description: toSafeString(input.description, ""),
		updatedAt: Date.now(),
	};

	await db
		.update(transactionsTable)
		.set(nextValue)
		.where(eq(transactionsTable.id, id));

	return await getTransactionById(id);
}

export async function deleteTransaction(id: number): Promise<boolean> {
	const existing = await getTransactionById(id);
	if (!existing) {
		return false;
	}

	await db.delete(transactionsTable).where(eq(transactionsTable.id, id));
	return true;
}

export async function upsertTransaction(transaction: TransactionRecord): Promise<void> {
	const normalized = normalizeTransactionRecord(transaction);
	if (!normalized) {
		return;
	}

	const value: typeof transactionsTable.$inferInsert = {
		id: normalized.id,
		datetime: normalized.datetime,
		amount: normalized.amount,
		category: normalized.category,
		storeName: normalized.storeName,
		description: normalized.description,
		updatedAt: normalized.updatedAt,
	};

	await db
		.insert(transactionsTable)
		.values(value)
		.onConflictDoUpdate({
			target: transactionsTable.id,
			set: {
				datetime: value.datetime,
				amount: value.amount,
				category: value.category,
				storeName: value.storeName,
				description: value.description,
				updatedAt: value.updatedAt,
			},
		});
}

export async function getUserSettings(): Promise<UserSettingsRecord> {
	const rows = await db
		.select()
		.from(userSettingsTable)
		.where(eq(userSettingsTable.id, DEFAULT_USER_SETTINGS.id))
		.limit(1);

	if (rows.length) {
		return mapUserSettingsRow(rows[0]);
	}

	const fallback: UserSettingsRecord = {
		...DEFAULT_USER_SETTINGS,
		updatedAt: Date.now(),
	};

	await db.insert(userSettingsTable).values(fallback);
	return fallback;
}

export async function updateUserSettings(input: UserSettingsInput): Promise<UserSettingsRecord> {
	const nextValue: UserSettingsRecord = {
		id: DEFAULT_USER_SETTINGS.id,
		nickname: toSafeString(input.nickname, DEFAULT_USER_SETTINGS.nickname),
		averageIncome: toSafeNumber(input.averageIncome, DEFAULT_USER_SETTINGS.averageIncome),
		familyStatus: toSafeString(input.familyStatus, DEFAULT_USER_SETTINGS.familyStatus),
		age: toSafeInteger(input.age, DEFAULT_USER_SETTINGS.age),
		updatedAt: Date.now(),
	};

	await db
		.insert(userSettingsTable)
		.values(nextValue)
		.onConflictDoUpdate({
			target: userSettingsTable.id,
			set: {
				nickname: nextValue.nickname,
				averageIncome: nextValue.averageIncome,
				familyStatus: nextValue.familyStatus,
				age: nextValue.age,
				updatedAt: nextValue.updatedAt,
			},
		});

	return nextValue;
}

export async function listMonthlyGoals(month?: string): Promise<MonthlyGoalRecord[]> {
	const targetMonth = month ? normalizeMonthKey(month) : null;
	const rows = targetMonth
		? await db
			.select()
			.from(monthlyGoalsTable)
			.where(and(eq(monthlyGoalsTable.month, targetMonth), eq(monthlyGoalsTable.isActive, 1)))
			.orderBy(desc(monthlyGoalsTable.createdAt), desc(monthlyGoalsTable.id))
		: await db
			.select()
			.from(monthlyGoalsTable)
			.where(eq(monthlyGoalsTable.isActive, 1))
			.orderBy(desc(monthlyGoalsTable.createdAt), desc(monthlyGoalsTable.id));

	return rows.map(mapMonthlyGoalRow);
}

export async function getMonthlyGoalById(id: number): Promise<MonthlyGoalRecord | null> {
	const rows = await db
		.select()
		.from(monthlyGoalsTable)
		.where(eq(monthlyGoalsTable.id, id))
		.limit(1);

	if (!rows.length) {
		return null;
	}

	return mapMonthlyGoalRow(rows[0]);
}

export async function saveMonthlyGoal(input: MonthlyGoalInput): Promise<MonthlyGoalRecord> {
	const nextValue = {
		title: toSafeString(input.title, "Category spending limit"),
		type: input.type,
		category: input.type === "category_limit" ? toSafeString(input.category, "Other") : "",
		targetAmount: Math.max(0, toSafeNumber(input.targetAmount, 0)),
		month: normalizeMonthKey(input.month),
		isActive: input.isActive === false ? 0 : 1,
		createdAt: Date.now(),
	} satisfies Omit<typeof monthlyGoalsTable.$inferInsert, "id">;

	if (input.id) {
		await db
			.update(monthlyGoalsTable)
			.set(nextValue)
			.where(eq(monthlyGoalsTable.id, input.id));

		const updatedRows = await db
			.select()
			.from(monthlyGoalsTable)
			.where(eq(monthlyGoalsTable.id, input.id))
			.limit(1);

		if (!updatedRows.length) {
			throw new Error("Failed to update monthly goal");
		}

		return mapMonthlyGoalRow(updatedRows[0]);
	}

	await db.insert(monthlyGoalsTable).values(nextValue);

	const insertedRows = await db
		.select()
		.from(monthlyGoalsTable)
		.orderBy(desc(monthlyGoalsTable.id))
		.limit(1);

	if (!insertedRows.length) {
		throw new Error("Failed to save monthly goal");
	}

	return mapMonthlyGoalRow(insertedRows[0]);
}

export async function deleteMonthlyGoal(id: number): Promise<boolean> {
	const existing = await getMonthlyGoalById(id);
	if (!existing) {
		return false;
	}

	await db.delete(monthlyGoalsTable).where(eq(monthlyGoalsTable.id, id));
	return true;
}

function mapNotificationRow(row: NotificationRow): NotificationRecord {
	return {
		id: row.id,
		title: row.title,
		message: row.message,
		severity: row.severity as NotificationRecord["severity"],
		category: row.category,
		relatedGoalId: row.relatedGoalId ?? null,
		dedupKey: row.dedupKey,
		createdAt: row.createdAt,
		isRead: row.isRead === 1,
	};
}

export async function listNotifications(): Promise<NotificationRecord[]> {
	const rows = await db
		.select()
		.from(notificationsTable)
		.orderBy(desc(notificationsTable.createdAt), desc(notificationsTable.id));

	return rows.map(mapNotificationRow);
}

export async function countUnreadNotifications(): Promise<number> {
	const rows = await db
		.select({ id: notificationsTable.id })
		.from(notificationsTable)
		.where(eq(notificationsTable.isRead, 0));

	return rows.length;
}

export async function countAllNotifications(): Promise<number> {
	const rows = await db
		.select({ id: notificationsTable.id })
		.from(notificationsTable);

	return rows.length;
}

export async function createNotification(
	input: NotificationInput,
): Promise<NotificationRecord | null> {
	const toInsert = {
		title: input.title,
		message: input.message,
		severity: input.severity,
		category: input.category,
		relatedGoalId: input.relatedGoalId ?? null,
		dedupKey: input.dedupKey,
		createdAt: Date.now(),
		isRead: 0,
	} satisfies Omit<typeof notificationsTable.$inferInsert, "id">;

	await db.insert(notificationsTable).values(toInsert).onConflictDoNothing();

	const rows = await db
		.select()
		.from(notificationsTable)
		.where(eq(notificationsTable.dedupKey, input.dedupKey))
		.limit(1);

	return rows.length ? mapNotificationRow(rows[0]) : null;
}

export async function markAllNotificationsAsRead(): Promise<void> {
	await db.update(notificationsTable).set({ isRead: 1 });
}

export async function clearAllNotifications(): Promise<void> {
	await db.delete(notificationsTable);
}

export async function exportDatabaseSnapshot(): Promise<DatabaseSnapshot> {
	const [transactions, userSettings] = await Promise.all([
		listTransactions(),
		getUserSettings(),
	]);

	return {
		transactions,
		userSettings,
		updatedAt: computeSnapshotUpdatedAt(transactions, userSettings),
	};
}

export async function replaceDatabaseSnapshot(snapshot: DatabaseSnapshot): Promise<void> {
	await db.delete(transactionsTable);

	if (snapshot.transactions.length) {
		const values: Array<typeof transactionsTable.$inferInsert> = [];

		for (const item of snapshot.transactions) {
			const normalized = normalizeTransactionRecord(item);
			if (!normalized) {
				continue;
			}

			values.push({
				id: normalized.id,
				datetime: normalized.datetime,
				amount: normalized.amount,
				category: normalized.category,
				storeName: normalized.storeName,
				description: normalized.description,
				updatedAt: normalized.updatedAt,
			});
		}

		if (values.length) {
			// SQLite has a max number of bound variables per statement,
			// so large snapshots must be inserted in batches.
			const BATCH_SIZE = 100;
			for (let index = 0; index < values.length; index += BATCH_SIZE) {
				const batch = values.slice(index, index + BATCH_SIZE);
				await db.insert(transactionsTable).values(batch);
			}
		}
	}
	const normalizedSettings = snapshot.userSettings
		? normalizeUserSettingsRecord(snapshot.userSettings)
		: null;

	if (normalizedSettings) {
		await db
			.insert(userSettingsTable)
			.values(normalizedSettings)
			.onConflictDoUpdate({
				target: userSettingsTable.id,
				set: {
					nickname: normalizedSettings.nickname,
					averageIncome: normalizedSettings.averageIncome,
					familyStatus: normalizedSettings.familyStatus,
					age: normalizedSettings.age,
					updatedAt: normalizedSettings.updatedAt,
				},
			});
	}
}

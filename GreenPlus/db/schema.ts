import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const transactionsTable = sqliteTable("transactions", {
	id: integer("id").primaryKey({ autoIncrement: true }),
	datetime: text("datetime").notNull(),
	amount: real("amount").notNull(),
	category: text("category").notNull(),
	storeName: text("store_name").notNull(),
	description: text("description").notNull(),
	updatedAt: integer("updated_at").notNull(),
});

export const userSettingsTable = sqliteTable("user_settings", {
	id: integer("id").primaryKey(),
	nickname: text("nickname").notNull(),
	averageIncome: real("average_income").notNull(),
	familyStatus: text("family_status").notNull(),
	age: integer("age").notNull(),
	updatedAt: integer("updated_at").notNull(),
});

export const monthlyGoalsTable = sqliteTable("monthly_goals", {
	id: integer("id").primaryKey({ autoIncrement: true }),
	title: text("title").notNull(),
	type: text("type").notNull(),
	category: text("category").notNull(),
	targetAmount: real("target_amount").notNull(),
	month: text("month").notNull(),
	isActive: integer("is_active").notNull(),
	createdAt: integer("created_at").notNull(),
});

export const notificationsTable = sqliteTable("notifications", {
	id: integer("id").primaryKey({ autoIncrement: true }),
	title: text("title").notNull(),
	message: text("message").notNull(),
	severity: text("severity").notNull(),
	category: text("category").notNull(),
	relatedGoalId: integer("related_goal_id"),
	dedupKey: text("dedup_key").notNull().unique(),
	createdAt: integer("created_at").notNull(),
	isRead: integer("is_read").notNull().default(0),
});

export type TransactionRow = typeof transactionsTable.$inferSelect;
export type UserSettingsRow = typeof userSettingsTable.$inferSelect;
export type MonthlyGoalRow = typeof monthlyGoalsTable.$inferSelect;
export type NotificationRow = typeof notificationsTable.$inferSelect;

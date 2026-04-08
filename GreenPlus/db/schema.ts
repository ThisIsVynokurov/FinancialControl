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

export type TransactionRow = typeof transactionsTable.$inferSelect;
export type UserSettingsRow = typeof userSettingsTable.$inferSelect;
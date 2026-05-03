import { drizzle } from "drizzle-orm/expo-sqlite";
import { openDatabaseSync } from "expo-sqlite";

export const sqlite = openDatabaseSync("greenplus.db");
export const db = drizzle(sqlite);

let databaseInitialized = false;

export function initDatabase(): void {
	if (databaseInitialized) {
		return;
	}

	sqlite.execSync(`
		PRAGMA journal_mode = WAL;

		CREATE TABLE IF NOT EXISTS transactions (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			datetime TEXT NOT NULL,
			amount REAL NOT NULL,
			category TEXT NOT NULL,
			store_name TEXT NOT NULL,
			description TEXT NOT NULL,
			updated_at INTEGER NOT NULL
		);

		CREATE INDEX IF NOT EXISTS idx_transactions_datetime
		ON transactions(datetime DESC);

		CREATE TABLE IF NOT EXISTS user_settings (
			id INTEGER PRIMARY KEY,
			nickname TEXT NOT NULL,
			average_income REAL NOT NULL,
			family_status TEXT NOT NULL,
			age INTEGER NOT NULL,
			updated_at INTEGER NOT NULL
		);

		CREATE TABLE IF NOT EXISTS monthly_goals (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			title TEXT NOT NULL,
			type TEXT NOT NULL,
			category TEXT NOT NULL,
			target_amount REAL NOT NULL,
			month TEXT NOT NULL,
			is_active INTEGER NOT NULL,
			created_at INTEGER NOT NULL
		);

		CREATE INDEX IF NOT EXISTS idx_monthly_goals_month
		ON monthly_goals(month DESC);

		CREATE TABLE IF NOT EXISTS notifications (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			title TEXT NOT NULL,
			message TEXT NOT NULL,
			severity TEXT NOT NULL,
			category TEXT NOT NULL,
			related_goal_id INTEGER,
			dedup_key TEXT NOT NULL UNIQUE,
			created_at INTEGER NOT NULL,
			is_read INTEGER NOT NULL DEFAULT 0
		);
	`);

	databaseInitialized = true;
}

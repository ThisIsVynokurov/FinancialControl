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
	`);

	databaseInitialized = true;
}
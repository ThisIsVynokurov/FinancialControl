import { initDatabase } from "@/db/client";
import {
	exportDatabaseSnapshot,
	getTransactionById,
	normalizeDatabaseSnapshot,
	normalizeTransactionRecord,
	replaceDatabaseSnapshot,
	seedDatabaseIfEmpty,
	upsertTransaction,
} from "@/db/repository";
import type { TransactionRecord } from "@/types/models";

import {
	getDatabaseFromServer,
	getApiBaseUrl,
	getTransactionFromServer,
	sendDatabaseToServer,
} from "./api";

let bootstrapPromise: Promise<void> | null = null;
let closeSyncPromise: Promise<void> | null = null;

async function ensureBootstrap(): Promise<void> {
	if (!bootstrapPromise) {
		bootstrapPromise = (async () => {
			initDatabase();
			await seedDatabaseIfEmpty();
		})();
	}

	await bootstrapPromise;
}

export async function initializeStorageAndSyncOnStart(): Promise<void> {
	await ensureBootstrap();
	console.log(`[sync] startup check using ${getApiBaseUrl()}`);

	try {
		const localSnapshot = await exportDatabaseSnapshot();
		const remotePayload = await getDatabaseFromServer();
		const remoteSnapshot = normalizeDatabaseSnapshot(remotePayload);

		if (!remoteSnapshot) {
			console.log("[sync] startup: remote snapshot is empty or invalid");
			return;
		}

		console.log(
			`[sync] startup compare local(updatedAt=${localSnapshot.updatedAt}, tx=${localSnapshot.transactions.length}) remote(updatedAt=${remoteSnapshot.updatedAt}, tx=${remoteSnapshot.transactions.length})`,
		);

		if (remoteSnapshot.updatedAt > localSnapshot.updatedAt) {
			await replaceDatabaseSnapshot(remoteSnapshot);
			console.log(
				`[sync] startup action: pulled remote DB -> local replaced (${remoteSnapshot.transactions.length} tx)`,
			);
			return;
		}

		if (localSnapshot.updatedAt > remoteSnapshot.updatedAt) {
			await sendDatabaseToServer(localSnapshot);
			console.log(
				`[sync] startup action: pushed local DB -> server (${localSnapshot.transactions.length} tx)`,
			);
			return;
		}

		console.log("[sync] startup action: snapshots have equal freshness, no transfer");
	} catch (error) {
		console.log("[sync] startup sync skipped", error);
	}
}

export interface TransactionSyncResult {
	transaction: TransactionRecord | null;
	source: "server" | "local";
}

export async function syncOnTransactionOpen(
	id: number,
): Promise<TransactionSyncResult> {
	await ensureBootstrap();

	const localTransaction = await getTransactionById(id);

	try {
		const remotePayload = await getTransactionFromServer(id);
		const remoteTransaction = normalizeTransactionRecord(remotePayload);

		if (remoteTransaction) {
			await upsertTransaction(remoteTransaction);
			return { transaction: remoteTransaction, source: "server" };
		}
	} catch (error) {
		console.log("[sync] transaction sync skipped", error);
	}

	return { transaction: localTransaction, source: "local" };
}

export async function syncLocalSnapshotToServer(): Promise<boolean> {
	await ensureBootstrap();

	try {
		const localSnapshot = await exportDatabaseSnapshot();
		const remotePayload = await getDatabaseFromServer();
		const remoteSnapshot = normalizeDatabaseSnapshot(remotePayload);

		if (!remoteSnapshot) {
			await sendDatabaseToServer(localSnapshot);
			console.log(
				`[sync] immediate action: pushed local DB -> server (${localSnapshot.transactions.length} tx, remote missing)`,
			);
			return true;
		}

		if (localSnapshot.updatedAt <= remoteSnapshot.updatedAt) {
			console.log(
				`[sync] immediate action: skipped push (local updatedAt=${localSnapshot.updatedAt} <= remote updatedAt=${remoteSnapshot.updatedAt})`,
			);
			return false;
		}

		await sendDatabaseToServer(localSnapshot);
		console.log(
			`[sync] immediate action: pushed local DB -> server (${localSnapshot.transactions.length} tx)`,
		);
		return true;
	} catch (error) {
		console.log("[sync] immediate sync skipped", error);
		return false;
	}
}

export async function syncOnAppClose(): Promise<void> {
	await ensureBootstrap();

	if (closeSyncPromise) {
		return closeSyncPromise;
	}

	closeSyncPromise = (async () => {
		try {
			await syncLocalSnapshotToServer();
		} finally {
			closeSyncPromise = null;
		}
	})();

	await closeSyncPromise;
}

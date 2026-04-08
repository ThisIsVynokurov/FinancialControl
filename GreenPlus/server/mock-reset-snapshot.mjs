import { buildDefaultSnapshot, createForcedUpdatedAt, writeSnapshot } from "./mock-data-utils.mjs";

const forceTimestampArg = process.argv.find((item) => item.startsWith("--updated-at="));
const emptyTransactions = process.argv.includes("--empty-transactions");

const updatedAt = forceTimestampArg
	? Number.parseInt(forceTimestampArg.slice("--updated-at=".length), 10)
	: createForcedUpdatedAt();

if (!Number.isFinite(updatedAt) || updatedAt <= 0) {
	throw new Error("Invalid --updated-at value");
}

const snapshot = buildDefaultSnapshot(updatedAt);

if (emptyTransactions) {
	snapshot.transactions = [];
	snapshot.updatedAt = updatedAt;
}

await writeSnapshot(snapshot);

console.log("[mock] Snapshot reset complete");
console.log(`[mock] Transactions: ${snapshot.transactions.length}`);
console.log(`[mock] UpdatedAt: ${snapshot.updatedAt}`);
console.log("[mock] Client will replace local DB with this snapshot on next GET /api/db sync.");
import { resolve } from "node:path";

import {
	buildDatasetSnapshot,
	createForcedUpdatedAt,
	readSnapshot,
	writeSnapshot,
} from "./mock-data-utils.mjs";

function readArgValue(name) {
	const prefix = `--${name}=`;
	const raw = process.argv.find((item) => item.startsWith(prefix));
	if (!raw) {
		return null;
	}

	return raw.slice(prefix.length).trim();
}

const datasetArg = readArgValue("dataset");
const keepCurrentSettings = process.argv.includes("--keep-current-settings");
const forceTimestampArg = readArgValue("updated-at");

const datasetPath = datasetArg ? resolve(process.cwd(), datasetArg) : undefined;
const forcedUpdatedAt = forceTimestampArg
	? Number.parseInt(forceTimestampArg, 10)
	: createForcedUpdatedAt();

if (!Number.isFinite(forcedUpdatedAt) || forcedUpdatedAt <= 0) {
	throw new Error("Invalid --updated-at value");
}

const currentSnapshot = await readSnapshot();
const baseSettings = keepCurrentSettings ? currentSnapshot.userSettings : null;

const nextSnapshot = await buildDatasetSnapshot({
	datasetPath,
	updatedAt: forcedUpdatedAt,
	baseSettings,
});

await writeSnapshot(nextSnapshot);

console.log("[mock] Forced dataset snapshot written");
console.log(`[mock] Transactions: ${nextSnapshot.transactions.length}`);
console.log(`[mock] UpdatedAt: ${nextSnapshot.updatedAt}`);
console.log(`[mock] Source CSV: ${datasetPath ?? "server/dataset.csv"}`);
console.log("[mock] Client will treat this DB as newer during GET /api/db sync.");
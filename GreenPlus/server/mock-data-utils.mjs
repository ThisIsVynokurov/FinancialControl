import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const DEFAULT_SERVER_DIR = resolve(process.cwd(), "server");

export const DATA_FILE = resolve(DEFAULT_SERVER_DIR, "server-data.json");
export const DATASET_FILE = resolve(DEFAULT_SERVER_DIR, "dataset.csv");

const DEFAULT_FORCE_OFFSET_MS = 1_000_000_000_000;

function pad(value) {
	return String(value).padStart(2, "0");
}

function toSqlDateTime(date) {
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function parseCsvLine(line) {
	const fields = [];
	let current = "";
	let inQuotes = false;

	for (let index = 0; index < line.length; index += 1) {
		const char = line[index];

		if (char === '"') {
			const nextChar = line[index + 1];
			if (inQuotes && nextChar === '"') {
				current += '"';
				index += 1;
				continue;
			}

			inQuotes = !inQuotes;
			continue;
		}

		if (char === "," && !inQuotes) {
			fields.push(current);
			current = "";
			continue;
		}

		current += char;
	}

	fields.push(current);
	return fields.map((field) => field.trim());
}

function normalizeDateTime(value) {
	if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}:\d{2}$/.test(value.trim())) {
		return value.trim();
	}

	const parsed = new Date(value ?? "");
	if (!Number.isNaN(parsed.getTime())) {
		return toSqlDateTime(parsed);
	}

	return toSqlDateTime(new Date());
}

function toSafeNumber(value, fallback = 0) {
	if (typeof value === "number" && Number.isFinite(value)) {
		return value;
	}

	if (typeof value === "string") {
		const parsed = Number.parseFloat(value.replace(",", ".").trim());
		if (Number.isFinite(parsed)) {
			return parsed;
		}
	}

	return fallback;
}

export function createForcedUpdatedAt(offsetMs = DEFAULT_FORCE_OFFSET_MS) {
	return Date.now() + offsetMs;
}

export function buildDefaultSnapshot(updatedAt = Date.now()) {
	return {
		transactions: [
			{
				id: 1,
				datetime: "2023-05-11 15:54:38",
				amount: -3198.94,
				category: "Transport",
				storeName: "Houston Group",
				description: "Recently company detail form range a.",
				updatedAt,
			},
			{
				id: 2,
				datetime: "2024-04-21 22:21:55",
				amount: 129.93,
				category: "Grocery",
				storeName: "Anderson-Phillips",
				description: "Anything son baby power heart will not up.",
				updatedAt,
			},
		],
		userSettings: {
			id: 1,
			nickname: "GreenUser",
			averageIncome: 4200,
			familyStatus: "Single",
			age: 25,
			updatedAt,
		},
		updatedAt,
	};
}

export async function ensureDataFile() {
	if (existsSync(DATA_FILE)) {
		return;
	}

	await mkdir(dirname(DATA_FILE), { recursive: true });
	await writeSnapshot(buildDefaultSnapshot());
}

export async function readSnapshot() {
	await ensureDataFile();
	const raw = await readFile(DATA_FILE, "utf8");
	return JSON.parse(raw);
}

export async function writeSnapshot(snapshot) {
	await mkdir(dirname(DATA_FILE), { recursive: true });
	await writeFile(DATA_FILE, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
}

export async function parseDatasetCsv(datasetPath = DATASET_FILE) {
	const raw = await readFile(datasetPath, "utf8");
	const lines = raw
		.split(/\r?\n/)
		.map((line) => line.trim())
		.filter((line) => line.length > 0);

	if (lines.length <= 1) {
		return [];
	}

	const transactions = [];

	for (let lineIndex = 1; lineIndex < lines.length; lineIndex += 1) {
		const fields = parseCsvLine(lines[lineIndex]);
		if (fields.length < 5) {
			continue;
		}

		transactions.push({
			id: transactions.length + 1,
			datetime: normalizeDateTime(fields[0]),
			amount: toSafeNumber(fields[1], 0),
			category: fields[2] || "Uncategorized",
			storeName: fields[3] || "",
			description: fields.slice(4).join(",") || "",
		});
	}

	return transactions;
}

export async function buildDatasetSnapshot(options = {}) {
	const {
		datasetPath = DATASET_FILE,
		updatedAt = createForcedUpdatedAt(),
		baseSettings = null,
	} = options;

	const transactions = await parseDatasetCsv(datasetPath);
	const snapshot = buildDefaultSnapshot(updatedAt);

	snapshot.transactions = transactions.map((transaction) => ({
		...transaction,
		updatedAt,
	}));

	if (baseSettings && typeof baseSettings === "object") {
		snapshot.userSettings = {
			id: 1,
			nickname: String(baseSettings.nickname ?? "GreenUser"),
			averageIncome: toSafeNumber(baseSettings.averageIncome, 4200),
			familyStatus: String(baseSettings.familyStatus ?? "Single"),
			age: Math.max(1, Math.trunc(toSafeNumber(baseSettings.age, 25))),
			updatedAt,
		};
	} else {
		snapshot.userSettings.updatedAt = updatedAt;
	}

	snapshot.updatedAt = updatedAt;
	return snapshot;
}
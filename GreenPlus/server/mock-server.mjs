import { createServer } from "node:http";

import {
	buildDefaultSnapshot,
	ensureDataFile,
	readSnapshot,
	writeSnapshot,
} from "./mock-data-utils.mjs";

const PORT = Number.parseInt(process.env.PORT ?? "3000", 10);
function toSafeTimestamp(value) {
	if (typeof value === "number" && Number.isFinite(value)) {
		return Math.trunc(value);
	}

	if (typeof value === "string") {
		const parsed = Number.parseInt(value, 10);
		if (Number.isFinite(parsed)) {
			return parsed;
		}
	}

	return 0;
}

async function readBody(req) {
	const chunks = [];

	for await (const chunk of req) {
		chunks.push(chunk);
	}

	const body = Buffer.concat(chunks).toString("utf8").trim();
	if (!body) {
		return null;
	}

	return JSON.parse(body);
}

function sendJson(res, statusCode, payload) {
	res.writeHead(statusCode, {
		"Access-Control-Allow-Origin": "*",
		"Access-Control-Allow-Methods": "GET,POST,OPTIONS",
		"Access-Control-Allow-Headers": "Content-Type",
		"Content-Type": "application/json; charset=utf-8",
	});
	res.end(`${JSON.stringify(payload)}\n`);
}

const server = createServer(async (req, res) => {
	if (!req.url || !req.method) {
		sendJson(res, 400, { error: "Bad request" });
		return;
	}

	if (req.method === "OPTIONS") {
		res.writeHead(204, {
			"Access-Control-Allow-Origin": "*",
			"Access-Control-Allow-Methods": "GET,POST,OPTIONS",
			"Access-Control-Allow-Headers": "Content-Type",
		});
		res.end();
		return;
	}

	try {
		if (req.url === "/api/db" && req.method === "GET") {
			const snapshot = await readSnapshot();
			sendJson(res, 200, snapshot);
			return;
		}

		if (req.url === "/api/db" && req.method === "POST") {
			const nextSnapshot = await readBody(req);
			if (!nextSnapshot || typeof nextSnapshot !== "object") {
				sendJson(res, 400, { error: "Invalid payload" });
				return;
			}

			const currentSnapshot = await readSnapshot();
			const currentUpdatedAt = toSafeTimestamp(currentSnapshot?.updatedAt);
			const incomingUpdatedAt = toSafeTimestamp(nextSnapshot.updatedAt);

			if (incomingUpdatedAt < currentUpdatedAt) {
				sendJson(res, 200, {
					ok: true,
					skipped: true,
					reason: "stale_snapshot",
					currentUpdatedAt,
					incomingUpdatedAt,
				});
				return;
			}

			nextSnapshot.updatedAt = Math.max(Date.now(), incomingUpdatedAt, currentUpdatedAt);
			await writeSnapshot(nextSnapshot);
			sendJson(res, 200, { ok: true, updatedAt: nextSnapshot.updatedAt });
			return;
		}

		const transactionMatch = req.url.match(/^\/api\/transaction\/(\d+)$/);
		if (transactionMatch && req.method === "GET") {
			const id = Number.parseInt(transactionMatch[1], 10);
			const snapshot = await readSnapshot();
			const transaction = Array.isArray(snapshot.transactions)
				? snapshot.transactions.find((item) => item.id === id)
				: null;

			if (!transaction) {
				sendJson(res, 404, { error: "Transaction not found" });
				return;
			}

			sendJson(res, 200, transaction);
			return;
		}

		sendJson(res, 404, { error: "Endpoint not found" });
	} catch (error) {
		sendJson(res, 500, {
			error: "Internal server error",
			details: error instanceof Error ? error.message : "Unknown error",
		});
	}
});

await ensureDataFile();

if (process.env.REINIT_MOCK_DB === "1") {
	await writeSnapshot(buildDefaultSnapshot(Date.now()));
	console.log("[mock] server-data.json reinitialized");
}

server.listen(PORT, () => {
	console.log(`GreenPlus mock API is running on http://localhost:${PORT}/api`);
});



import { SocketManager, type WebSocketLike } from "@/services/SocketManager";
import { deserializeRealtimeEvent } from "@/services/realtimeMessageParser";
import type { RealtimeEvent } from "@/types/realtime";

interface FakeSocketManagerOptions {
	reconnectDelayMs?: number;
	minIntervalMs?: number;
	maxIntervalMs?: number;
}

function randomBetween(min: number, max: number): number {
	return Math.floor(Math.random() * (max - min + 1)) + min;
}

function nextGoalsCheckRequestedMessage(): string {
	const now = Date.now();

	return JSON.stringify({
		type: "goals_check_requested",
		receivedAt: now,
		payload: {
			reason: randomBetween(0, 1) === 0 ? "server_sync" : "heartbeat",
		},
	});
}

function nextSyncCompletedMessage(): string {
	const now = Date.now();

	return JSON.stringify({
		type: "sync_completed",
		receivedAt: now,
		payload: {
			id: `sync-${now}`,
			title: "Синхронізацію завершено.",
			message: "Синхронізацію завершено.",
			createdAt: now,
		},
	});
}

function nextServerNoticeMessage(): string {
	const now = Date.now();

	return JSON.stringify({
		type: "server_notice",
		receivedAt: now,
		payload: {
			id: `notice-${now}`,
			title: "Goals check scheduled.",
			message: "Background goal verification is available.",
			createdAt: now,
		},
	});
}

function nextServerEventMessage(): string {
	const eventFactories = [
		nextGoalsCheckRequestedMessage,
		nextGoalsCheckRequestedMessage,
		nextGoalsCheckRequestedMessage,
		nextSyncCompletedMessage,
		nextServerNoticeMessage,
	];
	const factoryIndex = randomBetween(0, eventFactories.length - 1);
	return eventFactories[factoryIndex]();
}

class FakeWebSocket implements WebSocketLike {
	readyState = 0;
	onopen: (() => void) | null = null;
	onclose: (() => void) | null = null;
	onerror: (() => void) | null = null;
	onmessage: ((event: { data: unknown }) => void) | null = null;
	private readonly minIntervalMs: number;
	private readonly maxIntervalMs: number;
	private openTimeout: ReturnType<typeof setTimeout> | null = null;
	private messageTimeout: ReturnType<typeof setTimeout> | null = null;
	private closed = false;

	constructor(
		private readonly url: string,
		minIntervalMs: number,
		maxIntervalMs: number,
	) {
		this.minIntervalMs = minIntervalMs;
		this.maxIntervalMs = maxIntervalMs;
		this.scheduleOpen();
	}

	send(data: string): void {
		if (this.readyState !== 1 || this.closed) {
			return;
		}

		const parsed = deserializeRealtimeEvent(data);
		if (parsed) {
			this.emitMessage(data);
		}
	}

	close(): void {
		if (this.closed) {
			return;
		}

		this.closed = true;
		this.readyState = 3;
		this.clearTimers();
		this.onclose?.();
	}

	private scheduleOpen(): void {
		this.openTimeout = setTimeout(() => {
			if (this.closed) {
				return;
			}

			this.readyState = 1;
			this.onopen?.();
			this.scheduleNextMessage();
		}, 200);
	}

	private scheduleNextMessage(): void {
		if (this.closed || this.readyState !== 1) {
			return;
		}

		const delay = randomBetween(this.minIntervalMs, this.maxIntervalMs);
		this.messageTimeout = setTimeout(() => {
			if (this.closed || this.readyState !== 1) {
				return;
			}

			const data = nextServerEventMessage();
			this.emitMessage(data);
			this.scheduleNextMessage();
		}, delay);
	}

	private emitMessage(data: string): void {
		if (this.closed) {
			return;
		}

		this.onmessage?.({ data });
	}

	private clearTimers(): void {
		if (this.openTimeout) {
			clearTimeout(this.openTimeout);
			this.openTimeout = null;
		}

		if (this.messageTimeout) {
			clearTimeout(this.messageTimeout);
			this.messageTimeout = null;
		}
	}
}

export class FakeSocketManager extends SocketManager<RealtimeEvent> {
	constructor(options: FakeSocketManagerOptions = {}) {
		const minIntervalMs = options.minIntervalMs ?? 3000;
		const maxIntervalMs = Math.max(minIntervalMs, options.maxIntervalMs ?? 5000);

		super({
			createSocket: (url: string) => new FakeWebSocket(url, minIntervalMs, maxIntervalMs),
			deserializeMessage: deserializeRealtimeEvent,
			reconnectDelayMs: options.reconnectDelayMs ?? 1200,
			maxReconnectAttempts: 1,
		});
	}
}

export function createAppSocketManager(): SocketManager<RealtimeEvent> {
	return new FakeSocketManager();
}

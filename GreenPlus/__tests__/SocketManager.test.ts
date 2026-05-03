import { act } from "@testing-library/react-native";

import { SocketManager } from "@/services/SocketManager";
import { deserializeRealtimeEvent } from "@/services/realtimeMessageParser";
import { SocketConnectionState, type RealtimeEvent } from "@/types/realtime";

class MockWebSocket {
	readyState = 0;
	onopen: (() => void) | null = null;
	onclose: ((event?: { code?: number; reason?: string }) => void) | null = null;
	onerror: ((event?: unknown) => void) | null = null;
	onmessage: ((event: { data: unknown }) => void) | null = null;
	sentMessages: string[] = [];
	closeCalls: Array<{ code?: number; reason?: string }> = [];

	send(data: string): void {
		this.sentMessages.push(data);
	}

	close(code?: number, reason?: string): void {
		this.closeCalls.push({ code, reason });
		this.readyState = 3;
		this.onclose?.({ code, reason });
	}

	triggerOpen(): void {
		this.readyState = 1;
		this.onopen?.();
	}

	triggerMessage(data: unknown): void {
		this.onmessage?.({ data });
	}

	triggerClose(code = 1006, reason = "unexpected"): void {
		this.readyState = 3;
		this.onclose?.({ code, reason });
	}
}

describe("SocketManager", () => {
	let sockets: MockWebSocket[];
	let manager: SocketManager<RealtimeEvent>;
	let consoleSpy: jest.SpyInstance;

	beforeEach(() => {
		jest.useFakeTimers();
		sockets = [];
		consoleSpy = jest.spyOn(console, "log").mockImplementation(() => undefined);
		manager = new SocketManager<RealtimeEvent>({
			createSocket: () => {
				const socket = new MockWebSocket();
				sockets.push(socket);
				return socket;
			},
			deserializeMessage: deserializeRealtimeEvent,
			reconnectDelayMs: 1000,
			maxReconnectAttempts: 1,
		});
	});

	afterEach(() => {
		jest.useRealTimers();
		consoleSpy.mockRestore();
	});

	it("starts in Disconnected state", () => {
		expect(manager.getState()).toBe(SocketConnectionState.Disconnected);
	});

	it("connect() moves state to Connecting", () => {
		manager.connect("ws://greenplus.test");

		expect(manager.getState()).toBe(SocketConnectionState.Connecting);
	});

	it("moves to Connected after the socket opens", () => {
		manager.connect("ws://greenplus.test");

		act(() => {
			sockets[0].triggerOpen();
		});

		expect(manager.getState()).toBe(SocketConnectionState.Connected);
	});

	it("moves to Disconnected after disconnect()", () => {
		manager.connect("ws://greenplus.test");
		act(() => {
			sockets[0].triggerOpen();
		});

		manager.disconnect();

		expect(manager.getState()).toBe(SocketConnectionState.Disconnected);
	});

	it("send(message) sends payloads while connected", () => {
		manager.connect("ws://greenplus.test");
		act(() => {
			sockets[0].triggerOpen();
		});

		const result = manager.send({ ping: true });

		expect(result).toBe(true);
		expect(sockets[0].sentMessages).toEqual(['{"ping":true}']);
	});

	it("send(message) does not crash when the socket is inactive", () => {
		expect(() => manager.send({ ping: true })).not.toThrow();
		expect(manager.send({ ping: true })).toBe(false);
	});

	it("parses valid JSON messages into app data and delivers them to onMessage handler", () => {
		const handler = jest.fn();
		manager.onMessage(handler);
		manager.connect("ws://greenplus.test");
		act(() => {
			sockets[0].triggerOpen();
			sockets[0].triggerMessage(
				JSON.stringify({
					type: "budget_alert",
					receivedAt: 1710000001000,
					payload: {
						id: "alert-1",
						title: "Budget warning",
						message: "Dining expenses are rising.",
						severity: "warning",
						createdAt: 1710000001000,
					},
				}),
			);
		});

		expect(handler).toHaveBeenCalledWith({
			type: "budget_alert",
			receivedAt: 1710000001000,
			payload: {
				id: "alert-1",
				title: "Budget warning",
				message: "Dining expenses are rising.",
				severity: "warning",
				createdAt: 1710000001000,
			},
		});
	});

	it("ignores invalid JSON without crashing", () => {
		const handler = jest.fn();
		manager.onMessage(handler);
		manager.connect("ws://greenplus.test");

		expect(() => {
			act(() => {
				sockets[0].triggerOpen();
				sockets[0].triggerMessage("{invalid-json");
			});
		}).not.toThrow();

		expect(handler).not.toHaveBeenCalled();
	});

	it("unexpected close moves to Reconnecting and retries after a delay", () => {
		const stateHandler = jest.fn();
		manager.onStateChange(stateHandler);
		manager.connect("ws://greenplus.test");
		act(() => {
			sockets[0].triggerOpen();
			sockets[0].triggerClose();
		});

		expect(manager.getState()).toBe(SocketConnectionState.Reconnecting);
		expect(stateHandler).toHaveBeenCalledWith(SocketConnectionState.Reconnecting);
		expect(sockets).toHaveLength(1);

		act(() => {
			jest.advanceTimersByTime(999);
		});
		expect(sockets).toHaveLength(1);

		act(() => {
			jest.advanceTimersByTime(1);
		});

		expect(sockets).toHaveLength(2);
		expect(manager.getState()).toBe(SocketConnectionState.Connecting);
	});

	it("failed retry moves to Disconnected and disconnect() prevents reconnect", () => {
		const stateHandler = jest.fn();
		manager.onStateChange(stateHandler);
		manager.connect("ws://greenplus.test");

		act(() => {
			sockets[0].triggerOpen();
			sockets[0].triggerClose();
		});

		act(() => {
			jest.advanceTimersByTime(1000);
		});

		expect(sockets).toHaveLength(2);

		act(() => {
			sockets[1].triggerClose();
		});

		expect(manager.getState()).toBe(SocketConnectionState.Disconnected);
		expect(stateHandler).toHaveBeenLastCalledWith(SocketConnectionState.Disconnected);

		manager.connect("ws://greenplus.test");
		act(() => {
			sockets[2].triggerOpen();
			sockets[2].triggerClose();
		});
		manager.disconnect();

		act(() => {
			jest.advanceTimersByTime(5000);
		});

		expect(sockets).toHaveLength(3);
		expect(manager.getState()).toBe(SocketConnectionState.Disconnected);
	});
});

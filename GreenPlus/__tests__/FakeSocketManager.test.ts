import { act } from "@testing-library/react-native";

import { FakeSocketManager } from "@/services/FakeSocketManager";
import type { RealtimeEvent } from "@/types/realtime";

describe("FakeSocketManager", () => {
	beforeEach(() => {
		jest.useFakeTimers();
	});

	afterEach(() => {
		jest.useRealTimers();
	});

	it("emits raw JSON string events with goals_check_requested type instead of fake transactions", () => {
		const manager = new FakeSocketManager({
			minIntervalMs: 3000,
			maxIntervalMs: 3000,
		});
		const handler = jest.fn<(event: RealtimeEvent) => void>();
		manager.onMessage(handler);

		manager.connect("ws://greenplus.test");

		act(() => {
			jest.advanceTimersByTime(3200);
		});

		expect(handler).toHaveBeenCalledTimes(1);

		const event = handler.mock.calls[0][0];
		expect(["goals_check_requested", "sync_completed", "server_notice"]).toContain(event.type);
		expect(event.type).not.toBe("transaction_created");
		expect(event.payload).not.toHaveProperty("datetime");
		expect(event.payload).not.toHaveProperty("amount");

		manager.disconnect();
	});

	it("uses a delay of at least 3 seconds and stops emitting after disconnect()", () => {
		const manager = new FakeSocketManager({
			minIntervalMs: 3000,
			maxIntervalMs: 3000,
		});
		const handler = jest.fn<(event: RealtimeEvent) => void>();
		manager.onMessage(handler);

		manager.connect("ws://greenplus.test");

		act(() => {
			jest.advanceTimersByTime(3199);
		});
		expect(handler).not.toHaveBeenCalled();

		act(() => {
			jest.advanceTimersByTime(1);
		});
		expect(handler).toHaveBeenCalledTimes(1);

		manager.disconnect();
		handler.mockClear();

		act(() => {
			jest.advanceTimersByTime(30000);
		});

		expect(handler).not.toHaveBeenCalled();
	});
});

import { act, render, screen, waitFor } from "@testing-library/react-native";

import HomeScreen from "@/app/(drawer)";
import { useRealtimeUpdates } from "@/context/RealtimeUpdatesContext";
import {
	countUnreadNotifications,
	createNotification,
	listMonthlyGoals,
	listTransactions,
} from "@/db/repository";
import { SocketConnectionState, type RealtimeServerEvent } from "@/types/realtime";
import type { MonthlyGoalRecord, TransactionRecord } from "@/types/models";
import { useRouter } from "expo-router";

jest.mock("expo-router", () => ({
	useLocalSearchParams: jest.fn(),
	useRouter: jest.fn(),
}));

jest.mock("@/context/RealtimeUpdatesContext", () => ({
	useRealtimeUpdates: jest.fn(),
}));

jest.mock("@/db/repository", () => ({
	listTransactions: jest.fn(),
	listMonthlyGoals: jest.fn(),
	countUnreadNotifications: jest.fn(),
	createNotification: jest.fn(),
	toSqlDateTime: jest.fn(() => "2026-05-02 10:00:00"),
}));

jest.mock("@/services/syncService", () => ({
	syncLocalSnapshotToServer: jest.fn(),
}));

jest.mock("@/components/MonthlyBarChart", () => {
	const React = require("react");
	const { Text } = require("react-native");

	return ({ transactions, mode }: { transactions: unknown[]; mode: string }) =>
		React.createElement(
			Text,
			{ testID: `bar-${mode}-count` },
			`Bar ${mode}: ${transactions.length}`,
		);
});

jest.mock("@/components/MonthlyDonutChart", () => {
	const React = require("react");
	const { Text } = require("react-native");

	return ({ transactions, mode }: { transactions: unknown[]; mode: string }) =>
		React.createElement(
			Text,
			{ testID: `donut-${mode}-count` },
			`Donut ${mode}: ${transactions.length}`,
		);
});

jest.mock("@/components/TransactionItem", () => {
	const React = require("react");
	const { Text } = require("react-native");

	return ({ transaction }: { transaction: TransactionRecord }) =>
		React.createElement(
			Text,
			{ testID: `transaction-${transaction.id}` },
			transaction.description || transaction.category,
		);
});

const mockedUseRouter = useRouter as jest.MockedFunction<typeof useRouter>;
const mockedUseRealtimeUpdates = useRealtimeUpdates as jest.MockedFunction<typeof useRealtimeUpdates>;
const mockedListTransactions = listTransactions as jest.MockedFunction<typeof listTransactions>;
const mockedListMonthlyGoals = listMonthlyGoals as jest.MockedFunction<typeof listMonthlyGoals>;
const mockedCountUnreadNotifications = countUnreadNotifications as jest.MockedFunction<typeof countUnreadNotifications>;
const mockedCreateNotification = createNotification as jest.MockedFunction<typeof createNotification>;

const routerMock = {
	push: jest.fn(),
	replace: jest.fn(),
};

const currentMonthKey = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;
const previousMonthDate = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 15);
const previousMonthKey = `${previousMonthDate.getFullYear()}-${String(previousMonthDate.getMonth() + 1).padStart(2, "0")}`;

const localTransactions: TransactionRecord[] = [
	{
		id: 101,
		datetime: `${currentMonthKey}-02 10:00:00`,
		amount: 1000,
		category: "Salary",
		storeName: "Payroll",
		description: "Local salary",
		updatedAt: 1710000000000,
	},
	{
		id: 102,
		datetime: `${currentMonthKey}-03 12:00:00`,
		amount: -800,
		category: "Grocery",
		storeName: "Fresh Foods",
		description: "Monthly groceries",
		updatedAt: 1710000001000,
	},
	{
		id: 103,
		datetime: `${currentMonthKey}-04 09:00:00`,
		amount: -210,
		category: "Transport",
		storeName: "Train",
		description: "Transport pass",
		updatedAt: 1710000002000,
	},
	{
		id: 104,
		datetime: `${previousMonthKey}-10 09:00:00`,
		amount: -600,
		category: "Grocery",
		storeName: "Old Foods",
		description: "Previous month trip",
		updatedAt: 1710000003000,
	},
];

const activeGoals: MonthlyGoalRecord[] = [
	{
		id: 1,
		title: "Grocery limit",
		type: "category_limit",
		category: "Grocery",
		targetAmount: 1000,
		month: currentMonthKey,
		isActive: true,
		createdAt: 1710000000000,
	},
	{
		id: 2,
		title: "Transport limit",
		type: "category_limit",
		category: "Transport",
		targetAmount: 300,
		month: currentMonthKey,
		isActive: true,
		createdAt: 1710000001000,
	},
];

const goalsCheckRequestedEvent: RealtimeServerEvent = {
	type: "goals_check_requested",
	receivedAt: 1710000000000,
	payload: {
		reason: "server_sync",
	},
};

const serverNoticeEvent: RealtimeServerEvent = {
	type: "server_notice",
	receivedAt: 1710000010000,
	payload: {
		id: "notice-1",
		title: "Goals check scheduled.",
		message: "Background goal verification is available.",
		createdAt: 1710000010000,
	},
};

describe("current app screens", () => {
	let realtimeState: {
		connectionState: SocketConnectionState;
		latestServerEvent: RealtimeServerEvent | null;
	};
	let consoleErrorSpy: jest.SpyInstance;

	beforeEach(() => {
		jest.useRealTimers();
		consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
		routerMock.push.mockReset();
		routerMock.replace.mockReset();
		mockedUseRouter.mockReturnValue(routerMock as never);
		realtimeState = {
			connectionState: SocketConnectionState.Connected,
			latestServerEvent: null,
		};
		mockedUseRealtimeUpdates.mockImplementation(() => realtimeState);
		mockedListTransactions.mockResolvedValue(localTransactions);
		mockedListMonthlyGoals.mockResolvedValue(activeGoals);
		mockedCountUnreadNotifications.mockResolvedValue(0);
		mockedCreateNotification.mockResolvedValue(null);
	});

	afterEach(() => {
		jest.useRealTimers();
		consoleErrorSpy.mockRestore();
	});

	it("Home screen shows WebSocket connection state badge", async () => {
		render(<HomeScreen />);

		expect(screen.getByText("Home")).toBeTruthy();
		expect(screen.getByText("Connected")).toBeTruthy();

		await waitFor(() => {
			expect(screen.getByText("Local salary")).toBeTruthy();
		});
	});

	it("goals_check_requested triggers goal analysis and shows toast only for real category alert", async () => {
		jest.useFakeTimers();
		const { rerender } = render(<HomeScreen />);

		await waitFor(() => {
			expect(screen.getByText("Local salary")).toBeTruthy();
		});

		realtimeState = {
			...realtimeState,
			latestServerEvent: goalsCheckRequestedEvent,
		};

		rerender(<HomeScreen />);

		expect(screen.getByText("Grocery limit reached 80% of the monthly limit.")).toBeTruthy();
		expect(screen.queryByText("server_sync")).toBeNull();
		expect(screen.getByText("Bar expense: 3")).toBeTruthy();

		act(() => {
			jest.advanceTimersByTime(2500);
		});

		expect(screen.queryByText("Grocery limit reached 80% of the monthly limit.")).toBeNull();
	});

	it("WebSocket server_notice event does not add fake transactions or show raw event payload", async () => {
		const { rerender } = render(<HomeScreen />);

		await waitFor(() => {
			expect(screen.getByText("Local salary")).toBeTruthy();
		});

		const transactionCountBefore = screen.getAllByTestId(/^transaction-/).length;

		realtimeState = {
			...realtimeState,
			latestServerEvent: serverNoticeEvent,
		};

		rerender(<HomeScreen />);

		const transactionCountAfter = screen.getAllByTestId(/^transaction-/).length;
		expect(transactionCountAfter).toBe(transactionCountBefore);

		expect(screen.queryByText("Background goal verification is available.")).toBeNull();
		expect(screen.queryByText("Goals check scheduled.")).toBeNull();
	});
});

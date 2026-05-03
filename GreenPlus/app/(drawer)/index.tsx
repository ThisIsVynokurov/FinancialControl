import MonthlyBarChart from "@/components/MonthlyBarChart";
import MonthlyDonutChart from "@/components/MonthlyDonutChart";
import TransactionItem from "@/components/TransactionItem";
import BottomPrimaryNav, { PRIMARY_BOTTOM_NAV_HEIGHT } from "@/components/ui/BottomPrimaryNav";
import AppRoundButton from "@/components/ui/AppRoundButton";
import { appTheme, getConnectionStateColor } from "@/constants/theme";
import { useRealtimeUpdates } from "@/context/RealtimeUpdatesContext";
import {
	countUnreadNotifications,
	createNotification,
	listMonthlyGoals,
	listTransactions,
} from "@/db/repository";
import { checkMonthlyGoals } from "@/services/goalAnalysis";
import type { MonthlyGoalRecord, TransactionRecord } from "@/types/models";
import { SocketConnectionState } from "@/types/realtime";
import { useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
	ActivityIndicator,
	Dimensions,
	Image,
	NativeScrollEvent,
	NativeSyntheticEvent,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

const logoIcon = require("../../icons/logo.png");
const settingsIcon = require("../../icons/settings.png");
const notificationIcon = require("../../icons/notification.png");
const ACTION_CONTROLS_BOTTOM_OFFSET = PRIMARY_BOTTOM_NAV_HEIGHT + 26;

const SCREEN_WIDTH = Dimensions.get("window").width;
const CARD_HORIZONTAL_PADDING = 16;
const CARD_WIDTH = SCREEN_WIDTH - CARD_HORIZONTAL_PADDING * 2;
const TOAST_DURATION_MS = 2500;

type CardType = "bar-expense" | "bar-income" | "donut-expense" | "donut-income";
const CARD_TYPES: CardType[] = ["bar-expense", "bar-income", "donut-expense", "donut-income"];

const CARD_LABELS: Record<CardType, string> = {
	"bar-expense": "Expenses",
	"bar-income": "Income",
	"donut-expense": "Expenses by category",
	"donut-income": "Income by category",
};

interface DailyGroup {
	date: string;
	items: TransactionRecord[];
	total: number;
}

function formatCurrency(value: number): string {
	return `${value.toFixed(2)} $`;
}

function formatDateLabel(date: string): string {
	const parts = date.split("-");
	if (parts.length !== 3) return date;
	return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

function formatMonthLabel(month: string): string {
	const [year, m] = month.split("-");
	const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
	return `${months[Number(m) - 1]} ${year}`;
}

function groupByDate(transactions: TransactionRecord[]): DailyGroup[] {
	const map = new Map<string, TransactionRecord[]>();
	for (const transaction of transactions) {
		const dateKey = transaction.datetime.split(" ")[0] ?? transaction.datetime;
		const items = map.get(dateKey) ?? [];
		items.push(transaction);
		map.set(dateKey, items);
	}
	return [...map.entries()]
		.sort(([a], [b]) => b.localeCompare(a))
		.map(([date, items]) => ({
			date,
			items,
			total: items.reduce((sum, item) => sum + item.amount, 0),
		}));
}

function formatConnectionLabel(connectionState: SocketConnectionState): string {
	if (connectionState === SocketConnectionState.Connected) {
		return "Connected";
	}

	if (connectionState === SocketConnectionState.Connecting) {
		return "Connecting";
	}

	if (connectionState === SocketConnectionState.Reconnecting) {
		return "Reconnecting";
	}

	return "Disconnected";
}

function getCurrentMonthKey(): string {
	const date = new Date();
	const month = String(date.getMonth() + 1).padStart(2, "0");
	return `${date.getFullYear()}-${month}`;
}

export default function HomeScreen() {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const { connectionState, latestServerEvent } = useRealtimeUpdates();
	const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
	const [monthlyGoals, setMonthlyGoals] = useState<MonthlyGoalRecord[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [activeIndex, setActiveIndex] = useState(0);
	const [toastMessage, setToastMessage] = useState<string | null>(null);
	const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
	const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const hasMountedRef = useRef(false);
	const lastAlertSignatureRef = useRef<string | null>(null);
	const previousEventKeyRef = useRef<string | null>(null);

	const loadHomeData = useCallback(async () => {
		try {
			const [localTransactions, savedGoals, unreadCount] = await Promise.all([
				listTransactions(),
				listMonthlyGoals(getCurrentMonthKey()),
				countUnreadNotifications(),
			]);
			setTransactions(localTransactions);
			setMonthlyGoals(savedGoals);
			setUnreadNotificationCount(unreadCount);
		} catch (error) {
			console.log("[home] failed to load home data", error);
		} finally {
			setIsLoading(false);
		}
	}, []);

	useFocusEffect(
		useCallback(() => {
			void loadHomeData();
		}, [loadHomeData]),
	);

	const groupedTransactions = useMemo(() => groupByDate(transactions), [transactions]);

	const chartMonths = useMemo(() => {
		const set = new Set<string>();
		for (const transaction of transactions) {
			set.add(transaction.datetime.slice(0, 7));
		}
		return [...set].sort().reverse();
	}, [transactions]);

	const currentMonthKey = useMemo(() => getCurrentMonthKey(), []);
	const totalCards = chartMonths.length * CARD_TYPES.length;
	const connectionColor = getConnectionStateColor(connectionState);
	const latestServerEventKey = latestServerEvent
		? `${latestServerEvent.type}:${latestServerEvent.receivedAt}`
		: null;

	const onChartScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
		const x = event.nativeEvent.contentOffset.x;
		setActiveIndex(Math.round(x / CARD_WIDTH));
	};

	useEffect(() => {
		if (connectionState !== SocketConnectionState.Connected) {
			lastAlertSignatureRef.current = null;
		}
	}, [connectionState]);

	useEffect(() => {
		if (!hasMountedRef.current) {
			hasMountedRef.current = true;
			previousEventKeyRef.current = latestServerEventKey;
			return;
		}

		if (
			!latestServerEvent ||
			!latestServerEventKey ||
			latestServerEventKey === previousEventKeyRef.current
		) {
			return;
		}

		previousEventKeyRef.current = latestServerEventKey;

		if (latestServerEvent.type !== "goals_check_requested") {
			return;
		}

		const goalAlerts = checkMonthlyGoals(monthlyGoals, transactions, currentMonthKey);
		if (!goalAlerts.length) {
			lastAlertSignatureRef.current = null;
			return;
		}

		const alertSignature = goalAlerts
			.map((alert) => `${alert.goalId}:${alert.status}:${alert.progressPercent}`)
			.join("|");
		if (alertSignature === lastAlertSignatureRef.current) {
			return;
		}

		lastAlertSignatureRef.current = alertSignature;
		setToastMessage(goalAlerts[0].message);

		if (toastTimeoutRef.current) {
			clearTimeout(toastTimeoutRef.current);
		}

		toastTimeoutRef.current = setTimeout(() => {
			setToastMessage(null);
			toastTimeoutRef.current = null;
		}, TOAST_DURATION_MS);

		for (const alert of goalAlerts) {
			void createNotification({
				title: alert.title,
				message: alert.message,
				severity: alert.severity === "critical" ? "critical" : "warning",
				category: alert.goalType === "category_limit" ? alert.title : "",
				relatedGoalId: alert.goalId,
				dedupKey: `${alert.goalId}:${alert.severity}:${currentMonthKey}`,
			}).then((created) => {
				if (created) {
					setUnreadNotificationCount((prev) => prev + 1);
				}
			});
		}
	}, [currentMonthKey, latestServerEvent, latestServerEventKey, monthlyGoals, transactions]);

	useEffect(() => {
		return () => {
			if (toastTimeoutRef.current) {
				clearTimeout(toastTimeoutRef.current);
				toastTimeoutRef.current = null;
			}
		};
	}, []);

	return (
		<SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}>
			<View style={styles.container}>
				{toastMessage ? (
					<View pointerEvents="none" style={styles.toastBanner}>
						<Text style={styles.toastText}>{toastMessage}</Text>
					</View>
				) : null}

				<View style={styles.topActions}>
					<View style={styles.logoCircle}>
						<Image source={logoIcon} style={styles.logoImage} />
					</View>
					<View style={styles.titleBlock}>
						<Text style={styles.screenTitle}>Home</Text>
						<View style={[styles.connectionBadge, { borderColor: connectionColor }]}>
							<View style={[styles.connectionDot, { backgroundColor: connectionColor }]} />
							<Text style={[styles.connectionText, { color: connectionColor }]}>
								{formatConnectionLabel(connectionState)}
							</Text>
						</View>
					</View>
					<View style={styles.rightSlot}>
						<View style={styles.notifButtonWrapper}>
							<AppRoundButton
								accessibilityLabel="Open Notifications"
								imageSource={notificationIcon}
								onPress={() => router.push("/notifications")}
							/>
							{unreadNotificationCount > 0 ? (
								<View style={[styles.notifBadge, styles.notifBadgeActive]} testID="notification-badge-active">
									<Text style={styles.notifBadgeText}>
										{unreadNotificationCount > 9 ? "9+" : unreadNotificationCount}
									</Text>
								</View>
							) : null}
						</View>
						<AppRoundButton
							accessibilityLabel="Open Settings"
							imageSource={settingsIcon}
							onPress={() => router.push("/settings")}
						/>
					</View>
				</View>

				<ScrollView
					contentContainerStyle={styles.mainScrollContent}
					keyboardShouldPersistTaps="handled"
					style={styles.mainScroll}
					testID="home-main-scroll"
				>
					<View style={styles.chartsSection} testID="home-charts-section">
						<Text style={styles.sectionHeading}>Monthly expenses</Text>
						<ScrollView
							horizontal
							pagingEnabled
							showsHorizontalScrollIndicator={false}
							onMomentumScrollEnd={onChartScroll}
							decelerationRate="fast"
							snapToInterval={CARD_WIDTH}
							snapToAlignment="start"
						>
							{chartMonths.map((month) => {
								const monthTransactions = transactions.filter(
									(transaction) => transaction.datetime.slice(0, 7) === month,
								);

								return CARD_TYPES.map((cardType) => (
									<View key={`${month}-${cardType}`} style={[styles.chartCard, { width: CARD_WIDTH }]}>
										<Text style={styles.chartMonthLabel}>
											{formatMonthLabel(month)} · {CARD_LABELS[cardType]}
										</Text>

										{cardType === "bar-expense" && (
											<MonthlyBarChart transactions={monthTransactions} mode="expense" />
										)}
										{cardType === "bar-income" && (
											<MonthlyBarChart transactions={monthTransactions} mode="income" />
										)}
										{cardType === "donut-expense" && (
											<MonthlyDonutChart transactions={monthTransactions} mode="expense" />
										)}
										{cardType === "donut-income" && (
											<MonthlyDonutChart transactions={monthTransactions} mode="income" />
										)}
									</View>
								));
							})}
						</ScrollView>

						{totalCards > 0 ? (
							<View style={styles.dots}>
								{Array.from({ length: totalCards }).map((_, index) => (
									<View key={index} style={[styles.dot, activeIndex === index && styles.dotActive]} />
								))}
							</View>
						) : null}
					</View>

					{isLoading ? (
						<View style={styles.loadingInline}>
							<ActivityIndicator color={appTheme.colors.primary} />
						</View>
					) : null}

					{!isLoading && groupedTransactions.length === 0 ? (
						<View style={styles.emptyCard}>
							<Text style={styles.emptyText}>No transactions yet</Text>
						</View>
					) : null}

					{groupedTransactions.map((group) => (
						<View key={group.date} style={styles.dayCard}>
							<View style={styles.dayHeader}>
								<Text style={styles.dayTitle}>{formatDateLabel(group.date)}</Text>
							</View>
							<View style={styles.dayContent}>
								{group.items.map((transaction, index) => (
									<TransactionItem
										key={transaction.id}
										onPress={() =>
											router.push({
												pathname: "/transaction/[id]",
												params: { id: String(transaction.id) },
											})
										}
										tone={index % 2 === 0 ? "light" : "medium"}
										transaction={transaction}
									/>
								))}
								<View style={styles.totalRow}>
									<Text style={styles.totalLabel}>Total</Text>
									<Text style={styles.totalValue}>{formatCurrency(group.total)}</Text>
								</View>
							</View>
						</View>
					))}
				</ScrollView>

				<View style={[styles.actionControls, { bottom: insets.bottom + ACTION_CONTROLS_BOTTOM_OFFSET }]}>
					<Pressable
						onPress={() => router.push("/expense")}
						style={({ pressed }) => [styles.controlButton, pressed && styles.controlButtonPressed]}
					>
						<Text style={styles.controlButtonText}>-</Text>
					</Pressable>
					<Pressable
						onPress={() => router.push("/add")}
						style={({ pressed }) => [styles.controlButton, pressed && styles.controlButtonPressed]}
					>
						<Text style={styles.controlButtonText}>+</Text>
					</Pressable>
				</View>

				<BottomPrimaryNav activeRoute="home" />
			</View>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	safeArea: {
		backgroundColor: appTheme.colors.screen,
		flex: 1,
	},
	container: {
		backgroundColor: appTheme.colors.screen,
		flex: 1,
		paddingHorizontal: CARD_HORIZONTAL_PADDING,
		paddingTop: 12,
	},
	toastBanner: {
		alignItems: "center",
		alignSelf: "center",
		backgroundColor: "rgba(29, 27, 32, 0.92)",
		borderRadius: 999,
		paddingHorizontal: 14,
		paddingVertical: 8,
		position: "absolute",
		top: 14,
		zIndex: 10,
	},
	toastText: {
		color: appTheme.colors.white,
		fontSize: 12,
		fontWeight: "700",
	},
	topActions: {
		alignItems: "center",
		flexDirection: "row",
		justifyContent: "space-between",
	},
	logoCircle: {
		alignItems: "center",
		backgroundColor: "#B3D2CA",
		borderRadius: 32,
		height: 64,
		justifyContent: "center",
		overflow: "hidden",
		width: 64,
	},
	logoImage: {
		height: 64,
		resizeMode: "contain",
		width: 64,
	},
	screenTitle: {
		color: appTheme.colors.text,
		fontSize: 24,
		fontWeight: "800",
		textAlign: "center",
	},
	titleBlock: {
		alignItems: "center",
		flex: 1,
		gap: 6,
		marginHorizontal: 12,
	},
	connectionBadge: {
		alignItems: "center",
		backgroundColor: "rgba(232, 233, 212, 0.95)",
		borderRadius: 999,
		borderWidth: 2,
		flexDirection: "row",
		gap: 8,
		paddingHorizontal: 12,
		paddingVertical: 5,
	},
	connectionDot: {
		borderRadius: 5,
		height: 10,
		width: 10,
	},
	connectionText: {
		fontSize: 12,
		fontWeight: "700",
	},
	rightSlot: {
		alignItems: "center",
		flexDirection: "row",
		gap: 8,
		height: 64,
		justifyContent: "flex-end",
	},
	notifButtonWrapper: {
		position: "relative",
	},
	notifBadge: {
		alignItems: "center",
		borderColor: appTheme.colors.screen,
		borderRadius: 10,
		borderWidth: 2,
		height: 18,
		justifyContent: "center",
		minWidth: 18,
		position: "absolute",
		right: -3,
		top: -3,
	},
	notifBadgeActive: {
		backgroundColor: appTheme.colors.danger,
	},
	notifBadgeText: {
		color: appTheme.colors.white,
		fontSize: 9,
		fontWeight: "800",
		paddingHorizontal: 2,
	},
	mainScroll: {
		flex: 1,
		marginTop: 12,
	},
	mainScrollContent: {
		gap: 10,
		paddingBottom: PRIMARY_BOTTOM_NAV_HEIGHT + 132,
	},
	chartsSection: {
		paddingBottom: 2,
	},
	sectionHeading: {
		color: appTheme.colors.text,
		fontSize: 16,
		fontWeight: "800",
		marginBottom: 8,
	},
	chartCard: {
		minHeight: 260,
	},
	chartMonthLabel: {
		color: appTheme.colors.text,
		fontSize: 13,
		fontWeight: "700",
		marginBottom: 6,
		textAlign: "center",
	},
	dots: {
		alignItems: "center",
		flexDirection: "row",
		flexWrap: "wrap",
		justifyContent: "center",
		gap: 5,
		marginBottom: 4,
		marginTop: 8,
	},
	dot: {
		backgroundColor: appTheme.colors.cardMedium,
		borderRadius: 4,
		height: 6,
		width: 6,
	},
	dotActive: {
		backgroundColor: appTheme.colors.primary,
		width: 18,
	},
	loadingInline: {
		alignItems: "center",
		paddingVertical: 12,
	},
	emptyCard: {
		alignItems: "center",
		backgroundColor: appTheme.colors.card,
		borderRadius: 20,
		paddingVertical: 18,
	},
	emptyText: {
		color: appTheme.colors.text,
		fontSize: 14,
		fontWeight: "600",
	},
	dayCard: {
		backgroundColor: appTheme.colors.cardMedium,
		borderRadius: 22,
		overflow: "hidden",
	},
	dayHeader: {
		backgroundColor: appTheme.colors.primary,
		paddingHorizontal: 14,
		paddingVertical: 8,
	},
	dayTitle: {
		color: appTheme.colors.text,
		fontSize: 16,
		fontWeight: "700",
	},
	dayContent: {
		gap: 6,
		padding: 8,
	},
	totalRow: {
		alignItems: "center",
		backgroundColor: appTheme.colors.dangerSoft,
		borderRadius: 16,
		flexDirection: "row",
		justifyContent: "space-between",
		paddingHorizontal: 14,
		paddingVertical: 10,
	},
	totalLabel: {
		color: appTheme.colors.text,
		fontSize: 15,
		fontWeight: "700",
	},
	totalValue: {
		color: appTheme.colors.text,
		fontSize: 15,
		fontWeight: "700",
	},
	actionControls: {
		alignItems: "center",
		flexDirection: "row",
		gap: 64,
		justifyContent: "center",
		left: 0,
		position: "absolute",
		right: 0,
	},
	controlButton: {
		alignItems: "center",
		backgroundColor: appTheme.colors.card,
		borderColor: appTheme.colors.borderStrong,
		borderRadius: 32,
		borderWidth: 4,
		height: 64,
		justifyContent: "center",
		width: 64,
	},
	controlButtonPressed: {
		opacity: 0.8,
		transform: [{ scale: 0.96 }],
	},
	controlButtonText: {
		color: appTheme.colors.text,
		fontSize: 34,
		fontWeight: "700",
		lineHeight: 36,
	},
});

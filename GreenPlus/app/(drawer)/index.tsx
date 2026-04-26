import MonthlyBarChart from "@/components/MonthlyBarChart";
import MonthlyDonutChart from "@/components/MonthlyDonutChart";
import TransactionItem from "@/components/TransactionItem";
import { listTransactions } from "@/db/repository";
import type { TransactionRecord } from "@/types/models";
import { useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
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
const ACTION_CONTROLS_BOTTOM_OFFSET = 32;

const SCREEN_WIDTH = Dimensions.get("window").width;
const CARD_HORIZONTAL_PADDING = 16;
const CARD_WIDTH = SCREEN_WIDTH - CARD_HORIZONTAL_PADDING * 2;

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

function formatTotal(value: number): string {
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

export default function HomeScreen() {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [activeIndex, setActiveIndex] = useState(0);
	const chartScrollRef = useRef<ScrollView>(null);

	const loadTransactions = useCallback(async () => {
		try {
			const localTransactions = await listTransactions();
			setTransactions(localTransactions);
		} catch (error) {
			console.log("[home] failed to load transactions", error);
		} finally {
			setIsLoading(false);
		}
	}, []);

	useFocusEffect(
		useCallback(() => {
			void loadTransactions();
		}, [loadTransactions]),
	);

	const groupedTransactions = useMemo(() => groupByDate(transactions), [transactions]);

	const chartMonths = useMemo(() => {
		const set = new Set<string>();
		for (const t of transactions) set.add(t.datetime.slice(0, 7));
		return [...set].sort().reverse();
	}, [transactions]);

	const totalCards = chartMonths.length * CARD_TYPES.length;

	const onChartScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
		const x = e.nativeEvent.contentOffset.x;
		setActiveIndex(Math.round(x / CARD_WIDTH));
	};

	return (
		<SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}>
			<View style={styles.container}>
				<View style={styles.topActions}>
					<View style={styles.logoCircle}>
						<Image source={logoIcon} style={styles.logoImage} />
					</View>
					<Text style={styles.screenTitle}>Home</Text>
					<View style={styles.settingsSlot}>
						<Pressable
							onPress={() => router.push("/settings")}
							style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
						>
							<Image source={settingsIcon} style={styles.actionIcon} />
						</Pressable>
					</View>
				</View>

				<View style={styles.chartsSection}>
					<ScrollView
						ref={chartScrollRef}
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
								(t) => t.datetime.slice(0, 7) === month,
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

					{totalCards > 0 && (
						<View style={styles.dots}>
							{Array.from({ length: totalCards }).map((_, i) => (
								<View key={i} style={[styles.dot, activeIndex === i && styles.dotActive]} />
							))}
						</View>
					)}
				</View>

				<ScrollView contentContainerStyle={styles.listContent} style={styles.listArea}>
					{isLoading && (
						<View style={styles.loadingInline}>
							<ActivityIndicator color="#4D9783" />
						</View>
					)}

					{!isLoading && groupedTransactions.length === 0 && (
						<View style={styles.emptyCard}>
							<Text style={styles.emptyText}>No transactions yet</Text>
						</View>
					)}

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
									<Text style={styles.totalValue}>{formatTotal(group.total)}</Text>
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
			</View>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	safeArea: {
		backgroundColor: "#E8E9D4",
		flex: 1,
	},
	container: {
		backgroundColor: "#E8E9D4",
		flex: 1,
		paddingHorizontal: CARD_HORIZONTAL_PADDING,
		paddingTop: 12,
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
		color: "#1D1B20",
		flex: 1,
		fontSize: 21,
		fontWeight: "800",
		marginHorizontal: 12,
		textAlign: "center",
	},
	settingsSlot: {
		alignItems: "center",
		height: 64,
		justifyContent: "center",
		width: 64,
	},
	iconButton: {
		alignItems: "center",
		backgroundColor: "rgba(204, 225, 220, 0.95)",
		borderColor: "rgba(77, 151, 131, 0.7)",
		borderRadius: 26,
		borderWidth: 3,
		height: 52,
		justifyContent: "center",
		width: 52,
	},
	actionIcon: {
		height: 20,
		resizeMode: "contain",
		width: 20,
	},
	iconButtonPressed: {
		opacity: 0.85,
		transform: [{ scale: 0.97 }],
	},
	chartsSection: {
		marginTop: 12,
	},
	chartCard: {
		minHeight: 260,
	},
	chartMonthLabel: {
		color: "#1D1B20",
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
		marginTop: 8,
		marginBottom: 4,
	},
	dot: {
		backgroundColor: "#99C3B8",
		borderRadius: 4,
		height: 6,
		width: 6,
	},
	dotActive: {
		backgroundColor: "#4D9783",
		width: 18,
	},
	listArea: {
		flex: 1,
	},
	listContent: {
		gap: 10,
		paddingBottom: 140,
		paddingTop: 4,
	},
	loadingInline: {
		alignItems: "center",
		paddingVertical: 12,
	},
	emptyCard: {
		alignItems: "center",
		backgroundColor: "#B3D2CA",
		borderRadius: 20,
		paddingVertical: 18,
	},
	emptyText: {
		color: "#1D1B20",
		fontSize: 14,
		fontWeight: "600",
	},
	dayCard: {
		backgroundColor: "#99C3B8",
		borderRadius: 22,
		overflow: "hidden",
	},
	dayHeader: {
		backgroundColor: "#4D9783",
		paddingHorizontal: 14,
		paddingVertical: 8,
	},
	dayTitle: {
		color: "#1D1B20",
		fontSize: 16,
		fontWeight: "700",
	},
	dayContent: {
		gap: 6,
		padding: 8,
	},
	totalRow: {
		alignItems: "center",
		backgroundColor: "#E08E8E",
		borderRadius: 16,
		flexDirection: "row",
		justifyContent: "space-between",
		paddingHorizontal: 14,
		paddingVertical: 10,
	},
	totalLabel: {
		color: "#1D1B20",
		fontSize: 15,
		fontWeight: "700",
	},
	totalValue: {
		color: "#1D1B20",
		fontSize: 15,
		fontWeight: "700",
	},
	actionControls: {
		alignItems: "center",
		bottom: 20,
		flexDirection: "row",
		gap: 64,
		justifyContent: "center",
		left: 0,
		position: "absolute",
		right: 0,
	},
	controlButton: {
		alignItems: "center",
		backgroundColor: "#B3D2CA",
		borderColor: "rgba(77, 151, 131, 0.75)",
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
		color: "#1D1B20",
		fontSize: 34,
		fontWeight: "700",
		lineHeight: 36,
	},
});

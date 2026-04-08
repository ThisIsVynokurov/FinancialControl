import TransactionItem from "@/components/TransactionItem";
import { listTransactions } from "@/db/repository";
import type { TransactionRecord } from "@/types/models";
import { DrawerActions, useFocusEffect, useNavigation } from "@react-navigation/native";
import { useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
	ActivityIndicator,
	Alert,
	Image,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const logoIcon = require("../../icons/logo.png");
const menuIcon = require("../../icons/menu.png");
const settingsIcon = require("../../icons/settings.png");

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
	if (parts.length !== 3) {
		return date;
	}

	return `${parts[2]}.${parts[1]}.${parts[0]}`;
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

function buildChartBars(transactions: TransactionRecord[]) {
	const monthTotals = new Map<string, number>();

	for (const transaction of transactions) {
		if (transaction.amount >= 0) {
			continue;
		}

		const monthKey = transaction.datetime.slice(0, 7);
		monthTotals.set(
			monthKey,
			(monthTotals.get(monthKey) ?? 0) + Math.abs(transaction.amount),
		);
	}

	const entries = [...monthTotals.entries()]
		.sort(([a], [b]) => a.localeCompare(b))
		.slice(-6);

	const maxValue = entries.reduce((max, [, value]) => Math.max(max, value), 1);

	return entries.map(([month, total]) => ({
		label: month.slice(5),
		total,
		ratio: total / maxValue,
	}));
}

export default function HomeScreen() {
	const router = useRouter();
	const navigation = useNavigation();
	const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
	const [isLoading, setIsLoading] = useState(true);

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

	const groupedTransactions = useMemo(
		() => groupByDate(transactions),
		[transactions],
	);
	const chartBars = useMemo(() => buildChartBars(transactions), [transactions]);

	const openDrawer = () => {
		navigation.dispatch(DrawerActions.openDrawer());
	};

	return (
		<SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}>
			<View style={styles.container}>
				<View style={styles.topActions}>
					<View style={styles.logoCircle}>
						<Image source={logoIcon} style={styles.logoImage} />
					</View>

					<Text style={styles.screenTitle}>Home</Text>

					<View style={styles.actionsPill}>
						<Pressable
							onPress={openDrawer}
							style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
						>
							<Image source={menuIcon} style={styles.actionIcon} />
						</Pressable>

						<Pressable
							onPress={() => router.push("/settings")}
							style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
						>
							<Image source={settingsIcon} style={styles.actionIcon} />
						</Pressable>
					</View>
				</View>

				<View style={styles.chartCard}>
					<Text style={styles.chartTitle}>Monthly expenses</Text>
					{chartBars.length ? (
						<View style={styles.chartBarsRow}>
							{chartBars.map((bar) => (
								<View key={`${bar.label}-${bar.total}`} style={styles.barWrapper}>
									<View style={styles.barBackground}>
										<View
											style={[
												styles.barFill,
												{ height: `${Math.max(8, bar.ratio * 100)}%` },
											]}
										/>
									</View>
									<Text style={styles.barLabel}>{bar.label}</Text>
								</View>
							))}
						</View>
					) : (
						<Text style={styles.chartPlaceholder}>No chart data yet</Text>
					)}
				</View>

				<ScrollView contentContainerStyle={styles.listContent} style={styles.listArea}>
					{isLoading ? (
						<View style={styles.loadingInline}>
							<ActivityIndicator color="#4D9783" />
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
									<Text style={styles.totalValue}>{formatTotal(group.total)}</Text>
								</View>
							</View>
						</View>
					))}
				</ScrollView>

				<View style={styles.actionControls}>
					<Pressable
						onPress={() => Alert.alert("Delete", "Delete flow can be added next")}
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
		paddingHorizontal: 16,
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
	actionsPill: {
		alignItems: "center",
		backgroundColor: "rgba(179, 210, 202, 0.85)",
		borderRadius: 32,
		flexDirection: "row",
		gap: 10,
		height: 64,
		justifyContent: "space-between",
		paddingHorizontal: 8,
		width: 152,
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
	chartCard: {
		backgroundColor: "#CDE1DC",
		borderColor: "#99C3B8",
		borderRadius: 18,
		borderWidth: 3,
		marginTop: 12,
		padding: 12,
	},
	chartTitle: {
		color: "#1D1B20",
		fontSize: 14,
		fontWeight: "700",
		marginBottom: 10,
	},
	chartBarsRow: {
		alignItems: "flex-end",
		flexDirection: "row",
		gap: 12,
		height: 120,
		justifyContent: "space-between",
	},
	barWrapper: {
		alignItems: "center",
		flex: 1,
		gap: 6,
	},
	barBackground: {
		alignItems: "center",
		backgroundColor: "rgba(153, 195, 184, 0.6)",
		borderRadius: 8,
		display: "flex",
		flexDirection: "column",
		height: 95,
		justifyContent: "flex-end",
		overflow: "hidden",
		width: 20,
	},
	barFill: {
		backgroundColor: "#E96657",
		borderRadius: 8,
		width: "100%",
	},
	barLabel: {
		color: "#1D1B20",
		fontSize: 11,
		fontWeight: "600",
	},
	chartPlaceholder: {
		color: "#4F595A",
		fontSize: 13,
		textAlign: "center",
	},
	listArea: {
		flex: 1,
		marginTop: 12,
	},
	listContent: {
		gap: 10,
		paddingBottom: 140,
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
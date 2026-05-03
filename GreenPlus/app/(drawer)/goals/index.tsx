import BottomPrimaryNav, { PRIMARY_BOTTOM_NAV_HEIGHT } from "@/components/ui/BottomPrimaryNav";
import AppActionButton from "@/components/ui/AppActionButton";
import AppRoundButton from "@/components/ui/AppRoundButton";
import { appTheme } from "@/constants/theme";
import { useRealtimeUpdates } from "@/context/RealtimeUpdatesContext";
import { deleteMonthlyGoal, getUserSettings, listMonthlyGoals, listTransactions } from "@/db/repository";
import { analyzeMonthlyGoals, getCurrentMonthKey, type MonthlyGoalProgress } from "@/services/goalAnalysis";
import type { MonthlyGoalRecord, TransactionRecord, UserSettingsRecord } from "@/types/models";
import { useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const logoIcon = require("../../../icons/logo.png");
const settingsIcon = require("../../../icons/settings.png");

function formatCurrency(value: number): string {
	return `${value.toFixed(2)} $`;
}

function getStatusLabel(status: MonthlyGoalProgress["status"]): string {
	if (status === "warning") {
		return "Близько до ліміту";
	}

	if (status === "over_limit") {
		return "Перевищено";
	}

	return "В нормі";
}

function getRowToneStyle(index: number) {
	return index % 2 === 0 ? styles.progressRowLight : styles.progressRowMedium;
}

function getStatusTone(status: MonthlyGoalProgress["status"]) {
	return status === "warning" || status === "over_limit"
		? styles.statusBadgeDanger
		: styles.statusBadgeNormal;
}

function isTransactionInCurrentMonth(transaction: TransactionRecord, currentMonthKey: string) {
	return transaction.datetime.startsWith(currentMonthKey);
}

export default function MonthlyGoalsScreen() {
	const router = useRouter();
	const { latestServerEvent } = useRealtimeUpdates();
	const currentMonthKey = useMemo(() => getCurrentMonthKey(), []);
	const [goals, setGoals] = useState<MonthlyGoalRecord[]>([]);
	const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
	const [userSettings, setUserSettings] = useState<UserSettingsRecord | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [deletingGoalId, setDeletingGoalId] = useState<number | null>(null);
	const previousEventKeyRef = useRef<string | null>(null);

	const loadGoalsData = useCallback(async () => {
		try {
			const [savedGoals, localTransactions, savedSettings] = await Promise.all([
				listMonthlyGoals(currentMonthKey),
				listTransactions(),
				getUserSettings(),
			]);
			setGoals(savedGoals);
			setTransactions(localTransactions);
			setUserSettings(savedSettings);
		} catch (error) {
			console.log("[goals] failed to load monthly goals", error);
		} finally {
			setIsLoading(false);
		}
	}, [currentMonthKey]);

	useFocusEffect(
		useCallback(() => {
			void loadGoalsData();
		}, [loadGoalsData]),
	);

	const latestServerEventKey = latestServerEvent
		? `${latestServerEvent.type}:${latestServerEvent.receivedAt}`
		: null;

	useEffect(() => {
		if (!latestServerEvent || !latestServerEventKey) {
			return;
		}

		if (latestServerEventKey === previousEventKeyRef.current) {
			return;
		}

		previousEventKeyRef.current = latestServerEventKey;

		if (latestServerEvent.type === "goals_check_requested") {
			void loadGoalsData();
		}
	}, [latestServerEvent, latestServerEventKey, loadGoalsData]);

	const categoryProgressItems = useMemo(
		() => analyzeMonthlyGoals(goals, transactions, currentMonthKey),
		[currentMonthKey, goals, transactions],
	);
	const averageIncome = userSettings?.averageIncome ?? 0;
	const spentThisMonth = useMemo(
		() =>
			transactions.reduce((sum, transaction) => {
				if (!isTransactionInCurrentMonth(transaction, currentMonthKey) || transaction.amount >= 0) {
					return sum;
				}

				return sum + Math.abs(transaction.amount);
			}, 0),
		[currentMonthKey, transactions],
	);
	const remainingIncome = averageIncome - spentThisMonth;
	const usedPercent = averageIncome > 0 ? Math.round((spentThisMonth / averageIncome) * 100) : 0;
	const incomeUsageTone = usedPercent >= 80 ? styles.incomeUsageCardDanger : styles.incomeUsageCardNormal;

	const onDeleteGoal = async (goalId: number) => {
		setDeletingGoalId(goalId);
		try {
			const deleted = await deleteMonthlyGoal(goalId);
			if (!deleted) {
				Alert.alert("Error", "Goal not found");
				return;
			}

			await loadGoalsData();
		} catch (error) {
			console.log("[goals] failed to delete goal", error);
			Alert.alert("Error", "Could not delete the goal");
		} finally {
			setDeletingGoalId(null);
		}
	};

	return (
		<SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}>
			<View style={styles.container}>
				<View style={styles.topActions}>
					<View style={styles.logoCircle}>
						<Image source={logoIcon} style={styles.logoImage} />
					</View>
					<View style={styles.titleBlock}>
						<Text style={styles.screenTitle}>Цілі на місяць</Text>
					</View>
					<View style={styles.settingsSlot}>
						<AppRoundButton
							accessibilityLabel="Open Settings"
							imageSource={settingsIcon}
							onPress={() => router.push("/settings")}
						/>
					</View>
				</View>

				<ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
					<View style={styles.headerCard}>
						<View>
							<Text style={styles.headerCardLabel}>Поточний місяць</Text>
							<Text style={styles.headerCardValue}>{currentMonthKey}</Text>
						</View>
						<View style={styles.headerCardAction}>
							<AppActionButton onPress={() => router.push("/goals/add")} title="Додати ціль" />
						</View>
					</View>

					<View style={[styles.incomeUsageCard, incomeUsageTone]}>
						<Text style={styles.incomeUsageTitle}>Використання місячного доходу</Text>

						{averageIncome > 0 ? (
							<View style={styles.incomeUsageStats}>
								<View style={styles.incomeUsageRow}>
									<Text style={styles.incomeUsageLabel}>Average income</Text>
									<Text style={styles.incomeUsageValue}>{formatCurrency(averageIncome)}</Text>
								</View>
								<View style={styles.incomeUsageRow}>
									<Text style={styles.incomeUsageLabel}>Spent this month</Text>
									<Text style={styles.incomeUsageValue}>{formatCurrency(spentThisMonth)}</Text>
								</View>
								<View style={styles.incomeUsageRow}>
									<Text style={styles.incomeUsageLabel}>Remaining</Text>
									<Text style={styles.incomeUsageValue}>{formatCurrency(remainingIncome)}</Text>
								</View>
								<View style={styles.incomeUsageRow}>
									<Text style={styles.incomeUsageLabel}>Used</Text>
									<Text style={styles.incomeUsageValue}>{usedPercent}%</Text>
								</View>
							</View>
						) : (
							<Text style={styles.incomeUsageHint}>Вкажіть середній дохід у налаштуваннях</Text>
						)}
					</View>

					{isLoading ? (
						<View style={styles.loadingCard}>
							<ActivityIndicator color={appTheme.colors.primary} />
						</View>
					) : null}

					<View style={styles.sectionCard}>
						<Text style={styles.sectionTitle}>Ліміти витрат</Text>

						{categoryProgressItems.length > 0 ? (
							<View style={styles.progressList}>
								{categoryProgressItems.map((item, index) => (
									<View key={item.goal.id} style={[styles.progressRow, getRowToneStyle(index)]}>
										<View style={styles.progressHeader}>
											<Text style={styles.progressName}>{item.goal.title}</Text>
											<View style={[styles.statusBadge, getStatusTone(item.status)]}>
												<Text style={styles.statusBadgeText}>{getStatusLabel(item.status)}</Text>
											</View>
										</View>
										<Text style={styles.progressLine}>
											Категорія: {item.goal.category}
										</Text>
										<Text style={styles.progressLine}>
											Витрачено: {formatCurrency(item.currentSpentThisMonth)} / Ліміт: {formatCurrency(item.goal.targetAmount)}
										</Text>
										<Text style={styles.progressLine}>
											Залишилось: {formatCurrency(item.remainingAmount)} · Використано: {item.progressPercent}%
										</Text>
										<View style={styles.goalActions}>
											<Pressable
												accessibilityLabel={`Редагувати ${item.goal.title}`}
												onPress={() =>
													router.push({
														pathname: "/goals/[id]",
														params: { id: String(item.goal.id) },
													})
												}
												style={({ pressed }) => [
													styles.goalActionButton,
													styles.goalActionButtonEdit,
													pressed && styles.goalActionButtonPressed,
												]}
											>
												<Text style={styles.goalActionText}>Редагувати</Text>
											</Pressable>
											<Pressable
												accessibilityLabel={`Видалити ${item.goal.title}`}
												disabled={deletingGoalId === item.goal.id}
												onPress={() => void onDeleteGoal(item.goal.id)}
												style={({ pressed }) => [
													styles.goalActionButton,
													styles.goalActionButtonDelete,
													(pressed || deletingGoalId === item.goal.id) && styles.goalActionButtonPressed,
												]}
											>
												<Text style={styles.goalActionText}>
													{deletingGoalId === item.goal.id ? "Видалення..." : "Видалити"}
												</Text>
											</Pressable>
										</View>
									</View>
								))}
							</View>
						) : (
							<View style={styles.emptyCard}>
								<Text style={styles.emptyText}>Поки що немає цілей за категоріями. Додайте першу ціль окремою формою.</Text>
							</View>
						)}
					</View>
				</ScrollView>

				<BottomPrimaryNav activeRoute="goals" />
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
	titleBlock: {
		alignItems: "center",
		flex: 1,
		marginHorizontal: 12,
	},
	screenTitle: {
		color: appTheme.colors.text,
		fontSize: 24,
		fontWeight: "800",
		textAlign: "center",
	},
	settingsSlot: {
		alignItems: "center",
		height: 64,
		justifyContent: "center",
		width: 64,
	},
	content: {
		gap: 12,
		paddingBottom: PRIMARY_BOTTOM_NAV_HEIGHT + 60,
		paddingTop: 12,
	},
	headerCard: {
		backgroundColor: appTheme.colors.card,
		borderRadius: 22,
		gap: 12,
		padding: 14,
	},
	headerCardLabel: {
		color: appTheme.colors.subtext,
		fontSize: 12,
		fontWeight: "700",
	},
	headerCardValue: {
		color: appTheme.colors.text,
		fontSize: 18,
		fontWeight: "800",
		marginTop: 4,
	},
	headerCardAction: {
		marginTop: 2,
	},
	loadingCard: {
		alignItems: "center",
		backgroundColor: appTheme.colors.card,
		borderRadius: 22,
		paddingVertical: 18,
	},
	incomeUsageCard: {
		borderRadius: 22,
		paddingHorizontal: 14,
		paddingVertical: 14,
	},
	incomeUsageCardNormal: {
		backgroundColor: appTheme.colors.card,
		borderColor: "rgba(77, 151, 131, 0.22)",
		borderWidth: 2,
	},
	incomeUsageCardDanger: {
		backgroundColor: "#F5DFDF",
		borderColor: "rgba(195, 92, 92, 0.28)",
		borderWidth: 2,
	},
	incomeUsageTitle: {
		color: appTheme.colors.text,
		fontSize: 17,
		fontWeight: "800",
		marginBottom: 10,
	},
	incomeUsageStats: {
		gap: 8,
	},
	incomeUsageRow: {
		alignItems: "center",
		flexDirection: "row",
		justifyContent: "space-between",
	},
	incomeUsageLabel: {
		color: appTheme.colors.text,
		fontSize: 13,
		fontWeight: "700",
	},
	incomeUsageValue: {
		color: appTheme.colors.text,
		fontSize: 13,
		fontWeight: "800",
		marginLeft: 16,
	},
	incomeUsageHint: {
		color: appTheme.colors.text,
		fontSize: 13,
		fontWeight: "700",
		lineHeight: 18,
	},
	sectionCard: {
		backgroundColor: appTheme.colors.cardMedium,
		borderRadius: 22,
		overflow: "hidden",
	},
	sectionTitle: {
		backgroundColor: appTheme.colors.primary,
		color: appTheme.colors.text,
		fontSize: 17,
		fontWeight: "800",
		paddingHorizontal: 14,
		paddingVertical: 10,
	},
	progressList: {
		gap: 8,
		padding: 10,
	},
	progressRow: {
		borderRadius: 18,
		paddingHorizontal: 12,
		paddingVertical: 12,
	},
	progressRowLight: {
		backgroundColor: appTheme.colors.cardSoft,
	},
	progressRowMedium: {
		backgroundColor: appTheme.colors.card,
	},
	progressHeader: {
		alignItems: "center",
		flexDirection: "row",
		justifyContent: "space-between",
		marginBottom: 6,
	},
	progressName: {
		color: appTheme.colors.text,
		flex: 1,
		fontSize: 15,
		fontWeight: "800",
		marginRight: 8,
	},
	progressLine: {
		color: appTheme.colors.text,
		fontSize: 13,
		fontWeight: "600",
		lineHeight: 18,
	},
	goalActions: {
		flexDirection: "row",
		gap: 8,
		marginTop: 10,
	},
	goalActionButton: {
		alignItems: "center",
		borderRadius: 14,
		flex: 1,
		paddingHorizontal: 10,
		paddingVertical: 9,
	},
	goalActionButtonEdit: {
		backgroundColor: "rgba(77, 151, 131, 0.18)",
	},
	goalActionButtonDelete: {
		backgroundColor: "rgba(195, 92, 92, 0.18)",
	},
	goalActionButtonPressed: {
		opacity: 0.82,
	},
	goalActionText: {
		color: appTheme.colors.text,
		fontSize: 12,
		fontWeight: "800",
	},
	statusBadge: {
		borderRadius: 999,
		paddingHorizontal: 10,
		paddingVertical: 5,
	},
	statusBadgeNormal: {
		backgroundColor: "rgba(77, 151, 131, 0.18)",
	},
	statusBadgeDanger: {
		backgroundColor: "rgba(195, 92, 92, 0.18)",
	},
	statusBadgeText: {
		color: appTheme.colors.text,
		fontSize: 11,
		fontWeight: "800",
	},
	emptyCard: {
		paddingHorizontal: 14,
		paddingVertical: 14,
	},
	emptyText: {
		color: appTheme.colors.text,
		fontSize: 13,
		fontWeight: "600",
		lineHeight: 18,
	},
});

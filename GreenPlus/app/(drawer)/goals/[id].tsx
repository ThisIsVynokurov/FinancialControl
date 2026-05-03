import AppActionButton from "@/components/ui/AppActionButton";
import AppFormField from "@/components/ui/AppFormField";
import AppRoundButton from "@/components/ui/AppRoundButton";
import { appTheme } from "@/constants/theme";
import { deleteMonthlyGoal, getMonthlyGoalById, saveMonthlyGoal } from "@/db/repository";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
	Alert,
	KeyboardAvoidingView,
	Platform,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const backIcon = require("../../../icons/back.png");

export default function EditMonthlyGoalScreen() {
	const router = useRouter();
	const params = useLocalSearchParams<{ id?: string }>();
	const goalId = useMemo(() => {
		const raw = Array.isArray(params.id) ? params.id[0] : params.id;
		const parsed = Number.parseInt(raw ?? "", 10);
		return Number.isInteger(parsed) ? parsed : null;
	}, [params.id]);
	const [title, setTitle] = useState("");
	const [category, setCategory] = useState("");
	const [limitAmount, setLimitAmount] = useState("");
	const [month, setMonth] = useState("");
	const [isLoading, setIsLoading] = useState(true);
	const [isSaving, setIsSaving] = useState(false);
	const [isDeleting, setIsDeleting] = useState(false);

	useEffect(() => {
		let cancelled = false;

		const loadGoal = async () => {
			if (!goalId) {
				setIsLoading(false);
				return;
			}

			try {
				const goal = await getMonthlyGoalById(goalId);
				if (!goal || cancelled) {
					return;
				}

				setTitle(goal.title);
				setCategory(goal.category);
				setLimitAmount(`${goal.targetAmount}`);
				setMonth(goal.month);
			} catch (error) {
				console.log("[goals/edit] failed to load goal", error);
			} finally {
				if (!cancelled) {
					setIsLoading(false);
				}
			}
		};

		void loadGoal();

		return () => {
			cancelled = true;
		};
	}, [goalId]);

	const onSave = async () => {
		const parsedLimit = Number.parseFloat(limitAmount.replace(",", "."));

		if (!goalId) {
			Alert.alert("Error", "Goal not found");
			return;
		}

		if (!title.trim()) {
			Alert.alert("Error", "Please enter a goal title");
			return;
		}

		if (!category.trim()) {
			Alert.alert("Error", "Please enter a category");
			return;
		}

		if (!Number.isFinite(parsedLimit) || parsedLimit <= 0) {
			Alert.alert("Error", "Please enter a valid limit amount");
			return;
		}

		setIsSaving(true);
		try {
			await saveMonthlyGoal({
				id: goalId,
				title,
				type: "category_limit",
				category,
				targetAmount: parsedLimit,
				month,
				isActive: true,
			});
			router.replace("/goals");
		} catch (error) {
			console.log("[goals/edit] failed to save goal", error);
			Alert.alert("Error", "Could not save the goal");
		} finally {
			setIsSaving(false);
		}
	};

	const onDelete = async () => {
		if (!goalId) {
			Alert.alert("Error", "Goal not found");
			return;
		}

		setIsDeleting(true);
		try {
			const deleted = await deleteMonthlyGoal(goalId);
			if (!deleted) {
				Alert.alert("Error", "Goal not found");
				return;
			}

			router.replace("/goals");
		} catch (error) {
			console.log("[goals/edit] failed to delete goal", error);
			Alert.alert("Error", "Could not delete the goal");
		} finally {
			setIsDeleting(false);
		}
	};

	return (
		<SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}>
			<KeyboardAvoidingView
				behavior={Platform.OS === "ios" ? "padding" : undefined}
				style={styles.flex}
			>
				<ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
					<View style={styles.topHeader}>
						<AppRoundButton
							accessibilityLabel="Back to Goals"
							imageSource={backIcon}
							onPress={() => router.replace("/goals")}
						/>
						<View style={styles.headerTextBlock}>
							<Text style={styles.title}>Редагувати ціль</Text>
							<Text style={styles.subtitle}>Оновіть або видаліть існуючий ліміт витрат.</Text>
						</View>
					</View>

					<View style={styles.formCard}>
						<AppFormField
							label="Назва цілі"
							onChangeText={setTitle}
							placeholder="Grocery limit"
							required
							value={title}
						/>
						<AppFormField
							label="Категорія"
							onChangeText={setCategory}
							placeholder="Grocery"
							required
							value={category}
						/>
						<AppFormField
							keyboardType="decimal-pad"
							label="Ліміт"
							onChangeText={setLimitAmount}
							placeholder="800"
							required
							value={limitAmount}
						/>
						<View style={styles.monthCard}>
							<Text style={styles.monthLabel}>Місяць</Text>
							<Text style={styles.monthValue}>{month || "..."}</Text>
						</View>
					</View>

					<AppActionButton
						disabled={isSaving || isLoading}
						onPress={() => void onSave()}
						title={isSaving ? "Збереження..." : "Зберегти зміни"}
					/>
					<AppActionButton
						disabled={isDeleting || isLoading}
						onPress={() => void onDelete()}
						title={isDeleting ? "Видалення..." : "Видалити ціль"}
						tone="danger"
					/>
				</ScrollView>
			</KeyboardAvoidingView>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	safeArea: {
		backgroundColor: appTheme.colors.screen,
		flex: 1,
	},
	flex: {
		flex: 1,
	},
	content: {
		gap: 16,
		padding: 16,
		paddingBottom: 40,
	},
	topHeader: {
		alignItems: "flex-start",
		flexDirection: "row",
		gap: 12,
	},
	headerTextBlock: {
		flex: 1,
		paddingTop: 2,
	},
	title: {
		color: appTheme.colors.text,
		fontSize: 28,
		fontWeight: "800",
	},
	subtitle: {
		color: appTheme.colors.subtext,
		fontSize: 14,
		lineHeight: 20,
		marginTop: 4,
	},
	formCard: {
		backgroundColor: appTheme.colors.card,
		borderRadius: appTheme.radius.card,
		gap: 12,
		padding: 16,
	},
	monthCard: {
		backgroundColor: appTheme.colors.cardSoft,
		borderColor: appTheme.colors.border,
		borderRadius: 16,
		borderWidth: 2,
		padding: 12,
	},
	monthLabel: {
		color: appTheme.colors.subtext,
		fontSize: 12,
		fontWeight: "700",
	},
	monthValue: {
		color: appTheme.colors.text,
		fontSize: 16,
		fontWeight: "800",
		marginTop: 4,
	},
});

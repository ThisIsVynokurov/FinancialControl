import AppActionButton from "@/components/ui/AppActionButton";
import AppFormField from "@/components/ui/AppFormField";
import AppRoundButton from "@/components/ui/AppRoundButton";
import { appTheme } from "@/constants/theme";
import { saveMonthlyGoal } from "@/db/repository";
import { getCurrentMonthKey } from "@/services/goalAnalysis";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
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

export default function AddMonthlyGoalScreen() {
	const router = useRouter();
	const currentMonthKey = useMemo(() => getCurrentMonthKey(), []);
	const [title, setTitle] = useState("Grocery limit");
	const [category, setCategory] = useState("Grocery");
	const [limitAmount, setLimitAmount] = useState("");
	const [isSaving, setIsSaving] = useState(false);

	const onSave = async () => {
		const parsedLimit = Number.parseFloat(limitAmount.replace(",", "."));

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
				title,
				type: "category_limit",
				category,
				targetAmount: parsedLimit,
				month: currentMonthKey,
				isActive: true,
			});
			router.replace("/goals");
		} catch (error) {
			console.log("[goals/add] failed to save goal", error);
			Alert.alert("Error", "Could not save the goal");
		} finally {
			setIsSaving(false);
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
							<Text style={styles.title}>Додати ціль</Text>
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
							<Text style={styles.monthValue}>{currentMonthKey}</Text>
						</View>
					</View>

					<AppActionButton
						disabled={isSaving}
						onPress={() => void onSave()}
						title={isSaving ? "Збереження..." : "Зберегти ціль"}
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

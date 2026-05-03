import { createTransaction, toSqlDateTime } from "@/db/repository";
import AppActionButton from "@/components/ui/AppActionButton";
import AppFormField from "@/components/ui/AppFormField";
import AppRoundButton from "@/components/ui/AppRoundButton";
import { appTheme } from "@/constants/theme";
import { useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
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

export default function AddTransactionScreen() {
	const router = useRouter();
	const [datetime, setDatetime] = useState(toSqlDateTime(new Date()));
	const [amount, setAmount] = useState("");
	const [category, setCategory] = useState("");
	const [storeName, setStoreName] = useState("");
	const [description, setDescription] = useState("");
	const [isSaving, setIsSaving] = useState(false);

	const resetForm = useCallback(() => {
		setDatetime(toSqlDateTime(new Date()));
		setAmount("");
		setCategory("");
		setStoreName("");
		setDescription("");
	}, []);

	useFocusEffect(
		useCallback(() => {
			resetForm();
		}, [resetForm]),
	);

	const goBack = () => {
		router.replace("/");
	};

	const onSave = async () => {
		const parsedAmount = Number.parseFloat(amount.replace(",", "."));

		if (!Number.isFinite(parsedAmount)) {
			Alert.alert("Error", "Please enter a valid transaction amount");
			return;
		}

		if (!category.trim()) {
			Alert.alert("Error", "Please enter a transaction category");
			return;
		}

		setIsSaving(true);
		try {
			const created = await createTransaction({
				datetime,
				amount: parsedAmount,
				category,
				storeName,
				description,
			});

			resetForm();
			router.replace({
				pathname: "/transaction/[id]",
				params: { id: String(created.id) },
			});
		} catch (error) {
			console.log("[add] failed to save transaction", error);
			Alert.alert("Error", "Could not save transaction");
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
							accessibilityLabel="Back to Home"
							imageSource={backIcon}
							onPress={goBack}
						/>
						<View style={styles.headerTextBlock}>
							<Text style={styles.title}>Add Transaction</Text>
							<Text style={styles.subtitle}>
								Fill all fields and save the transaction to local storage.
							</Text>
						</View>
					</View>

					<View style={styles.formCard}>
						<AppFormField
							label="Date and time"
							onChangeText={setDatetime}
							placeholder="YYYY-MM-DD HH:mm:ss"
							value={datetime}
						/>

						<AppFormField
							keyboardType="decimal-pad"
							label="Amount"
							onChangeText={setAmount}
							placeholder="Example: 3198.94"
							required
							value={amount}
						/>
						<AppFormField
							label="Category"
							onChangeText={setCategory}
							placeholder="Salary, Bonus, Freelance..."
							required
							value={category}
						/>
						<AppFormField
							label="Store name"
							onChangeText={setStoreName}
							placeholder="Income source or store"
							value={storeName}
						/>
						<AppFormField
							label="Description / comment"
							multiline
							numberOfLines={4}
							onChangeText={setDescription}
							placeholder="Short comment"
							value={description}
						/>
					</View>

					<AppActionButton
						disabled={isSaving}
						onPress={() => void onSave()}
						title={isSaving ? "Saving..." : "Save Transaction"}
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
});

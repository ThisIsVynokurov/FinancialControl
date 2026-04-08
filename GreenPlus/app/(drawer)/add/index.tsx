import { createTransaction, toSqlDateTime } from "@/db/repository";
import { DrawerActions, useNavigation } from "@react-navigation/native";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
	Alert,
	Image,
	KeyboardAvoidingView,
	Platform,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	TextInput,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const menuIcon = require("../../../icons/menu.png");

export default function AddTransactionScreen() {
	const router = useRouter();
	const navigation = useNavigation();
	const [datetime, setDatetime] = useState(toSqlDateTime(new Date()));
	const [amount, setAmount] = useState("");
	const [category, setCategory] = useState("");
	const [storeName, setStoreName] = useState("");
	const [description, setDescription] = useState("");
	const [isSaving, setIsSaving] = useState(false);

	const openDrawer = () => {
		navigation.dispatch(DrawerActions.openDrawer());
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
						<Text style={styles.title}>Add Transaction</Text>
						<Pressable
							onPress={openDrawer}
							style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
						>
							<Image source={menuIcon} style={styles.actionIcon} />
						</Pressable>
					</View>
					<Text style={styles.subtitle}>Fill all fields and save the transaction to local storage.</Text>

					<View style={styles.fieldContainer}>
						<Text style={styles.fieldLabel}>Date and time</Text>
						<TextInput
							autoCapitalize="none"
							autoCorrect={false}
							onChangeText={setDatetime}
							placeholder="YYYY-MM-DD HH:mm:ss"
							placeholderTextColor="#6E6D72"
							style={styles.input}
							value={datetime}
						/>
					</View>

					<View style={styles.fieldContainer}>
						<Text style={styles.fieldLabel}>Amount</Text>
						<TextInput
							keyboardType="decimal-pad"
							onChangeText={setAmount}
							placeholder="Example: -3198.94"
							placeholderTextColor="#6E6D72"
							style={styles.input}
							value={amount}
						/>
					</View>

					<View style={styles.fieldContainer}>
						<Text style={styles.fieldLabel}>Category</Text>
						<TextInput
							onChangeText={setCategory}
							placeholder="Transport, Grocery, ..."
							placeholderTextColor="#6E6D72"
							style={styles.input}
							value={category}
						/>
					</View>

					<View style={styles.fieldContainer}>
						<Text style={styles.fieldLabel}>Store name</Text>
						<TextInput
							onChangeText={setStoreName}
							placeholder="Houston Group"
							placeholderTextColor="#6E6D72"
							style={styles.input}
							value={storeName}
						/>
					</View>

					<View style={styles.fieldContainer}>
						<Text style={styles.fieldLabel}>Description / comment</Text>
						<TextInput
							multiline
							numberOfLines={4}
							onChangeText={setDescription}
							placeholder="Short comment"
							placeholderTextColor="#6E6D72"
							style={[styles.input, styles.multilineInput]}
							textAlignVertical="top"
							value={description}
						/>
					</View>

					<Pressable
						disabled={isSaving}
						onPress={onSave}
						style={({ pressed }) => [
							styles.saveButton,
							(pressed || isSaving) && styles.saveButtonPressed,
						]}
					>
						<Text style={styles.saveButtonText}>{isSaving ? "Saving..." : "Save"}</Text>
					</Pressable>
				</ScrollView>
			</KeyboardAvoidingView>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	safeArea: {
		backgroundColor: "#E8E9D4",
		flex: 1,
	},
	flex: {
		flex: 1,
	},
	content: {
		gap: 12,
		padding: 16,
		paddingBottom: 36,
	},
	topHeader: {
		alignItems: "center",
		flexDirection: "row",
		justifyContent: "space-between",
	},
	title: {
		color: "#1D1B20",
		fontSize: 24,
		fontWeight: "800",
	},
	subtitle: {
		color: "#4D4D52",
		fontSize: 14,
		lineHeight: 20,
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
	fieldContainer: {
		gap: 6,
	},
	fieldLabel: {
		color: "#1D1B20",
		fontSize: 14,
		fontWeight: "700",
	},
	input: {
		backgroundColor: "#CDE1DC",
		borderColor: "#99C3B8",
		borderRadius: 14,
		borderWidth: 2,
		color: "#1D1B20",
		fontSize: 15,
		paddingHorizontal: 12,
		paddingVertical: 11,
	},
	multilineInput: {
		minHeight: 104,
	},
	saveButton: {
		alignItems: "center",
		backgroundColor: "#4D9783",
		borderRadius: 14,
		marginTop: 8,
		paddingVertical: 14,
	},
	saveButtonPressed: {
		opacity: 0.85,
	},
	saveButtonText: {
		color: "#FFFFFF",
		fontSize: 16,
		fontWeight: "700",
	},
});
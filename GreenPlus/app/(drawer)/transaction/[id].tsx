import { deleteTransaction, getTransactionById, updateTransaction } from "@/db/repository";
import {
	syncLocalSnapshotToServer,
	syncOnTransactionOpen,
} from "@/services/syncService";
import type { TransactionRecord } from "@/types/models";
import { DrawerActions, useFocusEffect, useNavigation } from "@react-navigation/native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
	ActivityIndicator,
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

type DataSource = "server" | "local" | "unknown";

export default function TransactionDetailScreen() {
	const router = useRouter();
	const navigation = useNavigation();
	const params = useLocalSearchParams<{ id?: string | string[] }>();
	const idParam = Array.isArray(params.id) ? params.id[0] : params.id;
	const transactionId = useMemo(() => Number(idParam), [idParam]);

	const [transaction, setTransaction] = useState<TransactionRecord | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [source, setSource] = useState<DataSource>("unknown");
	const [datetime, setDatetime] = useState("");
	const [amount, setAmount] = useState("");
	const [category, setCategory] = useState("");
	const [storeName, setStoreName] = useState("");
	const [description, setDescription] = useState("");
	const [isSaving, setIsSaving] = useState(false);
	const [isDeleting, setIsDeleting] = useState(false);

	const openDrawer = () => {
		navigation.dispatch(DrawerActions.openDrawer());
	};

	const applyTransaction = useCallback((nextTransaction: TransactionRecord) => {
		setTransaction(nextTransaction);
		setDatetime(nextTransaction.datetime);
		setAmount(nextTransaction.amount.toString());
		setCategory(nextTransaction.category);
		setStoreName(nextTransaction.storeName);
		setDescription(nextTransaction.description);
	}, []);

	const load = useCallback(async () => {
		if (!Number.isFinite(transactionId) || transactionId <= 0) {
			setTransaction(null);
			setIsLoading(false);
			return;
		}

		setIsLoading(true);

		try {
			const localTransaction = await getTransactionById(transactionId);
			if (localTransaction) {
				applyTransaction(localTransaction);
				setSource("local");
			}

			const syncResult = await syncOnTransactionOpen(transactionId);
			if (syncResult.transaction) {
				applyTransaction(syncResult.transaction);
				setSource(syncResult.source);
			}
		} catch (error) {
			console.log("[detail] failed to load transaction", error);
		} finally {
			setIsLoading(false);
		}
	}, [applyTransaction, transactionId]);

	useFocusEffect(
		useCallback(() => {
			void load();
		}, [load]),
	);

	const onSave = async () => {
		if (!transaction) {
			return;
		}

		const parsedAmount = Number.parseFloat(amount.replace(",", "."));
		if (!Number.isFinite(parsedAmount)) {
			Alert.alert("Error", "Please enter a valid amount");
			return;
		}

		if (!category.trim()) {
			Alert.alert("Error", "Category is required");
			return;
		}

		setIsSaving(true);
		try {
			const updated = await updateTransaction(transaction.id, {
				datetime,
				amount: parsedAmount,
				category,
				storeName,
				description,
			});

			if (!updated) {
				Alert.alert("Error", "Transaction not found");
				return;
			}

			applyTransaction(updated);
			setSource("local");

			const synced = await syncLocalSnapshotToServer();
			Alert.alert(
				"Saved",
				synced
					? "Transaction updated and synced"
					: "Transaction updated locally, server sync failed",
			);
		} catch (error) {
			console.log("[detail] failed to update transaction", error);
			Alert.alert("Error", "Could not update transaction");
		} finally {
			setIsSaving(false);
		}
	};

	const deleteCurrentTransaction = async () => {
		if (!transaction) {
			return;
		}

		setIsDeleting(true);
		try {
			const deleted = await deleteTransaction(transaction.id);
			if (!deleted) {
				Alert.alert("Error", "Transaction not found");
				return;
			}

			const synced = await syncLocalSnapshotToServer();
			Alert.alert(
				"Deleted",
				synced
					? "Transaction deleted and synced"
					: "Transaction deleted locally, server sync failed",
			);
			router.replace("/");
		} catch (error) {
			console.log("[detail] failed to delete transaction", error);
			Alert.alert("Error", "Could not delete transaction");
		} finally {
			setIsDeleting(false);
		}
	};

	const onDeletePress = () => {
		Alert.alert(
			"Delete transaction",
			"Are you sure you want to delete this transaction?",
			[
				{ text: "Cancel", style: "cancel" },
				{ text: "Delete", style: "destructive", onPress: () => void deleteCurrentTransaction() },
			],
		);
	};

	if (isLoading) {
		return (
			<SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}>
				<View style={styles.centered}>
					<ActivityIndicator color="#4D9783" size="large" />
				</View>
			</SafeAreaView>
		);
	}

	if (!transaction) {
		return (
			<SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}>
				<View style={styles.centered}>
					<Text style={styles.emptyTitle}>Transaction not found</Text>
					<Text style={styles.emptySubtitle}>Please check the transaction id and try again.</Text>
				</View>
			</SafeAreaView>
		);
	}

	return (
		<SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}>
			<KeyboardAvoidingView
				behavior={Platform.OS === "ios" ? "padding" : undefined}
				style={styles.flex}
			>
				<ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
					<View style={styles.topHeader}>
						<Text style={styles.title}>Transaction #{transaction.id}</Text>
						<Pressable
							onPress={openDrawer}
							style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
						>
							<Image source={menuIcon} style={styles.actionIcon} />
						</Pressable>
					</View>
					<Text style={styles.sourceText}>
						Data source: {source === "server" ? "server" : "local database"}
					</Text>

					<View style={styles.detailCard}>
						<EditableField
							label="Date and time"
							onChangeText={setDatetime}
							placeholder="YYYY-MM-DD HH:mm:ss"
							value={datetime}
						/>
						<EditableField
							keyboardType="decimal-pad"
							label="Amount"
							onChangeText={setAmount}
							placeholder="-3198.94"
							value={amount}
						/>
						<EditableField
							label="Category"
							onChangeText={setCategory}
							placeholder="Transport"
							value={category}
						/>
						<EditableField
							label="Store name"
							onChangeText={setStoreName}
							placeholder="Houston Group"
							value={storeName}
						/>
						<EditableField
							label="Description"
							multiline
							numberOfLines={4}
							onChangeText={setDescription}
							placeholder="Short comment"
							value={description}
						/>
					</View>

					<Pressable
						disabled={isSaving || isDeleting}
						onPress={onSave}
						style={({ pressed }) => [
							styles.saveButton,
							(pressed || isSaving) && styles.buttonPressed,
						]}
					>
						<Text style={styles.saveButtonText}>{isSaving ? "Saving..." : "Save Changes"}</Text>
					</Pressable>

					<Pressable
						disabled={isSaving || isDeleting}
						onPress={onDeletePress}
						style={({ pressed }) => [
							styles.deleteButton,
							(pressed || isDeleting) && styles.buttonPressed,
						]}
					>
						<Text style={styles.deleteButtonText}>{isDeleting ? "Deleting..." : "Delete Transaction"}</Text>
					</Pressable>

					<Pressable
						onPress={load}
						style={({ pressed }) => [styles.refreshButton, pressed && styles.buttonPressed]}
					>
						<Text style={styles.refreshButtonText}>Refresh From Server</Text>
					</Pressable>
				</ScrollView>
			</KeyboardAvoidingView>
		</SafeAreaView>
	);
}

interface EditableFieldProps {
	label: string;
	value: string;
	onChangeText: (value: string) => void;
	placeholder?: string;
	keyboardType?: "default" | "number-pad" | "decimal-pad";
	multiline?: boolean;
	numberOfLines?: number;
}

function EditableField({
	label,
	value,
	onChangeText,
	placeholder,
	keyboardType = "default",
	multiline = false,
	numberOfLines,
}: EditableFieldProps) {
	return (
		<View style={styles.fieldContainer}>
			<Text style={styles.fieldLabel}>{label}</Text>
			<TextInput
				keyboardType={keyboardType}
				multiline={multiline}
				numberOfLines={numberOfLines}
				onChangeText={onChangeText}
				placeholder={placeholder}
				placeholderTextColor="#6E6D72"
				style={[styles.input, multiline && styles.multilineInput]}
				textAlignVertical={multiline ? "top" : "center"}
				value={value}
			/>
		</View>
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
	container: {
		gap: 12,
		padding: 16,
		paddingBottom: 28,
	},
	centered: {
		alignItems: "center",
		flex: 1,
		justifyContent: "center",
		paddingHorizontal: 20,
	},
	emptyTitle: {
		color: "#1D1B20",
		fontSize: 20,
		fontWeight: "700",
		marginBottom: 8,
	},
	emptySubtitle: {
		color: "#4D4D52",
		fontSize: 14,
		textAlign: "center",
	},
	topHeader: {
		alignItems: "center",
		flexDirection: "row",
		justifyContent: "space-between",
	},
	title: {
		color: "#1D1B20",
		fontSize: 22,
		fontWeight: "800",
	},
	sourceText: {
		color: "#4D4D52",
		fontSize: 13,
		marginTop: 2,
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
	detailCard: {
		backgroundColor: "#B3D2CA",
		borderRadius: 18,
		gap: 10,
		padding: 14,
	},
	fieldContainer: {
		gap: 6,
	},
	fieldLabel: {
		color: "#1D1B20",
		fontSize: 12,
		fontWeight: "700",
		textTransform: "uppercase",
	},
	input: {
		backgroundColor: "#CDE1DC",
		borderColor: "#99C3B8",
		borderRadius: 12,
		borderWidth: 2,
		color: "#1D1B20",
		fontSize: 15,
		paddingHorizontal: 12,
		paddingVertical: 10,
	},
	multilineInput: {
		minHeight: 96,
	},
	saveButton: {
		alignItems: "center",
		backgroundColor: "#4D9783",
		borderRadius: 14,
		paddingVertical: 14,
	},
	saveButtonText: {
		color: "#FFFFFF",
		fontSize: 15,
		fontWeight: "700",
	},
	deleteButton: {
		alignItems: "center",
		backgroundColor: "#C35C5C",
		borderRadius: 14,
		paddingVertical: 14,
	},
	deleteButtonText: {
		color: "#FFFFFF",
		fontSize: 15,
		fontWeight: "700",
	},
	refreshButton: {
		alignItems: "center",
		backgroundColor: "#7AAFA3",
		borderRadius: 14,
		paddingVertical: 14,
	},
	refreshButtonText: {
		color: "#1D1B20",
		fontSize: 15,
		fontWeight: "700",
	},
	buttonPressed: {
		opacity: 0.82,
	},
});
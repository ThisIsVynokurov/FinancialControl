import { deleteTransaction, getTransactionById, updateTransaction } from "@/db/repository";
import AppActionButton from "@/components/ui/AppActionButton";
import AppFormField from "@/components/ui/AppFormField";
import AppRoundButton from "@/components/ui/AppRoundButton";
import BiometricConfirmModal from "@/components/BiometricConfirmModal";
import { appTheme } from "@/constants/theme";
import {
	syncLocalSnapshotToServer,
	syncOnTransactionOpen,
} from "@/services/syncService";
import type { TransactionRecord } from "@/types/models";
import { useFocusEffect } from "@react-navigation/native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
	ActivityIndicator,
	Alert,
	KeyboardAvoidingView,
	Platform,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type DataSource = "server" | "local" | "unknown";
const backIcon = require("../../../icons/back.png");

export default function TransactionDetailScreen() {
	const router = useRouter();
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
	const [showBiometricConfirm, setShowBiometricConfirm] = useState(false);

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
		setShowBiometricConfirm(true);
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

	const detailsTitle = transaction.amount < 0
		? `Expense #${transaction.id}`
		: `Transaction #${transaction.id}`;

	return (
		<SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}>
			<KeyboardAvoidingView
				behavior={Platform.OS === "ios" ? "padding" : undefined}
				style={styles.flex}
			>
				<ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
					<View style={styles.topHeader}>
						<AppRoundButton
							accessibilityLabel="Back to previous screen"
							imageSource={backIcon}
							onPress={() => router.back()}
						/>
						<View style={styles.headerTextBlock}>
							<Text style={styles.title}>{detailsTitle}</Text>
							<Text style={styles.sourceText}>
								Data source: {source === "server" ? "server" : "local database"}
							</Text>
						</View>
					</View>

					<View style={styles.detailCard}>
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
							placeholder="-3198.94"
							required
							value={amount}
						/>
						<AppFormField
							label="Category"
							onChangeText={setCategory}
							placeholder="Transport"
							required
							value={category}
						/>
						<AppFormField
							label="Store name"
							onChangeText={setStoreName}
							placeholder="Houston Group"
							value={storeName}
						/>
						<AppFormField
							label="Description"
							multiline
							numberOfLines={4}
							onChangeText={setDescription}
							placeholder="Short comment"
							value={description}
						/>
					</View>

					<AppActionButton
						disabled={isSaving || isDeleting}
						onPress={() => void onSave()}
						title={isSaving ? "Saving..." : "Save Changes"}
					/>

					<AppActionButton
						disabled={isSaving || isDeleting}
						onPress={onDeletePress}
						title={isDeleting ? "Deleting..." : "Delete Transaction"}
						tone="danger"
					/>

					<AppActionButton onPress={() => void load()} title="Refresh From Server" tone="secondary" />
				</ScrollView>
			</KeyboardAvoidingView>

			<BiometricConfirmModal
				actionLabel="Delete Transaction"
				onCancel={() => setShowBiometricConfirm(false)}
				onConfirmed={() => {
					setShowBiometricConfirm(false);
					void deleteCurrentTransaction();
				}}
				reason="Confirm deletion of this transaction"
				visible={showBiometricConfirm}
			/>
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
		color: appTheme.colors.text,
		fontSize: 20,
		fontWeight: "700",
		marginBottom: 8,
	},
	emptySubtitle: {
		color: appTheme.colors.subtext,
		fontSize: 14,
		textAlign: "center",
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
	sourceText: {
		color: appTheme.colors.subtext,
		fontSize: 13,
	},
	detailCard: {
		backgroundColor: appTheme.colors.card,
		borderRadius: appTheme.radius.card,
		gap: 12,
		padding: 16,
	},
});

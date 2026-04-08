import type { TransactionRecord } from "@/types/models";
import { Pressable, StyleSheet, Text, View } from "react-native";

type TransactionItemTone = "light" | "medium";

interface TransactionItemProps {
	transaction: TransactionRecord;
	onPress: () => void;
	tone?: TransactionItemTone;
}

function formatAmount(value: number): string {
	const sign = value > 0 ? "+" : "";
	return `${sign}${value.toFixed(2)} $`;
}

export default function TransactionItem({
	transaction,
	onPress,
	tone = "light",
}: TransactionItemProps) {
	const toneStyle = tone === "medium" ? styles.medium : styles.light;

	return (
		<Pressable onPress={onPress} style={({ pressed }) => [styles.container, toneStyle, pressed && styles.pressed]}>
			<View style={styles.textBlock}>
				<Text style={styles.title}>
					{transaction.category}
					{transaction.storeName ? `, ${transaction.storeName}` : ""}
				</Text>
				{transaction.description ? (
					<Text numberOfLines={1} style={styles.subtitle}>
						{transaction.description}
					</Text>
				) : null}
			</View>

			<Text style={[styles.amount, transaction.amount < 0 ? styles.expense : styles.income]}>
				{formatAmount(transaction.amount)}
			</Text>
		</Pressable>
	);
}

const styles = StyleSheet.create({
	container: {
		alignItems: "center",
		borderRadius: 16,
		flexDirection: "row",
		justifyContent: "space-between",
		paddingHorizontal: 14,
		paddingVertical: 10,
	},
	pressed: {
		opacity: 0.85,
	},
	light: {
		backgroundColor: "#C5E1C8",
	},
	medium: {
		backgroundColor: "#66A695",
	},
	textBlock: {
		flex: 1,
		marginRight: 12,
	},
	title: {
		color: "#1D1B20",
		fontSize: 15,
		fontWeight: "600",
	},
	subtitle: {
		color: "#3A4243",
		fontSize: 12,
		marginTop: 3,
	},
	amount: {
		fontSize: 15,
		fontWeight: "700",
	},
	expense: {
		color: "#8B3131",
	},
	income: {
		color: "#0D6753",
	},
});
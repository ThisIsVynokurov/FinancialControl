import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { fetchTransactionFromServer } from "../services/syncService";

export default function TransactionDetailScreen({ route }) {
	const { id } = route.params;
	const [transaction, setTransaction] = useState(null);

	useEffect(() => {
		async function load() {
			const server = await fetchTransactionFromServer(id);

			if (server) {
				setTransaction(server);
			}
		}

		load();
	}, []);

	if (!transaction) return <Text>Loading</Text>;

	return (
		<View>
			<Text>{transaction.category}</Text>
			<Text>{transaction.amount}</Text>
			<Text>{transaction.store}</Text>
			<Text>{transaction.comment}</Text>
		</View>
	);
}

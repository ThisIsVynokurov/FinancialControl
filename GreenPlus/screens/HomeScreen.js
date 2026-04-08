import { useNavigation } from "@react-navigation/native";
import { Button, FlatList, Text, View } from "react-native";

export default function HomeScreen() {
	const navigation = useNavigation();

	const transactions = [
		{
			id: 1,
			amount: -3198.94,
			category: "Transport",
			store: "Houston Group",
		},
	];

	return (
		<View>
			<FlatList
				data={transactions}
				keyExtractor={(item) => item.id.toString()}
				renderItem={({ item }) => (
					<Text
						onPress={() =>
							navigation.navigate("TransactionDetail", {
								id: item.id,
							})
						}
					>
						{item.category} {item.amount}
					</Text>
				)}
			/>

			<Button
				title="+"
				onPress={() => navigation.navigate("AddTransaction")}
			/>
		</View>
	);
}

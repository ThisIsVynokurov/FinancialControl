import { useState } from "react";
import { Button, TextInput, View } from "react-native";

export default function AddTransactionScreen() {
	const [amount, setAmount] = useState("");
	const [category, setCategory] = useState("");

	return (
		<View>
			<TextInput
				placeholder="Amount"
				value={amount}
				onChangeText={setAmount}
			/>

			<TextInput
				placeholder="Category"
				value={category}
				onChangeText={setCategory}
			/>

			<Button title="Save" onPress={() => console.log("save")} />
		</View>
	);
}

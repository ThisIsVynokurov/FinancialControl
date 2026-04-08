import { createNativeStackNavigator } from "@react-navigation/native-stack";

import AddTransactionScreen from "../screens/AddTransactionScreen";
import HomeScreen from "../screens/HomeScreen";
import TransactionDetailScreen from "../screens/TransactionDetailScreen";

const Stack = createNativeStackNavigator();

export default function StackNavigator() {
	return (
		<Stack.Navigator>
			<Stack.Screen
				name="Home"
				component={HomeScreen}
				options={{ title: "Home" }}
			/>

			<Stack.Screen
				name="TransactionDetail"
				component={TransactionDetailScreen}
				options={{ title: "Transaction Details" }}
			/>

			<Stack.Screen
				name="AddTransaction"
				component={AddTransactionScreen}
				options={{ title: "Add Transaction" }}
			/>
		</Stack.Navigator>
	);
}
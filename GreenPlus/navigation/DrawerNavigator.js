import { createDrawerNavigator } from "@react-navigation/drawer";

import AddTransactionScreen from "../screens/AddTransactionScreen";
import SettingsScreen from "../screens/SettingsScreen";
import StackNavigator from "./StackNavigator";

const Drawer = createDrawerNavigator();

export default function DrawerNavigator() {
	return (
		<Drawer.Navigator>
			<Drawer.Screen
				name="Home"
				component={StackNavigator}
				options={{ title: "Home" }}
			/>

			<Drawer.Screen
				name="AddTransaction"
				component={AddTransactionScreen}
				options={{ title: "Create Transaction" }}
			/>

			<Drawer.Screen
				name="Settings"
				component={SettingsScreen}
				options={{ title: "Settings" }}
			/>
		</Drawer.Navigator>
	);
}
import { Drawer } from "expo-router/drawer";
import { Image, StyleSheet } from "react-native";

const homeActiveIcon = require("../../icons/full_icon.png");
const homeInactiveIcon = require("../../icons/icon.png");
const addIcon = require("../../icons/statistic.png");
const goalsIcon = require("../../icons/statistic.png");
const settingsIcon = require("../../icons/settings.png");

export default function DrawerLayout() {
	return (
		<Drawer
			screenOptions={{
				headerShown: false,
				swipeEnabled: false,
				sceneStyle: { backgroundColor: "#E8E9D4" },
				drawerActiveTintColor: "#1D1B20",
				drawerInactiveTintColor: "#4D5A5B",
				drawerStyle: { backgroundColor: "#E8E9D4" },
				drawerActiveBackgroundColor: "#B3D2CA",
			}}
		>
			<Drawer.Screen
				name="index"
				options={{
					title: "Home",
					drawerLabel: "Home",
					drawerIcon: ({ focused }) => (
						<Image
							source={focused ? homeActiveIcon : homeInactiveIcon}
							style={styles.drawerIcon}
						/>
					),
				}}
			/>
			<Drawer.Screen
				name="add/index"
				options={{
					title: "Add Transaction",
					drawerLabel: "Add",
					drawerIcon: () => (
						<Image source={addIcon} style={styles.drawerIcon} />
					),
				}}
			/>
			<Drawer.Screen
				name="goals/index"
				options={{
					title: "Monthly Goals",
					drawerLabel: "Goals",
					drawerIcon: () => (
						<Image source={goalsIcon} style={styles.drawerIcon} />
					),
				}}
			/>
			<Drawer.Screen
				name="settings/index"
				options={{
					title: "User Settings",
					drawerLabel: "Settings",
					drawerIcon: () => (
						<Image source={settingsIcon} style={styles.drawerIcon} />
					),
				}}
			/>
			<Drawer.Screen
				name="settings/security"
				options={{
					title: "Security",
					drawerItemStyle: { display: "none" },
				}}
			/>
			<Drawer.Screen
				name="transaction/[id]"
				options={{
					title: "Transaction Details",
					drawerItemStyle: { display: "none" },
				}}
			/>
			<Drawer.Screen
				name="expense/index"
				options={{
					title: "Add Expense",
					drawerItemStyle: { display: "none" },
				}}
			/>
			<Drawer.Screen
				name="goals/add"
				options={{
					title: "Add Goal",
					drawerItemStyle: { display: "none" },
				}}
			/>
		<Drawer.Screen
			name="goals/[id]"
			options={{
				title: "Edit Goal",
				drawerItemStyle: { display: "none" },
			}}
		/>
		<Drawer.Screen
			name="notifications/index"
			options={{
				title: "Notifications",
				drawerItemStyle: { display: "none" },
			}}
		/>
	</Drawer>
);
}

const styles = StyleSheet.create({
	drawerIcon: {
		height: 22,
		resizeMode: "contain",
		width: 22,
	},
});

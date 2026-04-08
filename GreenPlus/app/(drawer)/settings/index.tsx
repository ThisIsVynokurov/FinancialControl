import { getUserSettings, updateUserSettings } from "@/db/repository";
import { syncLocalSnapshotToServer } from "@/services/syncService";
import { DrawerActions, useFocusEffect, useNavigation } from "@react-navigation/native";
import { useCallback, useState } from "react";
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

export default function SettingsScreen() {
	const navigation = useNavigation();
	const [nickname, setNickname] = useState("");
	const [averageIncome, setAverageIncome] = useState("");
	const [familyStatus, setFamilyStatus] = useState("");
	const [age, setAge] = useState("");
	const [isSaving, setIsSaving] = useState(false);

	const openDrawer = () => {
		navigation.dispatch(DrawerActions.openDrawer());
	};

	const loadSettings = useCallback(async () => {
		try {
			const settings = await getUserSettings();
			setNickname(settings.nickname);
			setAverageIncome(settings.averageIncome.toString());
			setFamilyStatus(settings.familyStatus);
			setAge(settings.age.toString());
		} catch (error) {
			console.log("[settings] failed to load settings", error);
		}
	}, []);

	useFocusEffect(
		useCallback(() => {
			void loadSettings();
		}, [loadSettings]),
	);

	const onSave = async () => {
		const parsedIncome = Number.parseFloat(averageIncome.replace(",", "."));
		const parsedAge = Number.parseInt(age, 10);

		if (!nickname.trim()) {
			Alert.alert("Error", "Please enter a nickname");
			return;
		}

		if (!Number.isFinite(parsedIncome)) {
			Alert.alert("Error", "Please enter a valid average income");
			return;
		}

		if (!Number.isInteger(parsedAge) || parsedAge <= 0) {
			Alert.alert("Error", "Please enter a valid age");
			return;
		}

		setIsSaving(true);
		try {
			await updateUserSettings({
				nickname,
				averageIncome: parsedIncome,
				familyStatus,
				age: parsedAge,
			});

			const synced = await syncLocalSnapshotToServer();
			Alert.alert(
				"Saved",
				synced
					? "User settings updated and synced"
					: "User settings updated locally, server sync failed",
			);
		} catch (error) {
			console.log("[settings] failed to save settings", error);
			Alert.alert("Error", "Could not save settings");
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
						<Text style={styles.title}>User Settings</Text>
						<Pressable
							onPress={openDrawer}
							style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
						>
							<Image source={menuIcon} style={styles.actionIcon} />
						</Pressable>
					</View>
					<Text style={styles.subtitle}>
						Data is stored in local SQLite and included in server synchronization.
					</Text>

					<View style={styles.fieldContainer}>
						<Text style={styles.fieldLabel}>Nickname</Text>
						<TextInput
							onChangeText={setNickname}
							placeholder="Nickname"
							placeholderTextColor="#6E6D72"
							style={styles.input}
							value={nickname}
						/>
					</View>

					<View style={styles.fieldContainer}>
						<Text style={styles.fieldLabel}>Average income</Text>
						<TextInput
							keyboardType="decimal-pad"
							onChangeText={setAverageIncome}
							placeholder="0"
							placeholderTextColor="#6E6D72"
							style={styles.input}
							value={averageIncome}
						/>
					</View>

					<View style={styles.fieldContainer}>
						<Text style={styles.fieldLabel}>Family status</Text>
						<TextInput
							onChangeText={setFamilyStatus}
							placeholder="Single / Married / ..."
							placeholderTextColor="#6E6D72"
							style={styles.input}
							value={familyStatus}
						/>
					</View>

					<View style={styles.fieldContainer}>
						<Text style={styles.fieldLabel}>Age</Text>
						<TextInput
							keyboardType="number-pad"
							onChangeText={setAge}
							placeholder="25"
							placeholderTextColor="#6E6D72"
							style={styles.input}
							value={age}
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
						<Text style={styles.saveButtonText}>{isSaving ? "Saving..." : "Save Settings"}</Text>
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
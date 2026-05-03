import { getUserSettings, updateUserSettings } from "@/db/repository";
import AppActionButton from "@/components/ui/AppActionButton";
import AppFormField from "@/components/ui/AppFormField";
import AppRoundButton from "@/components/ui/AppRoundButton";
import { appTheme } from "@/constants/theme";
import { syncLocalSnapshotToServer } from "@/services/syncService";
import { useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
	Alert,
	KeyboardAvoidingView,
	Platform,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const backIcon = require("../../../icons/back.png");

export default function SettingsScreen() {
	const router = useRouter();
	const [nickname, setNickname] = useState("");
	const [averageIncome, setAverageIncome] = useState("");
	const [familyStatus, setFamilyStatus] = useState("");
	const [age, setAge] = useState("");
	const [isSaving, setIsSaving] = useState(false);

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
						<AppRoundButton
							accessibilityLabel="Back to Home"
							imageSource={backIcon}
							onPress={() => router.replace("/")}
						/>
						<View style={styles.headerTextBlock}>
							<Text style={styles.title}>User Settings</Text>
							<Text style={styles.subtitle}>
								Data is stored in local SQLite and included in server synchronization.
							</Text>
						</View>
					</View>

					<View style={styles.formCard}>
						<AppFormField
							label="Nickname"
							onChangeText={setNickname}
							placeholder="Nickname"
							required
							value={nickname}
						/>
						<AppFormField
							keyboardType="decimal-pad"
							label="Average income"
							onChangeText={setAverageIncome}
							placeholder="0"
							required
							value={averageIncome}
						/>
						<AppFormField
							label="Family status"
							onChangeText={setFamilyStatus}
							placeholder="Single / Married / ..."
							value={familyStatus}
						/>
						<AppFormField
							keyboardType="number-pad"
							label="Age"
							onChangeText={setAge}
							placeholder="25"
							required
							value={age}
						/>
					</View>

					<AppActionButton
						disabled={isSaving}
						onPress={() => void onSave()}
						title={isSaving ? "Saving..." : "Save Settings"}
					/>

					<AppActionButton
						onPress={() => router.push("/settings/security")}
						title="Security & Biometrics"
					/>
				</ScrollView>
			</KeyboardAvoidingView>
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
	content: {
		gap: 16,
		padding: 16,
		paddingBottom: 40,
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
	subtitle: {
		color: appTheme.colors.subtext,
		fontSize: 14,
		lineHeight: 20,
		marginTop: 4,
	},
	formCard: {
		backgroundColor: appTheme.colors.card,
		borderRadius: appTheme.radius.card,
		gap: 12,
		padding: 16,
	},
});

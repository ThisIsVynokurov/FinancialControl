import AppActionButton from "@/components/ui/AppActionButton";
import AppFormField from "@/components/ui/AppFormField";
import AppRoundButton from "@/components/ui/AppRoundButton";
import { appTheme } from "@/constants/theme";
import { useBiometric } from "@/hooks/useBiometric";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
	Alert,
	KeyboardAvoidingView,
	Platform,
	ScrollView,
	StyleSheet,
	Switch,
	Text,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const backIcon = require("../../../icons/back.png");

export const LOCK_TIMEOUT_KEY = "lock_timeout_seconds";
export const DEFAULT_LOCK_TIMEOUT = 30;

function biometricTypeLabel(type: string | undefined): string {
	switch (type) {
		case "FACE_ID": return "Face ID";
		case "TOUCH_ID": return "Touch ID";
		case "FINGERPRINT": return "Fingerprint";
		default: return "Not available";
	}
}

export default function SecuritySettingsScreen() {
	const router = useRouter();
	const { availability, isEnabledByUser, checkAvailability, setEnabled } = useBiometric();
	const [lockTimeout, setLockTimeout] = useState(String(DEFAULT_LOCK_TIMEOUT));
	const [isSaving, setIsSaving] = useState(false);

	useFocusEffect(
		useCallback(() => {
			void checkAvailability();
			AsyncStorage.getItem(LOCK_TIMEOUT_KEY).then((v) => {
				if (v) setLockTimeout(v);
			});
		}, [checkAvailability])
	);

	const handleToggle = async (value: boolean) => {
		if (value && !availability?.isAvailable) {
			Alert.alert(
				"Biometrics Unavailable",
				availability?.reason ?? "No biometric sensor found or no biometrics enrolled.",
				[{ text: "OK" }]
			);
			return;
		}
		await setEnabled(value);
	};

	const onSave = async () => {
		const parsed = Number.parseInt(lockTimeout, 10);
		if (!Number.isFinite(parsed) || parsed < 5) {
			Alert.alert("Invalid", "Timeout must be at least 5 seconds.");
			return;
		}
		setIsSaving(true);
		await AsyncStorage.setItem(LOCK_TIMEOUT_KEY, String(parsed));
		setIsSaving(false);
		Alert.alert("Saved", `App will lock after ${parsed} seconds in background.`);
	};

	const isAvailable = availability?.isAvailable ?? false;
	const sensorType = availability?.biometricType ?? "NONE";

	return (
		<SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}>
			<KeyboardAvoidingView
				behavior={Platform.OS === "ios" ? "padding" : undefined}
				style={styles.flex}
			>
				<ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
					<View style={styles.topHeader}>
						<AppRoundButton
							accessibilityLabel="Go back"
                            imageSource={backIcon}
							onPress={() => router.back()}
						/>
						<View style={styles.headerTextBlock}>
							<Text style={styles.title}>Security</Text>
							<Text style={styles.subtitle}>Biometric authentication settings</Text>
						</View>
					</View>

					<View style={styles.formCard}>
						<Text style={styles.cardTitle}>Biometric sensor</Text>
						<View style={styles.sensorRow}>
							<Text style={styles.sensorType}>{biometricTypeLabel(sensorType)}</Text>
							<View style={[styles.badge, isAvailable ? styles.badgeOn : styles.badgeOff]}>
								<Text style={styles.badgeText}>{isAvailable ? "Ready" : "N/A"}</Text>
							</View>
						</View>
						{!isAvailable && availability?.reason && (
							<Text style={styles.reasonText}>{availability.reason}</Text>
						)}
					</View>

					<View style={styles.formCard}>
						<View style={styles.toggleRow}>
							<View style={styles.toggleTextBlock}>
								<Text style={styles.cardTitle}>Biometrics</Text>
								<Text style={styles.cardSubtitle}>
									Use biometrics instead of password
								</Text>
							</View>
							<Switch
								disabled={!isAvailable}
								onValueChange={(v) => void handleToggle(v)}
								thumbColor={isEnabledByUser ? appTheme.colors.white : appTheme.colors.screen}
								trackColor={{ false: appTheme.colors.border, true: appTheme.colors.primary }}
								value={isEnabledByUser}
							/>
						</View>
						{!isAvailable && (
							<Text style={styles.reasonText}>
								Enable biometrics in device settings to use this feature.
							</Text>
						)}
					</View>

					<View style={styles.formCard}>
						<Text style={styles.cardTitle}>Auto-lock Timeout</Text>
						<Text style={styles.cardSubtitle}>
							Lock app after this many seconds in background (min. 5)
						</Text>
						<AppFormField
							label="Seconds"
							keyboardType="number-pad"
							onChangeText={setLockTimeout}
							placeholder="30"
							value={lockTimeout}
						/>
						<AppActionButton
							disabled={isSaving}
							onPress={() => void onSave()}
							title={isSaving ? "Saving..." : "Save Timeout"}
						/>
					</View>
				</ScrollView>
			</KeyboardAvoidingView>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	safeArea: { 
        backgroundColor: appTheme.colors.screen, flex: 1 
    },
	flex: { 
        flex: 1 
    },
	content: {
         gap: 16, 
         padding: 16, 
         paddingBottom: 40 
    },
	topHeader: { 
        alignItems: "flex-start", 
        flexDirection: "row", 
        gap: 12 
    },
	backIcon: { 
        height: 18, 
        resizeMode: "contain", 
        width: 18 
    },
	headerTextBlock: { 
        flex: 1, 
        paddingTop: 2 
    },
	title: { 
        color: appTheme.colors.text, 
        fontSize: 28, 
        fontWeight: "800" 
    },
	subtitle: { 
        color: appTheme.colors.subtext, 
        fontSize: 14, 
        lineHeight: 20, 
        marginTop: 4 
    },
	formCard: {
		backgroundColor: appTheme.colors.card,
		borderRadius: appTheme.radius.card,
		gap: 12,
		padding: 16,
	},
	cardTitle: { 
        color: appTheme.colors.text, 
        fontSize: 16, 
        fontWeight: "700" 
    },
	cardSubtitle: { 
        color: appTheme.colors.subtext, 
        fontSize: 13, 
        lineHeight: 18 
    },
	sensorRow: { 
        alignItems: "center", 
        flexDirection: "row", 
        gap: 12 
    },
	sensorType: { 
        color: appTheme.colors.text, 
        flex: 1, fontSize: 18, 
        fontWeight: "700" 
    },
	badge: { 
        borderRadius: 10, 
        paddingHorizontal: 10, 
        paddingVertical: 4
    },
	badgeOn: { 
        backgroundColor: appTheme.colors.primary 
    },
	badgeOff: { 
        backgroundColor: appTheme.colors.subtext 
    },
	badgeText: { 
        color: appTheme.colors.white, 
        fontSize: 12, 
        fontWeight: "700" 
    },
	reasonText: { 
        color: appTheme.colors.danger, 
        fontSize: 12, lineHeight: 17 
    },
	toggleRow: { 
        alignItems: "center", 
        flexDirection: "row", 
        gap: 12 
    },
	toggleTextBlock: { 
        flex: 1, 
        gap: 3 
    },
});

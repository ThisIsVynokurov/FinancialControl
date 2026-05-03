import { useBiometric } from "@/hooks/useBiometric";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
	ActivityIndicator,
	Alert,
	Image,
	Pressable,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const logoIcon = require("../icons/logo.png");
const phoneIcon = require("../icons/lock.png");

export const LOCK_TIMEOUT_KEY = "lock_timeout_seconds";
export const DEFAULT_LOCK_TIMEOUT = 30;

export default function AppLockScreen() {
	const router = useRouter();
	const { authState, availability, checkAvailability, authenticate } =
		useBiometric();

	const [timeoutSeconds, setTimeoutSeconds] = useState(DEFAULT_LOCK_TIMEOUT);

	useEffect(() => {
		void checkAvailability();
		AsyncStorage.getItem(LOCK_TIMEOUT_KEY).then((v) => {
			if (v) setTimeoutSeconds(Number(v));
		});
	}, [checkAvailability]);

	const handleBiometric = async () => {
		const result = await authenticate("Unlock GreenPlus");
		if (result.success) {
			router.replace("/(drawer)");
		} else if (!result.cancelled) {
			Alert.alert(
				"Authentication Failed",
				"Biometric check failed. Please try again.",
				[{ text: "Try Again", onPress: handleBiometric }, { text: "Cancel" }]
			);
		}
	};

	const isAuthenticating = authState === "Authenticating";
	const isAvailable = availability?.isAvailable ?? false;

	const biometricLabel =
		availability?.biometricType === "FACE_ID"
			? "Unlock with Face ID"
			: availability?.biometricType === "TOUCH_ID"
				? "Unlock with Touch ID"
				: "Unlock with Fingerprint";

	return (
		<SafeAreaView edges={["top", "left", "right", "bottom"]} style={styles.safeArea}>
			<View style={styles.content}>
				<Image source={logoIcon} style={styles.logo} />
				<Text style={styles.title}>GreenPlus is locked</Text>
				<Text style={styles.subtitle}>
					The app was locked after {timeoutSeconds} seconds in the background.
				</Text>

				{isAvailable ? (
					<Pressable
						disabled={isAuthenticating}
						onPress={handleBiometric}
						style={({ pressed }) => [
							styles.unlockButton,
							(pressed || isAuthenticating) && styles.unlockButtonPressed,
						]}
					>
						{isAuthenticating ? (
							<ActivityIndicator color="#FFFFFF" size="small" />
						) : (
							<>
								<Image source={phoneIcon} style={styles.biometricIcon} />
								<Text style={styles.unlockButtonText}>
									{isAuthenticating ? "Verifying…" : biometricLabel}
								</Text>
							</>
						)}
					</Pressable>
				) : (
					<View style={styles.unavailableContainer}>
						<Text style={styles.unavailableText}>
							Biometric sensor not available.
						</Text>
						<Pressable
							onPress={() => router.replace("/(drawer)")}
							style={({ pressed }) => [
								styles.unlockButton,
								pressed && styles.unlockButtonPressed,
							]}
						>
							<Text style={styles.unlockButtonText}>Continue without biometrics</Text>
						</Pressable>
					</View>
				)}

				<Text style={styles.stateLabel}>
					{authState !== "Idle" ? `Status: ${authState}` : ""}
				</Text>
			</View>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	safeArea: {
		backgroundColor: "#E8E9D4",
		flex: 1,
	},
	content: {
		alignItems: "center",
		flex: 1,
		gap: 20,
		justifyContent: "center",
		padding: 32,
	},
	logo: {
		height: 80,
		resizeMode: "contain",
		width: 80,
	},
	title: {
		color: "#1D1B20",
		fontSize: 24,
		fontWeight: "800",
		textAlign: "center",
	},
	subtitle: {
		color: "#4D5A5B",
		fontSize: 14,
		lineHeight: 20,
		textAlign: "center",
	},
	unlockButton: {
		alignItems: "center",
		backgroundColor: "#4D9783",
		borderRadius: 16,
		flexDirection: "row",
		gap: 10,
		justifyContent: "center",
		paddingHorizontal: 32,
		paddingVertical: 16,
		width: "100%",
	},
	unlockButtonPressed: {
		opacity: 0.85,
		transform: [{ scale: 0.98 }],
	},
	biometricIcon: {
		height: 24,
		resizeMode: "contain",
		tintColor: "#FFFFFF",
		width: 24,
	},
	unlockButtonText: {
		color: "#FFFFFF",
		fontSize: 16,
		fontWeight: "700",
	},
	unavailableContainer: {
		alignItems: "center",
		gap: 12,
		width: "100%",
	},
	unavailableText: {
		color: "#9A9A9F",
		fontSize: 14,
	},
	stateLabel: {
		color: "#9A9A9F",
		fontSize: 12,
		marginTop: 8,
	},
});

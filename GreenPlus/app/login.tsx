import { useBiometric } from "@/hooks/useBiometric";
import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import {
	ActivityIndicator,
	Alert,
	Image,
	KeyboardAvoidingView,
	Platform,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const logoIcon = require("../icons/logo.png");
const phoneIcon = require("../icons/lock.png");

export default function LoginScreen() {
	const router = useRouter();
	const { authState, availability, isEnabledByUser, checkAvailability, authenticate } =
		useBiometric();
	const hasPrompted = useRef(false);

	useEffect(() => {
		void checkAvailability();
	}, [checkAvailability]);

	useEffect(() => {
		if (isEnabledByUser && availability?.isAvailable && !hasPrompted.current) {
			hasPrompted.current = true;
			void handleBiometricLogin();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [isEnabledByUser, availability]);

	const navigateHome = () => {
		router.replace("/(drawer)");
	};

	const handleBiometricLogin = async () => {
		const result = await authenticate("Log in to GreenPlus");
		if (result.success) {
			navigateHome();
		} else if (!result.cancelled) {
			Alert.alert(
				"Biometric Failed",
				"Could not verify your identity.",
				[{ text: "OK" }]
			);
		}
	};

	const isAuthenticating = authState === "Authenticating";
	const showBiometricButton = availability?.isAvailable;

	const biometricLabel =
		availability?.biometricType === "FACE_ID"
			? "Sign in with Face ID"
			: availability?.biometricType === "TOUCH_ID"
				? "Sign in with Touch ID"
				: "Sign in with Fingerprint";

	return (
		<SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}>
			<KeyboardAvoidingView
				behavior={Platform.OS === "ios" ? "padding" : undefined}
				style={styles.flex}
			>
				<ScrollView
					contentContainerStyle={styles.content}
					keyboardShouldPersistTaps="handled"
				>
					<View style={styles.logoContainer}>
						<Image source={logoIcon} style={styles.logo} />
						<Text style={styles.appName}>GreenPlus</Text>
					</View>

					{showBiometricButton && (
						<View style={styles.biometricSection}>
							<Pressable
								disabled={isAuthenticating}
								onPress={handleBiometricLogin}
								style={({ pressed }) => [
									styles.biometricButton,
									(pressed || isAuthenticating) && styles.biometricButtonPressed,
								]}
							>
								{isAuthenticating ? (
									<ActivityIndicator color="#4D9783" size="small" />
								) : (
									<Image source={phoneIcon} style={styles.biometricIcon} />
								)}
								<Text style={styles.biometricButtonText}>
									{isAuthenticating ? "Verifying…" : biometricLabel}
								</Text>
							</Pressable>
						</View>
					)}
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
	flex: { flex: 1 },
	content: {
		flexGrow: 1,
		gap: 24,
		justifyContent: "center",
		padding: 24,
		paddingBottom: 40,
	},
	logoContainer: {
		alignItems: "center",
		gap: 8,
		marginBottom: 8,
	},
	logo: {
		height: 72,
		resizeMode: "contain",
		width: 72,
	},
	appName: {
		color: "#1D1B20",
		fontSize: 30,
		fontWeight: "800",
	},
	tagline: {
		color: "#4D5A5B",
		fontSize: 14,
	},
	biometricSection: {
		gap: 16,
	},
	biometricButton: {
		alignItems: "center",
		backgroundColor: "#CDE1DC",
		borderColor: "#99C3B8",
		borderRadius: 16,
		borderWidth: 2,
		flexDirection: "row",
		gap: 10,
		justifyContent: "center",
		paddingVertical: 16,
	},
	biometricButtonPressed: {
		opacity: 0.8,
		transform: [{ scale: 0.98 }],
	},
	biometricIcon: {
		height: 24,
		resizeMode: "contain",
		width: 24,
	},
	biometricButtonText: {
		color: "#1D1B20",
		fontSize: 16,
		fontWeight: "700",
	},
});

import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, AppState, type AppStateStatus, StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { RealtimeUpdatesProvider } from "@/context/RealtimeUpdatesContext";
import { biometricManager } from "@/services/BiometricManager";
import { initializeStorageAndSyncOnStart, syncOnAppClose } from "@/services/syncService";

const LOCK_TIMEOUT_KEY = "lock_timeout_seconds";
const DEFAULT_LOCK_TIMEOUT = 30;
const MS_PER_SECOND = 1000;

export default function RootLayout() {
	const router = useRouter();
	const [isReady, setIsReady] = useState(false);
	const appStateRef = useRef<AppStateStatus>(AppState.currentState);
	const backgroundedAtRef = useRef<number | null>(null);

	useEffect(() => {
		let isMounted = true;

		const bootstrap = async () => {
			await initializeStorageAndSyncOnStart();
			if (isMounted) {
				setIsReady(true);
				const isEnabled = await biometricManager.isEnabledByUser();
				if (isEnabled) {
					router.replace("/login");
				}
			}
		};

		void bootstrap();

		const subscription = AppState.addEventListener("change", async (nextState) => {
			const previousState = appStateRef.current;
			appStateRef.current = nextState;

			console.log(`[AppState] ${previousState} → ${nextState}`);

			if (previousState === "active" && (nextState === "inactive" || nextState === "background")) {
				backgroundedAtRef.current = Date.now();
				void syncOnAppClose();
			}

			if ((previousState === "inactive" || previousState === "background") && nextState === "active") {
				const backgroundedAt = backgroundedAtRef.current;
				if (backgroundedAt !== null) {
					const elapsed = Date.now() - backgroundedAt;
					const rawTimeout = await AsyncStorage.getItem(LOCK_TIMEOUT_KEY);
					const timeoutSeconds = rawTimeout ? Number(rawTimeout) : DEFAULT_LOCK_TIMEOUT;
					const timeoutMs = timeoutSeconds * MS_PER_SECOND;
					const isEnabled = await biometricManager.isEnabledByUser();
					console.log(`[AppState] elapsed=${elapsed}ms, timeout=${timeoutMs}ms, isEnabled=${isEnabled}`);
					if (isEnabled && elapsed >= timeoutMs) {
						router.replace("/lock");
					}
				}
				backgroundedAtRef.current = null;
			}
		});

		return () => {
			isMounted = false;
			subscription.remove();
			void syncOnAppClose();
		};
	}, []);

	return (
		<SafeAreaProvider>
			<StatusBar backgroundColor="#E8E9D4" style="dark" translucent={false} />

			{!isReady ? (
				<View style={styles.loadingContainer}>
					<ActivityIndicator color="#4D9783" size="large" />
				</View>
			) : (
				<RealtimeUpdatesProvider>
					<Stack screenOptions={{ headerShown: false }}>
						<Stack.Screen name="(drawer)" />
						<Stack.Screen name="login" />
						<Stack.Screen name="lock" />
					</Stack>
				</RealtimeUpdatesProvider>
			)}
		</SafeAreaProvider>
	);
}

const styles = StyleSheet.create({
	loadingContainer: {
		alignItems: "center",
		backgroundColor: "#E8E9D4",
		flex: 1,
		justifyContent: "center",
	},
});

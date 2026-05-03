import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, AppState, type AppStateStatus, StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useEffect, useRef, useState } from "react";

import { RealtimeUpdatesProvider } from "@/context/RealtimeUpdatesContext";
import {
	initializeStorageAndSyncOnStart,
	syncOnAppClose,
} from "@/services/syncService";

export default function RootLayout() {
	const [isReady, setIsReady] = useState(false);
	const appStateRef = useRef<AppStateStatus>(AppState.currentState);

	useEffect(() => {
		let isMounted = true;

		const bootstrap = async () => {
			await initializeStorageAndSyncOnStart();
			if (isMounted) {
				setIsReady(true);
			}
		};

		void bootstrap();

		const subscription = AppState.addEventListener("change", (nextState) => {
			const previousState = appStateRef.current;
			appStateRef.current = nextState;

			if (
				previousState === "active" &&
				(nextState === "inactive" || nextState === "background")
			) {
				void syncOnAppClose();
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

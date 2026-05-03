import { SocketConnectionState } from "@/types/realtime";

export const appTheme = {
	colors: {
		screen: "#E8E9D4",
		card: "#B3D2CA",
		cardSoft: "#CDE1DC",
		cardMedium: "#99C3B8",
		primary: "#4D9783",
		primaryDark: "#0D6753",
		secondary: "#7AAFA3",
		danger: "#C35C5C",
		dangerSoft: "#E08E8E",
		border: "#99C3B8",
		borderStrong: "rgba(77, 151, 131, 0.72)",
		text: "#1D1B20",
		subtext: "#4D4D52",
		white: "#FFFFFF",
		statusConnected: "#0D6753",
		statusPending: "#99791A",
		statusDisconnected: "#8B3131",
	},
	radius: {
		card: 20,
		input: 14,
		button: 16,
		round: 26,
	},
};

export function getConnectionStateColor(
	connectionState: SocketConnectionState,
): string {
	if (connectionState === SocketConnectionState.Connected) {
		return appTheme.colors.statusConnected;
	}

	if (
		connectionState === SocketConnectionState.Connecting ||
		connectionState === SocketConnectionState.Reconnecting
	) {
		return appTheme.colors.statusPending;
	}

	return appTheme.colors.statusDisconnected;
}

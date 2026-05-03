import { Image, Pressable, StyleSheet, Text } from "react-native";

import { appTheme } from "@/constants/theme";

interface AppRoundButtonProps {
	onPress: () => void;
	label?: string;
	imageSource?: number;
	accessibilityLabel: string;
}

export default function AppRoundButton({
	onPress,
	label,
	imageSource,
	accessibilityLabel,
}: AppRoundButtonProps) {
	return (
		<Pressable
			accessibilityLabel={accessibilityLabel}
			onPress={onPress}
			style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
		>
			{imageSource ? (
				<Image source={imageSource} style={styles.icon} />
			) : (
				<Text style={styles.label}>{label ?? "<"}</Text>
			)}
		</Pressable>
	);
}

const styles = StyleSheet.create({
	button: {
		alignItems: "center",
		backgroundColor: "rgba(204, 225, 220, 0.95)",
		borderColor: appTheme.colors.borderStrong,
		borderRadius: appTheme.radius.round,
		borderWidth: 3,
		height: 52,
		justifyContent: "center",
		width: 52,
	},
	buttonPressed: {
		opacity: 0.85,
		transform: [{ scale: 0.97 }],
	},
	icon: {
		height: 20,
		resizeMode: "contain",
		width: 20,
	},
	label: {
		color: appTheme.colors.text,
		fontSize: 22,
		fontWeight: "800",
		lineHeight: 24,
	},
});

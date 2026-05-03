import { Pressable, StyleSheet, Text } from "react-native";

import { appTheme } from "@/constants/theme";

type AppActionButtonTone = "primary" | "danger" | "secondary";

interface AppActionButtonProps {
	title: string;
	onPress: () => void;
	disabled?: boolean;
	tone?: AppActionButtonTone;
}

export default function AppActionButton({
	title,
	onPress,
	disabled = false,
	tone = "primary",
}: AppActionButtonProps) {
	const toneStyle =
		tone === "danger"
			? styles.dangerButton
			: tone === "secondary"
				? styles.secondaryButton
				: styles.primaryButton;
	const textStyle =
		tone === "secondary" ? styles.secondaryButtonText : styles.defaultButtonText;

	return (
		<Pressable
			disabled={disabled}
			onPress={onPress}
			style={({ pressed }) => [
				styles.button,
				toneStyle,
				(pressed || disabled) && styles.buttonPressed,
			]}
		>
			<Text style={[styles.buttonTextBase, textStyle]}>{title}</Text>
		</Pressable>
	);
}

const styles = StyleSheet.create({
	button: {
		alignItems: "center",
		borderRadius: appTheme.radius.button,
		paddingVertical: 15,
	},
	primaryButton: {
		backgroundColor: appTheme.colors.primary,
	},
	dangerButton: {
		backgroundColor: appTheme.colors.danger,
	},
	secondaryButton: {
		backgroundColor: appTheme.colors.secondary,
	},
	buttonPressed: {
		opacity: 0.84,
	},
	buttonTextBase: {
		fontSize: 16,
		fontWeight: "700",
	},
	defaultButtonText: {
		color: appTheme.colors.white,
	},
	secondaryButtonText: {
		color: appTheme.colors.text,
	},
});

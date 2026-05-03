import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import { appTheme } from "@/constants/theme";

const homeIcon = require("../../icons/icon.png");
const goalsIcon = require("../../icons/icon.png");

export const PRIMARY_BOTTOM_NAV_HEIGHT = 88;

type PrimaryNavRoute = "home" | "goals";

interface BottomPrimaryNavProps {
	activeRoute: PrimaryNavRoute;
}

interface NavItemConfig {
	key: PrimaryNavRoute;
	label: string;
	icon: number;
	target: "/" | "/goals";
}

const NAV_ITEMS: NavItemConfig[] = [
	{
		key: "home",
		label: "Головна",
		icon: homeIcon,
		target: "/",
	},
	{
		key: "goals",
		label: "Цілі на місяць",
		icon: goalsIcon,
		target: "/goals",
	},
];

export default function BottomPrimaryNav({ activeRoute }: BottomPrimaryNavProps) {
	const router = useRouter();
	const insets = useSafeAreaInsets();

	return (
		<View
			style={[
				styles.wrapper,
				{
					paddingBottom: Math.max(insets.bottom, 8),
				},
			]}
		>
			<View style={styles.bar}>
				{NAV_ITEMS.map((item) => {
					const isActive = item.key === activeRoute;

					return (
						<Pressable
							key={item.key}
							accessibilityLabel={item.label}
							accessibilityRole="tab"
							accessibilityState={{ selected: isActive }}
							onPress={() => {
								if (!isActive) {
									router.replace(item.target);
								}
							}}
							style={({ pressed }) => [
								styles.item,
								isActive && styles.itemActive,
								pressed && styles.itemPressed,
							]}
						>
							<View style={[styles.iconCircle, isActive && styles.iconCircleActive]}>
								<Image source={item.icon} style={styles.icon} />
							</View>
							<Text style={[styles.label, isActive && styles.labelActive]}>{item.label}</Text>
						</Pressable>
					);
				})}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	wrapper: {
		bottom: 0,
		left: 0,
		paddingHorizontal: 12,
		position: "absolute",
		right: 0,
	},
	bar: {
		alignItems: "stretch",
		backgroundColor: "#EEF0DD",
		borderColor: "rgba(126, 167, 155, 0.42)",
		borderRadius: 24,
		borderWidth: 1,
		flexDirection: "row",
		paddingHorizontal: 12,
		paddingTop: 8,
		paddingBottom: 6,
		shadowColor: "#1D1B20",
		shadowOffset: { width: 0, height: 5 },
		shadowOpacity: 0.06,
		shadowRadius: 10,
	},
	item: {
		alignItems: "center",
		flex: 1,
		gap: 4,
		justifyContent: "flex-end",
		minHeight: 62,
		paddingHorizontal: 8,
		paddingVertical: 4,
	},
	itemActive: {
		backgroundColor: "transparent",
	},
	itemPressed: {
		opacity: 0.82,
	},
	iconCircle: {
		alignItems: "center",
		backgroundColor: "#F7F3E7",
		borderColor: "rgba(126, 167, 155, 0.55)",
		borderRadius: 15,
		borderWidth: 1.5,
		height: 30,
		justifyContent: "center",
		width: 30,
	},
	iconCircleActive: {
		backgroundColor: "#9FCFC3",
		borderColor: "#5FAF98",
		shadowColor: "#5FAF98",
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.18,
		shadowRadius: 4,
	},
	icon: {
		height: 13,
		resizeMode: "contain",
		width: 13,
	},
	label: {
		color: "#425C55",
		fontSize: 10,
		fontWeight: "800",
		lineHeight: 12,
		textAlign: "center",
	},
	labelActive: {
		color: "#2B5F53",
	},
});

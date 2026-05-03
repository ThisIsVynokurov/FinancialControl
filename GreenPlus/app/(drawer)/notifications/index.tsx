import BottomPrimaryNav, { PRIMARY_BOTTOM_NAV_HEIGHT } from "@/components/ui/BottomPrimaryNav";
import AppRoundButton from "@/components/ui/AppRoundButton";
import { appTheme } from "@/constants/theme";
import {
	clearAllNotifications,
	listNotifications,
	markAllNotificationsAsRead,
} from "@/db/repository";
import type { NotificationRecord } from "@/types/models";
import { useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
	ActivityIndicator,
	Image,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const logoIcon = require("../../../icons/logo.png");
const backIcon = require("../../../icons/back.png");

function formatTimestamp(createdAt: number): string {
	const date = new Date(createdAt);
	const day = String(date.getDate()).padStart(2, "0");
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const year = date.getFullYear();
	const hours = String(date.getHours()).padStart(2, "0");
	const minutes = String(date.getMinutes()).padStart(2, "0");
	return `${day}.${month}.${year} ${hours}:${minutes}`;
}

function getSeverityLabel(severity: NotificationRecord["severity"]): string {
	return severity === "critical" ? "Перевищено ліміт" : "Близько до ліміту";
}

export default function NotificationsScreen() {
	const router = useRouter();
	const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
	const [isLoading, setIsLoading] = useState(true);

	const loadNotifications = useCallback(async () => {
		try {
			const items = await listNotifications();
			setNotifications(items);
		} catch (error) {
			console.log("[notifications] failed to load notifications", error);
		} finally {
			setIsLoading(false);
		}
	}, []);

	useFocusEffect(
		useCallback(() => {
			void loadNotifications();
		}, [loadNotifications]),
	);

	const onMarkAllRead = async () => {
		try {
			await markAllNotificationsAsRead();
			setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
		} catch (error) {
			console.log("[notifications] failed to mark as read", error);
		}
	};

	const onClearAll = async () => {
		try {
			await clearAllNotifications();
			setNotifications([]);
		} catch (error) {
			console.log("[notifications] failed to clear notifications", error);
		}
	};

	const unreadCount = notifications.filter((n) => !n.isRead).length;

	return (
		<SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}>
			<View style={styles.container}>
				<View style={styles.topActions}>
					<AppRoundButton
						accessibilityLabel="Back to Home"
						imageSource={backIcon}
						onPress={() => router.replace("/")}
					/>
					<View style={styles.titleBlock}>
						<Text style={styles.screenTitle}>Сповіщення</Text>
						{unreadCount > 0 ? (
							<View style={styles.unreadBadge}>
								<Text style={styles.unreadBadgeText}>{unreadCount} нових</Text>
							</View>
						) : null}
					</View>
					<View style={styles.logoCircle}>
						<Image source={logoIcon} style={styles.logoImage} />
					</View>
				</View>

				{notifications.length > 0 ? (
					<View style={styles.actionsRow}>
						<Pressable
							accessibilityLabel="Mark all as read"
							onPress={() => void onMarkAllRead()}
							style={({ pressed }) => [styles.actionChip, pressed && styles.actionChipPressed]}
						>
							<Text style={styles.actionChipText}>Позначити всі прочитаними</Text>
						</Pressable>
						<Pressable
							accessibilityLabel="Clear all notifications"
							onPress={() => void onClearAll()}
							style={({ pressed }) => [
								styles.actionChip,
								styles.actionChipDanger,
								pressed && styles.actionChipPressed,
							]}
						>
							<Text style={styles.actionChipText}>Очистити</Text>
						</Pressable>
					</View>
				) : null}

				<ScrollView
					contentContainerStyle={styles.content}
					keyboardShouldPersistTaps="handled"
					testID="notifications-scroll"
				>
					{isLoading ? (
						<View style={styles.loadingCard}>
							<ActivityIndicator color={appTheme.colors.primary} />
						</View>
					) : notifications.length === 0 ? (
						<View style={styles.emptyCard} testID="notifications-empty">
							<Text style={styles.emptyTitle}>Немає сповіщень</Text>
							<Text style={styles.emptySubtitle}>
								Сповіщення з'являться, коли витрати за категоріями наблизяться до ліміту або перевищать його.
							</Text>
						</View>
					) : (
						notifications.map((item) => (
							<View
								key={item.id}
								style={[
									styles.notificationCard,
									item.severity === "critical"
										? styles.notificationCardCritical
										: styles.notificationCardWarning,
									!item.isRead && styles.notificationCardUnread,
								]}
								testID={`notification-${item.id}`}
							>
								<View style={styles.notificationHeader}>
									<View
										style={[
											styles.severityBadge,
											item.severity === "critical"
												? styles.severityBadgeCritical
												: styles.severityBadgeWarning,
										]}
									>
										<Text style={styles.severityBadgeText}>
											{getSeverityLabel(item.severity)}
										</Text>
									</View>
									{!item.isRead ? (
										<View style={styles.unreadDot} testID={`unread-dot-${item.id}`} />
									) : null}
								</View>
								<Text style={styles.notificationTitle}>{item.title}</Text>
								<Text style={styles.notificationMessage}>{item.message}</Text>
								{item.category ? (
									<Text style={styles.notificationCategory}>
										Категорія: {item.category}
									</Text>
								) : null}
								<Text style={styles.notificationTime}>
									{formatTimestamp(item.createdAt)}
								</Text>
							</View>
						))
					)}
				</ScrollView>

				<BottomPrimaryNav activeRoute="home" />
			</View>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	safeArea: {
		backgroundColor: appTheme.colors.screen,
		flex: 1,
	},
	container: {
		backgroundColor: appTheme.colors.screen,
		flex: 1,
		paddingHorizontal: 16,
		paddingTop: 12,
	},
	topActions: {
		alignItems: "center",
		flexDirection: "row",
		justifyContent: "space-between",
		marginBottom: 12,
	},
	titleBlock: {
		alignItems: "center",
		flex: 1,
		gap: 4,
		marginHorizontal: 12,
	},
	screenTitle: {
		color: appTheme.colors.text,
		fontSize: 24,
		fontWeight: "800",
		textAlign: "center",
	},
	unreadBadge: {
		backgroundColor: appTheme.colors.primary,
		borderRadius: 999,
		paddingHorizontal: 10,
		paddingVertical: 3,
	},
	unreadBadgeText: {
		color: appTheme.colors.white,
		fontSize: 11,
		fontWeight: "700",
	},
	logoCircle: {
		alignItems: "center",
		backgroundColor: "#B3D2CA",
		borderRadius: 32,
		height: 64,
		justifyContent: "center",
		overflow: "hidden",
		width: 64,
	},
	logoImage: {
		height: 64,
		resizeMode: "contain",
		width: 64,
	},
	actionsRow: {
		flexDirection: "row",
		gap: 8,
		marginBottom: 10,
	},
	actionChip: {
		backgroundColor: appTheme.colors.card,
		borderRadius: 14,
		paddingHorizontal: 12,
		paddingVertical: 8,
	},
	actionChipDanger: {
		backgroundColor: "rgba(195, 92, 92, 0.18)",
	},
	actionChipPressed: {
		opacity: 0.8,
	},
	actionChipText: {
		color: appTheme.colors.text,
		fontSize: 12,
		fontWeight: "700",
	},
	content: {
		gap: 10,
		paddingBottom: PRIMARY_BOTTOM_NAV_HEIGHT + 60,
		paddingTop: 4,
	},
	loadingCard: {
		alignItems: "center",
		backgroundColor: appTheme.colors.card,
		borderRadius: 22,
		paddingVertical: 24,
	},
	emptyCard: {
		alignItems: "center",
		backgroundColor: appTheme.colors.card,
		borderRadius: 22,
		gap: 8,
		paddingHorizontal: 20,
		paddingVertical: 32,
	},
	emptyTitle: {
		color: appTheme.colors.text,
		fontSize: 18,
		fontWeight: "800",
		textAlign: "center",
	},
	emptySubtitle: {
		color: appTheme.colors.subtext,
		fontSize: 13,
		fontWeight: "600",
		lineHeight: 18,
		textAlign: "center",
	},
	notificationCard: {
		borderRadius: 20,
		borderWidth: 2,
		gap: 6,
		paddingHorizontal: 14,
		paddingVertical: 14,
	},
	notificationCardWarning: {
		backgroundColor: "#F5F0DC",
		borderColor: "rgba(153, 121, 26, 0.28)",
	},
	notificationCardCritical: {
		backgroundColor: "#F5DFDF",
		borderColor: "rgba(195, 92, 92, 0.28)",
	},
	notificationCardUnread: {
		borderWidth: 2.5,
	},
	notificationHeader: {
		alignItems: "center",
		flexDirection: "row",
		justifyContent: "space-between",
	},
	severityBadge: {
		borderRadius: 999,
		paddingHorizontal: 10,
		paddingVertical: 4,
	},
	severityBadgeWarning: {
		backgroundColor: "rgba(153, 121, 26, 0.18)",
	},
	severityBadgeCritical: {
		backgroundColor: "rgba(195, 92, 92, 0.18)",
	},
	severityBadgeText: {
		color: appTheme.colors.text,
		fontSize: 11,
		fontWeight: "800",
	},
	unreadDot: {
		backgroundColor: appTheme.colors.primary,
		borderRadius: 5,
		height: 10,
		width: 10,
	},
	notificationTitle: {
		color: appTheme.colors.text,
		fontSize: 15,
		fontWeight: "800",
	},
	notificationMessage: {
		color: appTheme.colors.text,
		fontSize: 13,
		fontWeight: "600",
		lineHeight: 18,
	},
	notificationCategory: {
		color: appTheme.colors.subtext,
		fontSize: 12,
		fontWeight: "700",
	},
	notificationTime: {
		color: appTheme.colors.subtext,
		fontSize: 11,
		fontWeight: "600",
		marginTop: 2,
	},
});

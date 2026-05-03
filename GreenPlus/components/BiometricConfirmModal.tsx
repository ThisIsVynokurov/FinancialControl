import { useBiometric } from "@/hooks/useBiometric";
import { useEffect } from "react";
import {
	ActivityIndicator,
	Image,
	Modal,
	Pressable,
	StyleSheet,
	Text,
	View,
} from "react-native";

const phoneIcon = require("../icons/delete.png");

interface BiometricConfirmModalProps {
	visible: boolean;
	actionLabel: string;
	reason: string;
	onConfirmed: () => void;
	onCancel: () => void;
}

export default function BiometricConfirmModal({
	visible,
	actionLabel,
	reason,
	onConfirmed,
	onCancel,
}: BiometricConfirmModalProps) {
	const { authState, availability, checkAvailability, authenticate, reset } =
		useBiometric();

	useEffect(() => {
		if (visible) {
			void checkAvailability();
		} else {
			reset();
		}
	}, [visible, checkAvailability, reset]);

	const handleConfirm = async () => {
		const result = await authenticate(reason);
		if (result.success) {
			onConfirmed();
		}
	};

	const isAuthenticating = authState === "Authenticating";
	const isFailed = authState === "Failed";
	const isAvailable = availability?.isAvailable ?? false;

	return (
		<Modal
			animationType="fade"
			onRequestClose={onCancel}
			transparent
			visible={visible}
		>
			<View style={styles.backdrop}>
				<View style={styles.sheet}>
					<View style={styles.iconContainer}>
						<Image source={phoneIcon} style={styles.icon} />
					</View>

					<Text style={styles.heading}>Confirm Action</Text>
					<Text style={styles.actionName}>{actionLabel}</Text>
					<Text style={styles.description}>
						This action requires biometric verification to proceed.
					</Text>

					{isFailed && (
						<Text style={styles.errorText}>
							Authentication failed. Please try again.
						</Text>
					)}

					{!isAvailable && (
						<Text style={styles.errorText}>
							{availability?.reason ?? "Biometric sensor not available."}
						</Text>
					)}

					<View style={styles.buttonGroup}>
						<Pressable
							onPress={onCancel}
							style={({ pressed }) => [
								styles.cancelButton,
								pressed && styles.buttonPressed,
							]}
						>
							<Text style={styles.cancelButtonText}>Cancel</Text>
						</Pressable>

						{isAvailable && (
							<Pressable
								disabled={isAuthenticating}
								onPress={handleConfirm}
								style={({ pressed }) => [
									styles.confirmButton,
									(pressed || isAuthenticating) && styles.buttonPressed,
								]}
							>
								{isAuthenticating ? (
									<ActivityIndicator color="#FFFFFF" size="small" />
								) : (
									<Text style={styles.confirmButtonText}>Verify &amp; Confirm</Text>
								)}
							</Pressable>
						)}
					</View>

					<Text style={styles.stateLabel}>
						{authState !== "Idle" ? `Status: ${authState}` : ""}
					</Text>
				</View>
			</View>
		</Modal>
	);
}

const styles = StyleSheet.create({
	backdrop: {
		alignItems: "center",
		backgroundColor: "rgba(0,0,0,0.45)",
		flex: 1,
		justifyContent: "flex-end",
		padding: 16,
		paddingBottom: 40,
	},
	sheet: {
		alignItems: "center",
		backgroundColor: "#E8E9D4",
		borderRadius: 24,
		gap: 12,
		padding: 28,
		width: "100%",
	},
	iconContainer: {
		alignItems: "center",
		backgroundColor: "#CDE1DC",
		borderRadius: 32,
		height: 64,
		justifyContent: "center",
		width: 64,
	},
	icon: {
		height: 32,
		resizeMode: "contain",
		width: 32,
	},
	heading: {
		color: "#1D1B20",
		fontSize: 20,
		fontWeight: "800",
	},
	actionName: {
		color: "#4D9783",
		fontSize: 16,
		fontWeight: "700",
		textAlign: "center",
	},
	description: {
		color: "#4D5A5B",
		fontSize: 14,
		lineHeight: 20,
		textAlign: "center",
	},
	errorText: {
		color: "#B94040",
		fontSize: 13,
		textAlign: "center",
	},
	buttonGroup: {
		flexDirection: "row",
		gap: 12,
		marginTop: 4,
		width: "100%",
	},
	cancelButton: {
		alignItems: "center",
		borderColor: "#99C3B8",
		borderRadius: 14,
		borderWidth: 2,
		flex: 1,
		paddingVertical: 14,
	},
	cancelButtonText: {
		color: "#1D1B20",
		fontSize: 15,
		fontWeight: "600",
	},
	confirmButton: {
		alignItems: "center",
		backgroundColor: "#4D9783",
		borderRadius: 14,
		flex: 1,
		paddingVertical: 14,
	},
	confirmButtonText: {
		color: "#FFFFFF",
		fontSize: 15,
		fontWeight: "700",
	},
	buttonPressed: {
		opacity: 0.8,
		transform: [{ scale: 0.98 }],
	},
	stateLabel: {
		color: "#9A9A9F",
		fontSize: 11,
		marginTop: 2,
	},
});

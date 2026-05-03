import AsyncStorage from "@react-native-async-storage/async-storage";
import * as LocalAuthentication from "expo-local-authentication";
import { Platform } from "react-native"

export type BiometricType = "FACE_ID" | "TOUCH_ID" | "FINGERPRINT" | "NONE";

export type AuthState =
	| "Idle"
	| "Authenticating"
	| "Success"
	| "Failed"
	| "Unavailable";

export interface BiometricAvailability {
	isAvailable: boolean;
	biometricType: BiometricType;
	reason?: string;
}

export interface AuthResult {
	success: boolean;
	error?: string;
	cancelled?: boolean;
}

const BIOMETRIC_ENABLED_KEY = "biometric_enabled";

function mapAuthenticatorType(
	types: LocalAuthentication.AuthenticationType[]
): BiometricType {
	if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
		return "FACE_ID";
	}
	if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
		return Platform.OS === "ios" ? "TOUCH_ID" : "FINGERPRINT";
	}
	if (types.includes(LocalAuthentication.AuthenticationType.IRIS)) {
		return "FINGERPRINT";
	}
	return "NONE";
}

class BiometricManager {
	private _state: AuthState = "Idle";
	private _listeners: Set<(state: AuthState) => void> = new Set();

	get state(): AuthState {
		return this._state;
	}

	private setState(next: AuthState): void {
		this._state = next;
		this._listeners.forEach((cb) => cb(next));
	}

	subscribe(cb: (state: AuthState) => void): () => void {
		this._listeners.add(cb);
		return () => this._listeners.delete(cb);
	}

	async checkAvailability(): Promise<BiometricAvailability> {
		try {
			const hasHardware = await LocalAuthentication.hasHardwareAsync();
			if (!hasHardware) {
				this.setState("Unavailable");
				return {
					isAvailable: false,
					biometricType: "NONE",
					reason: "No biometric hardware found on this device",
				};
			}

			const isEnrolled = await LocalAuthentication.isEnrolledAsync();
			if (!isEnrolled) {
				this.setState("Unavailable");
				return {
					isAvailable: false,
					biometricType: "NONE",
					reason: "No biometrics enrolled. Please set up biometrics in device settings.",
				};
			}

			const types =
				await LocalAuthentication.supportedAuthenticationTypesAsync();
			const biometricType = mapAuthenticatorType(types);

			this.setState("Idle");
			return { isAvailable: true, biometricType };
		} catch (err) {
			this.setState("Unavailable");
			return {
				isAvailable: false,
				biometricType: "NONE",
				reason: String(err),
			};
		}
	}

	async authenticate(reason: string): Promise<AuthResult> {
		this.setState("Authenticating");

		try {
			const result = await LocalAuthentication.authenticateAsync({
				promptMessage: reason,
				cancelLabel: "Cancel",
				disableDeviceFallback: false,
			});

			if (result.success) {
				this.setState("Success");
				return { success: true };
			}

			const cancelled =
				result.error === "user_cancel" || result.error === "system_cancel";

			this.setState("Failed");
			return {
				success: false,
				cancelled,
				error: result.error ?? "Authentication failed",
			};
		} catch (err) {
			this.setState("Failed");
			return { success: false, error: String(err) };
		}
	}

	async isEnabledByUser(): Promise<boolean> {
		try {
			const raw = await AsyncStorage.getItem(BIOMETRIC_ENABLED_KEY);
			return raw === "true";
		} catch {
			return false;
		}
	}

	async setEnabledByUser(enabled: boolean): Promise<void> {
		await AsyncStorage.setItem(BIOMETRIC_ENABLED_KEY, enabled ? "true" : "false");
	}

	reset(): void {
		this.setState("Idle");
	}
}

export const biometricManager = new BiometricManager();
export default BiometricManager;

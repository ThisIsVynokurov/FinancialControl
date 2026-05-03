import type { AuthState } from "@/services/BiometricManager";
import BiometricManager from "@/services/BiometricManager";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as LocalAuthentication from "expo-local-authentication";

jest.mock("expo-local-authentication", () => ({
	AuthenticationType: {
		FINGERPRINT: 1,
		FACIAL_RECOGNITION: 2,
		IRIS: 3,
	},
	hasHardwareAsync: jest.fn(),
	isEnrolledAsync: jest.fn(),
	supportedAuthenticationTypesAsync: jest.fn(),
	authenticateAsync: jest.fn(),
}));

jest.mock("@react-native-async-storage/async-storage", () => {
	const store = new Map<string, string>();
	return {
		getItem: jest.fn(async (key: string) => store.get(key) ?? null),
		setItem: jest.fn(async (key: string, value: string) => store.set(key, value)),
		removeItem: jest.fn(async (key: string) => store.delete(key)),
		clear: jest.fn(async () => store.clear()),
	};
});

const mockedHasHardware = LocalAuthentication.hasHardwareAsync as jest.MockedFunction<
	typeof LocalAuthentication.hasHardwareAsync
>;
const mockedIsEnrolled = LocalAuthentication.isEnrolledAsync as jest.MockedFunction<
	typeof LocalAuthentication.isEnrolledAsync
>;
const mockedSupportedTypes =
	LocalAuthentication.supportedAuthenticationTypesAsync as jest.MockedFunction<
		typeof LocalAuthentication.supportedAuthenticationTypesAsync
	>;
const mockedAuthenticate = LocalAuthentication.authenticateAsync as jest.MockedFunction<
	typeof LocalAuthentication.authenticateAsync
>;
const mockedGetItem = AsyncStorage.getItem as jest.MockedFunction<typeof AsyncStorage.getItem>;
const mockedSetItem = AsyncStorage.setItem as jest.MockedFunction<typeof AsyncStorage.setItem>;

function collectStates(manager: BiometricManager): {
	states: AuthState[];
	unsubscribe: () => void;
} {
	const states: AuthState[] = [];
	const unsubscribe = manager.subscribe((s) => states.push(s));
	return { states, unsubscribe };
}

describe("BiometricManager", () => {
	let manager: BiometricManager;

	beforeEach(() => {
		jest.clearAllMocks();
		manager = new BiometricManager();
	});

	describe("checkAvailability()", () => {
		it("returns Unavailable when device has no biometric hardware", async () => {
			mockedHasHardware.mockResolvedValue(false);

			const result = await manager.checkAvailability();

			expect(result.isAvailable).toBe(false);
			expect(result.biometricType).toBe("NONE");
			expect(result.reason).toBeTruthy();
			expect(manager.state).toBe("Unavailable");
		});

		it("returns Unavailable when no biometrics are enrolled", async () => {
			mockedHasHardware.mockResolvedValue(true);
			mockedIsEnrolled.mockResolvedValue(false);

			const result = await manager.checkAvailability();

			expect(result.isAvailable).toBe(false);
			expect(result.biometricType).toBe("NONE");
			expect(result.reason).toContain("enrolled");
			expect(manager.state).toBe("Unavailable");
		});

		it("returns FACE_ID when facial recognition is supported", async () => {
			mockedHasHardware.mockResolvedValue(true);
			mockedIsEnrolled.mockResolvedValue(true);
			mockedSupportedTypes.mockResolvedValue([
				LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION,
			]);

			const result = await manager.checkAvailability();

			expect(result.isAvailable).toBe(true);
			expect(result.biometricType).toBe("FACE_ID");
			expect(manager.state).toBe("Idle");
		});

		it("returns TOUCH_ID or FINGERPRINT when only fingerprint is supported", async () => {
			mockedHasHardware.mockResolvedValue(true);
			mockedIsEnrolled.mockResolvedValue(true);
			mockedSupportedTypes.mockResolvedValue([
				LocalAuthentication.AuthenticationType.FINGERPRINT,
			]);

			const result = await manager.checkAvailability();

			expect(result.isAvailable).toBe(true);
			expect(["TOUCH_ID", "FINGERPRINT"]).toContain(result.biometricType);
		});

		it("sets state to Unavailable when hasHardwareAsync throws", async () => {
			mockedHasHardware.mockRejectedValue(new Error("sensor error"));

			const result = await manager.checkAvailability();

			expect(result.isAvailable).toBe(false);
			expect(manager.state).toBe("Unavailable");
		});
	});

	describe("authenticate()", () => {
		it("returns success:true and sets state to Success", async () => {
			mockedAuthenticate.mockResolvedValue({ success: true });

			const result = await manager.authenticate("Unlock app");

			expect(result.success).toBe(true);
			expect(manager.state).toBe("Success");
		});

		it("returns cancelled:true and sets state to Failed when user cancels", async () => {
			mockedAuthenticate.mockResolvedValue({ success: false, error: "user_cancel" });

			const result = await manager.authenticate("Unlock app");

			expect(result.success).toBe(false);
			expect(result.cancelled).toBe(true);
			expect(manager.state).toBe("Failed");
		});

		it("returns cancelled:true when system cancels", async () => {
			mockedAuthenticate.mockResolvedValue({ success: false, error: "system_cancel" });

			const result = await manager.authenticate("Unlock app");

			expect(result.success).toBe(false);
			expect(result.cancelled).toBe(true);
		});

		it("returns success:false with error on authentication failure", async () => {
			mockedAuthenticate.mockResolvedValue({ success: false, error: "not_enrolled" });

			const result = await manager.authenticate("Unlock app");

			expect(result.success).toBe(false);
			expect(result.cancelled).toBeFalsy();
			expect(result.error).toBe("not_enrolled");
			expect(manager.state).toBe("Failed");
		});

		it("returns success:false and sets Failed when authenticateAsync throws", async () => {
			mockedAuthenticate.mockRejectedValue(new Error("sensor crash"));

			const result = await manager.authenticate("Unlock app");

			expect(result.success).toBe(false);
			expect(manager.state).toBe("Failed");
		});
	});

	describe("UI state transitions", () => {
		it("state is Authenticating immediately when authenticate() is called", async () => {
			mockedAuthenticate.mockImplementation(
				() => new Promise((resolve) => setTimeout(() => resolve({ success: true }), 50))
			);

			const { states, unsubscribe } = collectStates(manager);
			const promise = manager.authenticate("Unlock app");

			expect(manager.state).toBe("Authenticating");
			expect(states).toContain("Authenticating");

			await promise;
			unsubscribe();
		});

		it("state transitions Idle - Authenticating - Success on success", async () => {
			mockedAuthenticate.mockResolvedValue({ success: true });

			const { states, unsubscribe } = collectStates(manager);
			await manager.authenticate("Unlock app");
			unsubscribe();

			expect(states).toEqual(["Authenticating", "Success"]);
		});

		it("state transitions Idle - Authenticating - Failed on cancel", async () => {
			mockedAuthenticate.mockResolvedValue({ success: false, error: "user_cancel" });

			const { states, unsubscribe } = collectStates(manager);
			await manager.authenticate("Unlock app");
			unsubscribe();

			expect(states).toEqual(["Authenticating", "Failed"]);
		});

		it("reset() returns state to Idle after Success", async () => {
			mockedAuthenticate.mockResolvedValue({ success: true });
			await manager.authenticate("Unlock app");

			expect(manager.state).toBe("Success");
			manager.reset();
			expect(manager.state).toBe("Idle");
		});

		it("subscriber receives all state changes in correct order", async () => {
			mockedAuthenticate.mockResolvedValue({ success: true });

			const received: AuthState[] = [];
			const unsub = manager.subscribe((s) => received.push(s));

			await manager.authenticate("Unlock app");
			manager.reset();
			unsub();

			expect(received).toEqual(["Authenticating", "Success", "Idle"]);
		});
	});

	describe("isEnabledByUser()", () => {
		it("returns false when AsyncStorage has no saved value", async () => {
			mockedGetItem.mockResolvedValue(null);

			expect(await manager.isEnabledByUser()).toBe(false);
		});

		it("returns true when AsyncStorage returns 'true'", async () => {
			mockedGetItem.mockResolvedValue("true");

			expect(await manager.isEnabledByUser()).toBe(true);
		});

		it("returns false when AsyncStorage returns 'false'", async () => {
			mockedGetItem.mockResolvedValue("false");

			expect(await manager.isEnabledByUser()).toBe(false);
		});

		it("setEnabledByUser(true) saves 'true' to AsyncStorage", async () => {
			await manager.setEnabledByUser(true);

			expect(mockedSetItem).toHaveBeenCalledWith("biometric_enabled", "true");
		});

		it("setEnabledByUser(false) saves 'false' to AsyncStorage", async () => {
			await manager.setEnabledByUser(false);

			expect(mockedSetItem).toHaveBeenCalledWith("biometric_enabled", "false");
		});

		it("returns false when AsyncStorage throws", async () => {
			mockedGetItem.mockRejectedValue(new Error("storage error"));

			expect(await manager.isEnabledByUser()).toBe(false);
		});
	});
});

import type {
	AuthResult,
	AuthState,
	BiometricAvailability,
} from "@/services/BiometricManager";
import { biometricManager } from "@/services/BiometricManager";
import { useCallback, useEffect, useRef, useState } from "react";

interface UseBiometricReturn {
	authState: AuthState;
	availability: BiometricAvailability | null;
	isEnabledByUser: boolean;
	checkAvailability: () => Promise<void>;
	authenticate: (reason?: string) => Promise<AuthResult>;
	setEnabled: (enabled: boolean) => Promise<void>;
	reset: () => void;
}

export function useBiometric(): UseBiometricReturn {
	const [authState, setAuthState] = useState<AuthState>(biometricManager.state);
	const [availability, setAvailability] = useState<BiometricAvailability | null>(null);
	const [isEnabledByUser, setIsEnabledByUser] = useState(false);

	const initialised = useRef(false);

	useEffect(() => {
		const unsub = biometricManager.subscribe(setAuthState);
		return unsub;
	}, []);
    
	useEffect(() => {
		if (initialised.current) return;
		initialised.current = true;
		biometricManager.isEnabledByUser().then(setIsEnabledByUser);
	}, []);

	const checkAvailability = useCallback(async () => {
		const result = await biometricManager.checkAvailability();
		setAvailability(result);
	}, []);

	const authenticate = useCallback(
		async (reason = "Verify your identity to continue"): Promise<AuthResult> => {
			return biometricManager.authenticate(reason);
		},
		[]
	);

	const setEnabled = useCallback(async (enabled: boolean) => {
		await biometricManager.setEnabledByUser(enabled);
		setIsEnabledByUser(enabled);
	}, []);

	const reset = useCallback(() => {
		biometricManager.reset();
	}, []);

	return {
		authState,
		availability,
		isEnabledByUser,
		checkAvailability,
		authenticate,
		setEnabled,
		reset,
	};
}

import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from "react";

import { createAppSocketManager } from "@/services/FakeSocketManager";
import { SocketManager } from "@/services/SocketManager";
import type { RealtimeEvent, RealtimeServerEvent } from "@/types/realtime";
import { SocketConnectionState } from "@/types/realtime";

interface RealtimeUpdatesContextValue {
	connectionState: SocketConnectionState;
	latestServerEvent: RealtimeServerEvent | null;
}

interface RealtimeUpdatesProviderProps extends PropsWithChildren {
	manager?: SocketManager<RealtimeEvent>;
	socketUrl?: string;
}

const DEFAULT_CONTEXT_VALUE: RealtimeUpdatesContextValue = {
	connectionState: SocketConnectionState.Disconnected,
	latestServerEvent: null,
};

const RealtimeUpdatesContext =
	createContext<RealtimeUpdatesContextValue>(DEFAULT_CONTEXT_VALUE);

export function RealtimeUpdatesProvider({
	children,
	manager,
	socketUrl = "wss://greenplus.local/live",
}: RealtimeUpdatesProviderProps) {
	const managerRef = useRef<SocketManager<RealtimeEvent>>(manager ?? createAppSocketManager());
	const socketManager = managerRef.current;
	const [connectionState, setConnectionState] = useState(socketManager.getState());
	const [latestServerEvent, setLatestServerEvent] = useState<RealtimeServerEvent | null>(null);

	useEffect(() => {
		const unsubscribeState = socketManager.onStateChange(setConnectionState);
		const unsubscribeMessage = socketManager.onMessage((event) => {
			if (event.type !== "transaction_created") {
				setLatestServerEvent(event);
			}
		});

		socketManager.connect(socketUrl);

		return () => {
			unsubscribeMessage();
			unsubscribeState();
			socketManager.disconnect();
		};
	}, [socketManager, socketUrl]);

	return (
		<RealtimeUpdatesContext.Provider value={{ connectionState, latestServerEvent }}>
			{children}
		</RealtimeUpdatesContext.Provider>
	);
}

export function useRealtimeUpdates(): RealtimeUpdatesContextValue {
	return useContext(RealtimeUpdatesContext);
}

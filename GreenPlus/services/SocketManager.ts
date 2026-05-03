import { SocketConnectionState } from "@/types/realtime";

type SocketMessageHandler<TMessage> = (message: TMessage) => void;
type SocketStateHandler = (state: SocketConnectionState) => void;

export interface WebSocketLike {
	readyState: number;
	onopen: (() => void) | null;
	onclose: ((event?: { code?: number; reason?: string }) => void) | null;
	onerror: ((event?: unknown) => void) | null;
	onmessage: ((event: { data: unknown }) => void) | null;
	send(data: string): void;
	close(code?: number, reason?: string): void;
}

export interface SocketManagerOptions<TMessage> {
	createSocket?: (url: string) => WebSocketLike;
	deserializeMessage?: (rawMessage: string) => TMessage | null;
	reconnectDelayMs?: number;
	maxReconnectAttempts?: number;
}

function createNativeSocket(url: string): WebSocketLike {
	return new WebSocket(url) as unknown as WebSocketLike;
}

function toMessageString(data: unknown): string {
	if (typeof data === "string") {
		return data;
	}

	return JSON.stringify(data);
}

function toOutgoingMessage(message: unknown): string {
	if (typeof message === "string") {
		return message;
	}

	return JSON.stringify(message);
}

export class SocketManager<TMessage = unknown> {
	private readonly createSocket: (url: string) => WebSocketLike;
	private readonly deserializeMessage: (rawMessage: string) => TMessage | null;
	private readonly reconnectDelayMs: number;
	private readonly maxReconnectAttempts: number;
	private readonly messageHandlers = new Set<SocketMessageHandler<TMessage>>();
	private readonly stateHandlers = new Set<SocketStateHandler>();
	private socket: WebSocketLike | null = null;
	private socketUrl: string | null = null;
	private reconnectAttempts = 0;
	private reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
	private manuallyDisconnected = false;
	private state = SocketConnectionState.Disconnected;

	constructor(options: SocketManagerOptions<TMessage> = {}) {
		this.createSocket = options.createSocket ?? createNativeSocket;
		this.deserializeMessage =
			options.deserializeMessage ?? ((rawMessage) => JSON.parse(rawMessage) as TMessage);
		this.reconnectDelayMs = options.reconnectDelayMs ?? 1500;
		this.maxReconnectAttempts = Math.max(0, options.maxReconnectAttempts ?? 1);
	}

	getState(): SocketConnectionState {
		return this.state;
	}

	connect(url: string): void {
		this.socketUrl = url;
		this.manuallyDisconnected = false;
		this.reconnectAttempts = 0;
		this.clearReconnectTimeout();
		this.closeActiveSocket();
		this.openSocket();
	}

	disconnect(): void {
		this.manuallyDisconnected = true;
		this.reconnectAttempts = 0;
		this.clearReconnectTimeout();
		this.closeActiveSocket(1000, "manual_disconnect");
		this.setState(SocketConnectionState.Disconnected);
	}

	send(message: unknown): boolean {
		if (!this.socket || this.socket.readyState !== 1) {
			return false;
		}

		try {
			this.socket.send(toOutgoingMessage(message));
			return true;
		} catch (error) {
			console.log("[socket] failed to send message", error);
			return false;
		}
	}

	onMessage(handler: SocketMessageHandler<TMessage>): () => void {
		this.messageHandlers.add(handler);
		return () => {
			this.messageHandlers.delete(handler);
		};
	}

	onStateChange(handler: SocketStateHandler): () => void {
		this.stateHandlers.add(handler);
		handler(this.state);
		return () => {
			this.stateHandlers.delete(handler);
		};
	}

	private openSocket(): void {
		if (!this.socketUrl) {
			return;
		}

		this.setState(SocketConnectionState.Connecting);
		const nextSocket = this.createSocket(this.socketUrl);
		this.socket = nextSocket;

		nextSocket.onopen = () => {
			if (this.socket !== nextSocket) {
				return;
			}

			this.reconnectAttempts = 0;
			this.setState(SocketConnectionState.Connected);
		};

		nextSocket.onmessage = (event) => {
			if (this.socket !== nextSocket) {
				return;
			}

			const rawMessage = toMessageString(event.data);

			try {
				const parsedMessage = this.deserializeMessage(rawMessage);
				if (parsedMessage === null) {
					return;
				}

				for (const handler of this.messageHandlers) {
					handler(parsedMessage);
				}
			} catch (error) {
				console.log("[socket] invalid incoming message", error);
			}
		};

		nextSocket.onerror = () => {
			if (this.socket !== nextSocket) {
				return;
			}

			if (!this.manuallyDisconnected && this.state === SocketConnectionState.Connected) {
				this.setState(SocketConnectionState.Reconnecting);
			}
		};

		nextSocket.onclose = () => {
			if (this.socket !== nextSocket) {
				return;
			}

			this.socket = null;

			if (this.manuallyDisconnected) {
				this.setState(SocketConnectionState.Disconnected);
				return;
			}

			this.scheduleReconnect();
		};
	}

	private scheduleReconnect(): void {
		if (!this.socketUrl) {
			this.setState(SocketConnectionState.Disconnected);
			return;
		}

		if (this.reconnectAttempts >= this.maxReconnectAttempts) {
			this.setState(SocketConnectionState.Disconnected);
			return;
		}

		this.reconnectAttempts += 1;
		this.setState(SocketConnectionState.Reconnecting);
		this.clearReconnectTimeout();
		this.reconnectTimeout = setTimeout(() => {
			this.reconnectTimeout = null;

			if (this.manuallyDisconnected) {
				this.setState(SocketConnectionState.Disconnected);
				return;
			}

			this.openSocket();
		}, this.reconnectDelayMs);
	}

	private closeActiveSocket(code?: number, reason?: string): void {
		const activeSocket = this.socket;
		this.socket = null;

		if (!activeSocket) {
			return;
		}

		try {
			activeSocket.close(code, reason);
		} catch (error) {
			console.log("[socket] failed to close socket", error);
		}
	}

	private clearReconnectTimeout(): void {
		if (!this.reconnectTimeout) {
			return;
		}

		clearTimeout(this.reconnectTimeout);
		this.reconnectTimeout = null;
	}

	private setState(nextState: SocketConnectionState): void {
		if (this.state === nextState) {
			return;
		}

		this.state = nextState;
		for (const handler of this.stateHandlers) {
			handler(nextState);
		}
	}
}

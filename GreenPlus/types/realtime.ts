import type { TransactionRecord } from "@/types/models";

export enum SocketConnectionState {
	Disconnected = "Disconnected",
	Connecting = "Connecting",
	Connected = "Connected",
	Reconnecting = "Reconnecting",
}

export type BudgetAlertSeverity = "info" | "warning" | "critical";
export type ServerEventType =
	| "goals_check_requested"
	| "income_usage_alert"
	| "budget_alert"
	| "sync_completed"
	| "server_notice"
	| "spending_limit_warning";

export interface ServerEventRecord {
	id: string;
	title: string;
	message: string;
	createdAt: number;
	severity?: BudgetAlertSeverity;
	usedPercent?: number;
	relatedTransactionId?: number;
	amount?: number;
}

export interface BudgetAlertRecord extends ServerEventRecord {
	severity: BudgetAlertSeverity;
}

export interface IncomeUsageAlertRecord extends ServerEventRecord {
	severity: BudgetAlertSeverity;
	usedPercent?: number;
}

export interface TransactionCreatedRealtimeEvent {
	type: "transaction_created";
	payload: TransactionRecord;
	receivedAt: number;
}

export interface GoalsCheckRequestRecord {
	reason: string;
}

export interface GoalsCheckRequestedRealtimeEvent {
	type: "goals_check_requested";
	payload: GoalsCheckRequestRecord;
	receivedAt: number;
}

export interface BudgetAlertRealtimeEvent {
	type: "budget_alert";
	payload: BudgetAlertRecord;
	receivedAt: number;
}

export interface IncomeUsageAlertRealtimeEvent {
	type: "income_usage_alert";
	payload: IncomeUsageAlertRecord;
	receivedAt: number;
}

export interface SyncCompletedRealtimeEvent {
	type: "sync_completed";
	payload: ServerEventRecord;
	receivedAt: number;
}

export interface ServerNoticeRealtimeEvent {
	type: "server_notice";
	payload: ServerEventRecord;
	receivedAt: number;
}

export interface SpendingLimitWarningRealtimeEvent {
	type: "spending_limit_warning";
	payload: ServerEventRecord;
	receivedAt: number;
}

export type RealtimeServerEvent =
	| GoalsCheckRequestedRealtimeEvent
	| IncomeUsageAlertRealtimeEvent
	| BudgetAlertRealtimeEvent
	| SyncCompletedRealtimeEvent
	| ServerNoticeRealtimeEvent
	| SpendingLimitWarningRealtimeEvent;

export type RealtimeEvent =
	| TransactionCreatedRealtimeEvent
	| RealtimeServerEvent;

export interface TransactionRecord {
	id: number;
	datetime: string;
	amount: number;
	category: string;
	storeName: string;
	description: string;
	updatedAt: number;
}

export interface NewTransactionInput {
	datetime: string;
	amount: number;
	category: string;
	storeName: string;
	description: string;
}

export interface UserSettingsRecord {
	id: number;
	nickname: string;
	averageIncome: number;
	familyStatus: string;
	age: number;
	updatedAt: number;
}

export interface UserSettingsInput {
	nickname: string;
	averageIncome: number;
	familyStatus: string;
	age: number;
}

export type MonthlyGoalType = "category_limit";

export interface MonthlyGoalRecord {
	id: number;
	title: string;
	type: MonthlyGoalType;
	category: string;
	targetAmount: number;
	month: string;
	isActive: boolean;
	createdAt: number;
}

export interface MonthlyGoalInput {
	id?: number;
	title: string;
	type: MonthlyGoalType;
	category?: string;
	targetAmount: number;
	month: string;
	isActive?: boolean;
}

export interface DatabaseSnapshot {
	transactions: TransactionRecord[];
	userSettings: UserSettingsRecord | null;
	updatedAt: number;
}

export type NotificationSeverity = "warning" | "critical";

export interface NotificationRecord {
	id: number;
	title: string;
	message: string;
	severity: NotificationSeverity;
	category: string;
	relatedGoalId: number | null;
	dedupKey: string;
	createdAt: number;
	isRead: boolean;
}

export interface NotificationInput {
	title: string;
	message: string;
	severity: NotificationSeverity;
	category: string;
	relatedGoalId: number | null;
	dedupKey: string;
}

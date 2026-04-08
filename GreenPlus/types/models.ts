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

export interface DatabaseSnapshot {
	transactions: TransactionRecord[];
	userSettings: UserSettingsRecord | null;
	updatedAt: number;
}
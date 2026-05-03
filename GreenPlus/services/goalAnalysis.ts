import type { MonthlyGoalRecord, TransactionRecord } from "@/types/models";

export type GoalAlertSeverity = "info" | "warning" | "critical";
export type GoalProgressStatus =
	| "on_track"
	| "warning"
	| "over_limit";

export interface MonthlyGoalAlert {
	goalId: number;
	goalType: MonthlyGoalRecord["type"];
	title: string;
	message: string;
	severity: GoalAlertSeverity;
	status: GoalProgressStatus;
	progressPercent: number;
}

export interface MonthlyGoalProgress {
	goal: MonthlyGoalRecord;
	currentSpentThisMonth: number;
	remainingAmount: number;
	progressPercent: number;
	status: GoalProgressStatus;
	alert: MonthlyGoalAlert | null;
}

export function getCurrentMonthKey(referenceDate: Date = new Date()): string {
	return `${referenceDate.getFullYear()}-${String(referenceDate.getMonth() + 1).padStart(2, "0")}`;
}

function clampPercent(value: number): number {
	if (!Number.isFinite(value)) {
		return 0;
	}

	return Math.max(0, Math.round(value));
}

function getCurrentMonthTransactions(
	transactions: TransactionRecord[],
	referenceMonth: string,
): TransactionRecord[] {
	return transactions.filter((transaction) => transaction.datetime.startsWith(referenceMonth));
}

export function analyzeMonthlyGoals(
	goals: MonthlyGoalRecord[],
	transactions: TransactionRecord[],
	referenceMonth: string = getCurrentMonthKey(),
): MonthlyGoalProgress[] {
	const currentMonthTransactions = getCurrentMonthTransactions(transactions, referenceMonth);

	return goals
		.filter(
			(goal) =>
				goal.isActive &&
				goal.month === referenceMonth &&
				goal.type === "category_limit",
		)
		.map((goal) => {
			const currentSpentThisMonth = currentMonthTransactions.reduce((sum, transaction) => {
				if (transaction.amount >= 0 || transaction.category !== goal.category) {
					return sum;
				}

				return sum + Math.abs(transaction.amount);
			}, 0);
			const remainingAmount = goal.targetAmount - currentSpentThisMonth;
			const progressPercent =
				goal.targetAmount > 0 ? clampPercent((currentSpentThisMonth / goal.targetAmount) * 100) : 0;
			const status =
				progressPercent >= 100
					? "over_limit"
					: progressPercent >= 80
						? "warning"
						: "on_track";
			const alert =
				status === "warning"
					? {
						goalId: goal.id,
						goalType: goal.type,
						title: goal.title,
						message: `${goal.title} reached 80% of the monthly limit.`,
						severity: "warning" as const,
						status,
						progressPercent,
					}
					: status === "over_limit"
						? {
							goalId: goal.id,
							goalType: goal.type,
							title: goal.title,
							message: `${goal.title} exceeded the monthly limit.`,
							severity: "critical" as const,
							status,
							progressPercent,
						}
						: null;

			return {
				goal,
				currentSpentThisMonth,
				remainingAmount,
				progressPercent,
				status,
				alert,
			};
		});
}

export function checkMonthlyGoals(
	goals: MonthlyGoalRecord[],
	transactions: TransactionRecord[],
	referenceMonth: string = getCurrentMonthKey(),
): MonthlyGoalAlert[] {
	return analyzeMonthlyGoals(goals, transactions, referenceMonth)
		.flatMap((goalProgress) => (goalProgress.alert ? [goalProgress.alert] : []))
		.sort((left, right) => {
			const severityWeight = (severity: GoalAlertSeverity): number => {
				if (severity === "critical") {
					return 3;
				}

				if (severity === "warning") {
					return 2;
				}

				return 1;
			};

			return severityWeight(right.severity) - severityWeight(left.severity);
		});
}

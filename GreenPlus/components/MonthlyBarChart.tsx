import type { TransactionRecord } from "@/types/models";
import { Fragment, useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Line, Rect, Text as SvgText } from "react-native-svg";

const COLORS = {
	expense: "#E96657",
	income: "#4D9783",
	axis: "#99C3B8",
	label: "#4F595A",
	background: "#CDE1DC",
	border: "#99C3B8",
};

interface Props {
	transactions: TransactionRecord[];
	mode: "expense" | "income";
}

function buildEntries(transactions: TransactionRecord[], mode: "expense" | "income") {
	const map = new Map<string, number>();

	for (const t of transactions) {
		const isIncome = t.amount >= 0;
		if (mode === "expense" && isIncome) continue;
		if (mode === "income" && !isIncome) continue;

		const monthKey = t.datetime.slice(0, 7);
		map.set(monthKey, (map.get(monthKey) ?? 0) + Math.abs(t.amount));
	}

	const sorted = [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
	const maxValue = sorted.reduce((max, [, v]) => Math.max(max, v), 1);

	return { entries: sorted, maxValue };
}

export default function MonthlyBarChart({ transactions, mode }: Props) {
	const { entries, maxValue } = useMemo(
		() => buildEntries(transactions, mode),
		[transactions, mode],
	);

	const title = mode === "expense" ? "Expenses by month" : "Income by month";
	const barColor = mode === "expense" ? COLORS.expense : COLORS.income;

	const svgWidth = 320;
	const svgHeight = 182;
	const paddingLeft = 42;
	const paddingRight = 12;
	const paddingTop = 12;
	const paddingBottom = 28;
	const chartW = svgWidth - paddingLeft - paddingRight;
	const chartH = svgHeight - paddingTop - paddingBottom;

	const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
		ratio,
		value: Math.round(maxValue * ratio),
		y: paddingTop + chartH - ratio * chartH,
	}));

	const barGroupWidth = chartW / (entries.length || 1);
	const barWidth = Math.min(22, barGroupWidth * 0.55);

	return (
		<View style={styles.wrapper}>
			<Text style={styles.title}>{title}</Text>

			{entries.length === 0 ? (
				<Text style={styles.placeholder}>No data yet</Text>
			) : (
				<View style={styles.svgContainer}>
					<Svg width={svgWidth} height={svgHeight} viewBox={`0 0 ${svgWidth} ${svgHeight}`}>
						{yTicks.map((tick) => (
							<Fragment key={`tick-${tick.ratio}`}>
								<Line
									x1={paddingLeft}
									y1={tick.y}
									x2={paddingLeft + chartW}
									y2={tick.y}
									stroke={COLORS.axis}
									strokeWidth={tick.ratio === 0 ? 1.5 : 0.8}
									strokeDasharray={tick.ratio === 0 ? undefined : "3,3"}
								/>
								<SvgText
									x={paddingLeft - 4}
									y={tick.y + 4}
									fontSize={8}
									fill={COLORS.label}
									textAnchor="end"
								>
									{tick.value >= 1000
										? `${(tick.value / 1000).toFixed(tick.value % 1000 === 0 ? 0 : 1)}k`
										: String(tick.value)}
								</SvgText>
							</Fragment>
						))}

						{entries.map(([month, value], i) => {
							const groupCentreX = paddingLeft + barGroupWidth * i + barGroupWidth / 2;
							const barH = (value / maxValue) * chartH;
							const barX = groupCentreX - barWidth / 2;

							return (
								<Fragment key={`bar-${month}`}>
									<Rect
										x={barX}
										y={paddingTop + chartH - Math.max(barH, barH > 0 ? 3 : 0)}
										width={barWidth}
										height={Math.max(barH, barH > 0 ? 3 : 0)}
										rx={4}
										fill={barColor}
										opacity={0.9}
									/>
									<SvgText
										x={groupCentreX}
										y={svgHeight - 6}
										fontSize={9}
										fill={COLORS.label}
										textAnchor="middle"
										fontWeight="600"
									>
										{month.slice(5)}
									</SvgText>
								</Fragment>
							);
						})}
					</Svg>
				</View>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	wrapper: {
		backgroundColor: COLORS.background,
		borderColor: COLORS.border,
		borderRadius: 18,
		borderWidth: 3,
		padding: 12,
	},
	title: {
		color: "#1D1B20",
		fontSize: 14,
		fontWeight: "700",
		marginBottom: 6,
	},
	placeholder: {
		color: "#4F595A",
		fontSize: 13,
		textAlign: "center",
		paddingVertical: 24,
	},
	svgContainer: {
		alignItems: "center",
	},
});

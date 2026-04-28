import type { TransactionRecord } from "@/types/models";
import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, G, Path, Text as SvgText } from "react-native-svg";

const EXPENSE_COLORS = [
	"#E96657", "#F2A65A", "#FF8C00", "#D2691E",
];

const INCOME_COLORS = [
	"#4D9783", "#6AB187", "#8FBC8F", "#2E8B57",
];

const UI = {
	background: "#CDE1DC",
	border: "#99C3B8",
	text: "#1D1B20",
	subtext: "#4F595A",
};

interface SliceData {
	category: string;
	amount: number;
	ratio: number;
	color: string;
}

interface Props {
	transactions: TransactionRecord[];
	mode: "expense" | "income";
}

function buildSlices(transactions: TransactionRecord[], mode: "expense" | "income"): SliceData[] {
	const map = new Map<string, number>();
    
    const colors = mode === "expense" ? EXPENSE_COLORS : INCOME_COLORS;

	for (const t of transactions) {
		const isIncome = t.amount >= 0;
		if (mode === "expense" && isIncome) continue;
		if (mode === "income" && !isIncome) continue;

		const cat = t.category?.trim() || "Other";
		map.set(cat, (map.get(cat) ?? 0) + Math.abs(t.amount));
	}

	const total = [...map.values()].reduce((a, b) => a + b, 0) || 1;

	return [...map.entries()]
		.sort(([, a], [, b]) => b - a)
		.map(([category, amount], i) => ({
			category,
			amount,
			ratio: amount / total,
			color: colors[i % colors.length],
		}));
}

function polarToXY(cx: number, cy: number, r: number, angleDeg: number): [number, number] {
	const rad = ((angleDeg - 90) * Math.PI) / 180;
	return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

function buildArcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
	const sweep = Math.min(endDeg - startDeg, 359.99);
	const [sx, sy] = polarToXY(cx, cy, r, startDeg);
	const [ex, ey] = polarToXY(cx, cy, r, startDeg + sweep);
	const large = sweep > 180 ? 1 : 0;
	return `M ${sx} ${sy} A ${r} ${r} 0 ${large} 1 ${ex} ${ey}`;
}

function formatAmount(value: number): string {
	return value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value.toFixed(0);
}

export default function MonthlyDonutChart({ transactions, mode }: Props) {
	const slices = useMemo(() => buildSlices(transactions, mode), [transactions, mode]);
	const total = slices.reduce((s, sl) => s + sl.amount, 0);
	const title = mode === "expense" ? "Expenses by category" : "Income by category";

	const size = 180;
	const cx = size / 2;
	const cy = size / 2;
	const outerR = 76;
	const innerR = 46;
	const strokeW = outerR - innerR;

	return (
		<View style={styles.wrapper}>
			<Text style={styles.title}>{title}</Text>

			{slices.length === 0 ? (
				<Text style={styles.placeholder}>No data yet</Text>
			) : (
				<View style={styles.body}>
					<Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
						<G>
							{slices.map((slice, i) => {
								const startDeg = slices.slice(0, i).reduce((acc, s) => acc + s.ratio * 360, 0);
								const endDeg = startDeg + slice.ratio * 360;
								const path = buildArcPath(cx, cy, cx - strokeW / 2, startDeg, endDeg);
								return (
									<Path
										key={slice.category}
										d={path}
										stroke={slice.color}
										strokeWidth={strokeW}
										fill="none"
										strokeLinecap="butt"
									/>
								);
							})}
						</G>
						<Circle cx={cx} cy={cy} r={innerR} fill={UI.background} />
						<SvgText x={cx} y={cy - 7} textAnchor="middle" fontSize={11} fill={UI.subtext} fontWeight="600">
							Total
						</SvgText>
						<SvgText x={cx} y={cy + 9} textAnchor="middle" fontSize={14} fill={UI.text} fontWeight="700">
							{formatAmount(total)}
						</SvgText>
					</Svg>

					<View style={styles.legend}>
						{slices.map((slice) => (
							<View key={slice.category} style={styles.legendRow}>
								<View style={[styles.legendDot, { backgroundColor: slice.color }]} />
								<Text style={styles.legendCategory} numberOfLines={1}>{slice.category}</Text>
								<Text style={styles.legendAmount}>{slice.amount.toFixed(0)} $</Text>
							</View>
						))}
					</View>
				</View>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	wrapper: {
		backgroundColor: UI.background,
		borderColor: UI.border,
		borderRadius: 18,
		borderWidth: 3,
		padding: 12,
	},
	title: {
		color: UI.text,
		fontSize: 14,
		fontWeight: "700",
		marginBottom: 8,
	},
	placeholder: {
		color: UI.subtext,
		fontSize: 13,
		paddingVertical: 24,
		textAlign: "center",
	},
	body: {
		alignItems: "flex-start",
		flexDirection: "row",
		gap: 12,
	},
	legend: {
		flex: 1,
		gap: 6,
		justifyContent: "center",
	},
	legendRow: {
		alignItems: "center",
		flexDirection: "row",
		gap: 6,
	},
	legendDot: {
		borderRadius: 4,
		height: 10,
		width: 10,
	},
	legendCategory: {
		color: UI.text,
		flex: 1,
		fontSize: 11,
		fontWeight: "600",
	},
	legendAmount: {
		color: UI.subtext,
		fontSize: 11,
	},
});

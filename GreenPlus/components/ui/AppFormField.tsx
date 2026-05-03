import { StyleSheet, Text, TextInput, View } from "react-native";

import { appTheme } from "@/constants/theme";

interface AppFormFieldProps {
	label: string;
	value: string;
	onChangeText: (value: string) => void;
	placeholder?: string;
	keyboardType?: "default" | "number-pad" | "decimal-pad";
	multiline?: boolean;
	numberOfLines?: number;
	required?: boolean;
}

export default function AppFormField({
	label,
	value,
	onChangeText,
	placeholder,
	keyboardType = "default",
	multiline = false,
	numberOfLines,
	required = false,
}: AppFormFieldProps) {
	return (
		<View style={styles.fieldContainer}>
			<Text style={styles.fieldLabel}>
				{label}
				{required ? " *" : ""}
			</Text>
			<TextInput
				keyboardType={keyboardType}
				multiline={multiline}
				numberOfLines={numberOfLines}
				onChangeText={onChangeText}
				placeholder={placeholder}
				placeholderTextColor="#6E6D72"
				style={[styles.input, multiline && styles.multilineInput]}
				textAlignVertical={multiline ? "top" : "center"}
				value={value}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	fieldContainer: {
		gap: 6,
	},
	fieldLabel: {
		color: appTheme.colors.text,
		fontSize: 13,
		fontWeight: "700",
	},
	input: {
		backgroundColor: appTheme.colors.cardSoft,
		borderColor: appTheme.colors.border,
		borderRadius: appTheme.radius.input,
		borderWidth: 2,
		color: appTheme.colors.text,
		fontSize: 15,
		paddingHorizontal: 14,
		paddingVertical: 12,
	},
	multilineInput: {
		minHeight: 104,
	},
});

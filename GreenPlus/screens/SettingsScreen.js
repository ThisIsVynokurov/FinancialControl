import { TextInput, View } from "react-native";

export default function SettingsScreen() {
	return (
		<View>
			<TextInput placeholder="Nickname" />
			<TextInput placeholder="Average income" />
			<TextInput placeholder="Family status" />
			<TextInput placeholder="Age" />
		</View>
	);
}

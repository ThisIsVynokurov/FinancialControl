jest.mock("react-native-safe-area-context", () => ({
	SafeAreaProvider: ({ children }: { children: unknown }) => {
		const React = require("react");
		const { View } = require("react-native");
		return React.createElement(View, null, children);
	},
	SafeAreaView: ({ children, ...props }: { children: unknown }) => {
		const React = require("react");
		const { View } = require("react-native");
		return React.createElement(View, props, children);
	},
	useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock("@react-navigation/native", () => {
	const React = require("react");
	return {
		DrawerActions: {
			openDrawer: () => ({ type: "OPEN_DRAWER" }),
		},
		useNavigation: () => ({
			dispatch: jest.fn(),
			navigate: jest.fn(),
		}),
		useFocusEffect: (callback: () => void | (() => void)) => {
			// eslint-disable-next-line react-hooks/exhaustive-deps
			React.useEffect(() => {
				callback();
			}, []);
		},
	};
});

jest.mock("expo-router", () => ({
	useRouter: () => ({
		push: jest.fn(),
		replace: jest.fn(),
	}),
	useLocalSearchParams: () => ({}),
	Stack: ({ children }: { children: unknown }) => {
		const React = require("react");
		const { View } = require("react-native");
		return React.createElement(View, null, children);
	},
}));

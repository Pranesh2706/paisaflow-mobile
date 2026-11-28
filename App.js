import { useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { NavigationContainer, DarkTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import House from "lucide-react-native/icons/house";
import ArrowLeftRight from "lucide-react-native/icons/arrow-left-right";
import ScanLine from "lucide-react-native/icons/scan-line";
import ChartNoAxesCombined from "lucide-react-native/icons/chart-no-axes-combined";
import Ellipsis from "lucide-react-native/icons/ellipsis";

import { AuthProvider, useAuth } from "./src/context/AuthContext";
import { FinanceProvider, useFinance } from "./src/context/FinanceContext";
import { Loading, Button, EmptyState } from "./src/components/ui";
import { colors } from "./src/theme";
import TriangleExclamationPoint from "lucide-react-native/icons/triangle-exclamation-point";
import { store, warmUpServer } from "./src/lib/api";
import AppLock from "./src/components/AppLock";

import LoginScreen from "./src/screens/LoginScreen";
import RegisterScreen from "./src/screens/RegisterScreen";
import HomeScreen from "./src/screens/HomeScreen";
import TransactionsScreen from "./src/screens/TransactionsScreen";
import TransactionFormScreen from "./src/screens/TransactionFormScreen";
import ScanScreen from "./src/screens/ScanScreen";
import AnalyticsScreen from "./src/screens/AnalyticsScreen";
import MoreScreen from "./src/screens/MoreScreen";
import BudgetsScreen from "./src/screens/BudgetsScreen";
import RecurringScreen from "./src/screens/RecurringScreen";
import GoalsScreen from "./src/screens/GoalsScreen";
import CategoriesScreen from "./src/screens/CategoriesScreen";
import ProfileScreen from "./src/screens/ProfileScreen";
import SettingsScreen from "./src/screens/SettingsScreen";
import AIChatScreen from "./src/screens/AIChatScreen";
import SplashScreen from "./src/screens/SplashScreen";
import OnboardingScreen from "./src/screens/OnboardingScreen";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.bg,
    card: colors.surface,
    border: colors.border,
    primary: colors.green,
    text: colors.text,
  },
};

const stackHeader = {
  headerStyle: { backgroundColor: colors.bg },
  headerTintColor: colors.text,
  headerTitleStyle: { fontWeight: "600", fontSize: 17 },
  headerShadowVisible: false,
  headerBackButtonDisplayMode: "minimal",
  contentStyle: { backgroundColor: colors.bg },
  animation: "slide_from_right",
};

function ScanTabIcon({ focused }) {
  return (
    <View
      style={{
        width: 56,
        height: 56,
        borderRadius: 19,
        backgroundColor: colors.green,
        alignItems: "center",
        justifyContent: "center",
        marginTop: -24,
        borderWidth: 4,
        borderColor: colors.bg,
        shadowColor: colors.green,
        shadowOpacity: focused ? 0.55 : 0.35,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 6 },
        elevation: 10,
      }}
    >
      <ScanLine size={24} color={colors.onGreen} strokeWidth={2.4} />
    </View>
  );
}

function Tabs() {
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.green,
        tabBarInactiveTintColor: colors.faint,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 64 + insets.bottom,
          paddingBottom: Math.max(8, insets.bottom),
          paddingTop: 8,
          elevation: 0,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "500", marginTop: 2 },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ color }) => <House size={22} color={color} />,
        }}
      />
      <Tab.Screen
        name="Transactions"
        component={TransactionsScreen}
        options={{
          tabBarLabel: "History",
          tabBarIcon: ({ color }) => <ArrowLeftRight size={22} color={color} />,
        }}
      />
      <Tab.Screen
        name="Scan"
        component={ScanScreen}
        options={{
          tabBarLabel: "Scan Bill",
          tabBarIcon: ({ focused }) => <ScanTabIcon focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Analytics"
        component={AnalyticsScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <ChartNoAxesCombined size={22} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="More"
        component={MoreScreen}
        options={{
          tabBarIcon: ({ color }) => <Ellipsis size={22} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

// Shown while the user's data loads, or if the server can't be reached.
function SignedIn() {
  const { ready, error, reload } = useFinance();
  const { logout } = useAuth();
  if (!ready) return <Loading text="Loading your money..." />;
  if (error) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.bg,
          justifyContent: "center",
          padding: 24,
        }}
      >
        <EmptyState
          icon={TriangleExclamationPoint}
          title="Couldn't load your data"
          text={error}
          action={
            <View style={{ gap: 10, width: 240 }}>
              <Button title="Try again" onPress={reload} />
              <Button title="Log out" variant="secondary" onPress={logout} />
            </View>
          }
        />
      </View>
    );
  }
  return (
    <Stack.Navigator screenOptions={stackHeader}>
      <Stack.Screen
        name="Tabs"
        component={Tabs}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="TransactionForm"
        component={TransactionFormScreen}
        options={({ route }) => ({
          title: route.params?.transaction
            ? "Edit transaction"
            : "New transaction",
          presentation: "modal",
        })}
      />
      <Stack.Screen name="Budgets" component={BudgetsScreen} />
      <Stack.Screen name="Recurring" component={RecurringScreen} />
      <Stack.Screen
        name="Goals"
        component={GoalsScreen}
        options={{ title: "Savings Goals" }}
      />
      <Stack.Screen name="Categories" component={CategoriesScreen} />
      <Stack.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: "My Profile" }}
      />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen
        name="AIChat"
        component={AIChatScreen}
        options={{ title: "PaisaFlow AI" }}
      />
    </Stack.Navigator>
  );
}

const ONBOARDED_KEY = "paisaflow_onboarded";

function Root() {
  const { user, loading } = useAuth();
  const [splashDone, setSplashDone] = useState(false);
  const [onboarded, setOnboarded] = useState(null);

  // Show the animated splash for at least 2 seconds.
  useEffect(() => {
    const t = setTimeout(() => setSplashDone(true), 3000);
    store
      .get(ONBOARDED_KEY)
      .then((v) => setOnboarded(v === "yes"))
      .catch(() => setOnboarded(true));
    return () => clearTimeout(t);
  }, []);

  if (loading || !splashDone || onboarded === null) return <SplashScreen />;
  if (!user && !onboarded) {
    return (
      <OnboardingScreen
        onDone={() => {
          store.set(ONBOARDED_KEY, "yes");
          setOnboarded(true);
        }}
      />
    );
  }
  if (!user) {
    return (
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
      </Stack.Navigator>
    );
  }
  // Logged in: ask for fingerprint / face / phone PIN before showing any money data.
  return (
    <AppLock>
      <FinanceProvider>
        <SignedIn />
      </FinanceProvider>
    </AppLock>
  );
}

export default function App() {
  // Wake the backend as soon as the app opens (free hosting sleeps when idle),
  // so it's ready by the time the splash / login screen is done.
  useEffect(() => {
    warmUpServer();
  }, []);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer theme={navTheme}>
          <StatusBar style="light" />
          <Root />
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

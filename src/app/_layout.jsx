import { Slot, Redirect, useSegments } from "expo-router";
import { AuthProvider, useAuth } from "../auth/AuthContext";
import { ActivityIndicator, View } from "react-native";

function ProtectedNavigation() {
  const { session, isRestoring } = useAuth();
  const segments = useSegments();

  if (isRestoring) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const route = segments[0];
  const isAuthRoute = route === "login" || route === "register";

  if (!route) return <Redirect href={session ? "/dashboard" : "/login"} />;
  if (!session && !isAuthRoute) return <Redirect href="/login" />;
  if (session && isAuthRoute) return <Redirect href="/dashboard" />;

  return <Slot />;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <ProtectedNavigation />
    </AuthProvider>
  );
}

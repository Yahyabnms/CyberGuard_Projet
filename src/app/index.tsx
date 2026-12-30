import { Redirect } from "expo-router";
import { useAuth } from "../auth/AuthContext";

export default function IndexScreen() {
  const { session } = useAuth();
  return <Redirect href={session ? "/dashboard" : "/login"} />;
}

import React, { lazy } from "react";
import { createNativeStackNavigator } from "../web/navigation";

import type { RootStackParamList } from "./routes";

const SubjectSelectionScreen = lazy(
  () => import("../features/learning/screens/SubjectSelectionScreen"),
);
const ChapterPathScreen = lazy(
  () => import("../features/learning/screens/ChapterPathScreen"),
);
const LessonPlayerScreen = lazy(
  () => import("../features/learning/screens/LessonPlayerScreen"),
);
const LeaderboardScreen = lazy(
  () => import("../features/leaderboard/screens/LeaderboardScreen"),
);
const ProgressScreen = lazy(
  () => import("../features/progress/screens/ProgressScreen"),
);
const DonationScreen = lazy(
  () => import("../features/donation/screens/DonationScreen"),
);
const SettingsScreen = lazy(
  () => import("../features/settings/screens/SettingsScreen"),
);
const AdultGateScreen = lazy(
  () => import("../features/parent/screens/AdultGateScreen"),
);
const ParentDashboardScreen = lazy(
  () => import("../features/parent/screens/ParentDashboardScreen"),
);
const LoginScreen = lazy(
  () => import("../features/auth/screens/LoginScreen"),
);
const RegisterScreen = lazy(
  () => import("../features/auth/screens/RegisterScreen"),
);
const ForgotPasswordScreen = lazy(
  () => import("../features/auth/screens/ForgotPasswordScreen"),
);
const AdminLoginScreen = lazy(
  () => import("../features/admin/screens/AdminLoginScreen"),
);
const AdminDashboardScreen = lazy(
  () => import("../features/admin/screens/AdminDashboardScreen"),
);
const AdminContentEditorScreen = lazy(
  () => import("../features/admin/screens/AdminContentEditorScreen"),
);
const AdminQuizEditorScreen = lazy(
  () => import("../features/admin/screens/AdminQuizEditorScreen"),
);

const Stack =
  createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Subjects"
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
        contentStyle: {
          backgroundColor: "#F4F5FB",
        },
      }}
    >
      <Stack.Screen
        name="Subjects"
        component={SubjectSelectionScreen}
      />
      <Stack.Screen
        name="ChapterPath"
        component={ChapterPathScreen}
      />
      <Stack.Screen
        name="Lesson"
        component={LessonPlayerScreen}
      />
      <Stack.Screen
        name="Leaderboard"
        component={LeaderboardScreen}
      />
      <Stack.Screen
        name="Progress"
        component={ProgressScreen}
      />
      <Stack.Screen
        name="Donation"
        component={DonationScreen}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
      />

      <Stack.Screen
        name="AdultGate"
        component={AdultGateScreen}
        options={{
          presentation: "modal",
          animation: "slide_from_bottom",
        }}
      />

      <Stack.Screen
        name="Login"
        component={LoginScreen}
      />
      <Stack.Screen
        name="Register"
        component={RegisterScreen}
      />
      <Stack.Screen
        name="ForgotPassword"
        component={ForgotPasswordScreen}
      />
      <Stack.Screen
        name="ParentDashboard"
        component={ParentDashboardScreen}
      />

      <Stack.Screen
        name="AdminLogin"
        component={AdminLoginScreen}
      />
      <Stack.Screen
        name="AdminDashboard"
        component={AdminDashboardScreen}
      />
      <Stack.Screen
        name="AdminContentEditor"
        component={AdminContentEditorScreen}
      />
      <Stack.Screen
        name="AdminQuizEditor"
        component={AdminQuizEditorScreen}
      />
    </Stack.Navigator>
  );
}

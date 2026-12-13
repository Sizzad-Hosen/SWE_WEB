import React, { lazy, Suspense } from "react";
import { NavigationContainer } from "../web/navigation";
import { createNativeStackNavigator } from "../web/navigation";
import { ActivityIndicator, View } from "../web/dom";

import { useAuth } from "../contexts/AuthContext";
import { useStudentStore } from "../features/student/store/studentStore";
import AppNavigator from "./AppNavigator";
import type { GateStackParamList } from "./gateRoutes";

const ResetPasswordScreen = lazy(
  () => import("../features/auth/screens/ResetPasswordScreen"),
);
const ParentLinkedRecoveryScreen = lazy(
  () => import("../features/student/screens/ParentLinkedRecoveryScreen"),
);
const RecoveryBackupScreen = lazy(
  () => import("../features/student/screens/RecoveryBackupScreen"),
);
const StudentRecoveryScreen = lazy(
  () => import("../features/student/screens/StudentRecoveryScreen"),
);
const StudentSetupScreen = lazy(
  () => import("../features/student/screens/StudentSetupScreen"),
);

export type { GateStackParamList } from "./gateRoutes";

const Stack = createNativeStackNavigator<GateStackParamList>();

export default function RootNavigator() {
  const student = useStudentStore((state) => state.student);
  const { recoveryUrl } = useAuth();

  const needsRecoveryBackup = Boolean(
    student?.recoveryCode &&
      !student.recoveryAcknowledged,
  );

  return (
    <Suspense
      fallback={
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ActivityIndicator size="large" color="#4F46E5" />
        </View>
      }
    >
      <NavigationContainer>
        {recoveryUrl ? (
          <Stack.Navigator
            key="password-recovery"
            screenOptions={{ headerShown: false }}
          >
            <Stack.Screen
              name="PasswordRecovery"
              component={ResetPasswordScreen}
            />
          </Stack.Navigator>
        ) : !student ? (
          <Stack.Navigator
            key="student-entry"
            initialRouteName="StudentSetup"
            screenOptions={{
              headerShown: false,
              animation: "slide_from_right",
            }}
          >
            <Stack.Screen
              name="StudentSetup"
              component={StudentSetupScreen}
            />

            <Stack.Screen
              name="ParentLinkedRecovery"
              component={ParentLinkedRecoveryScreen}
              options={{
                presentation: "modal",
                animation: "slide_from_bottom",
              }}
            />

            <Stack.Screen
              name="StudentRecovery"
              component={StudentRecoveryScreen}
              options={{
                presentation: "modal",
                animation: "slide_from_bottom",
              }}
            />
          </Stack.Navigator>
        ) : needsRecoveryBackup ? (
          <Stack.Navigator
            key="recovery-backup"
            screenOptions={{ headerShown: false }}
          >
            <Stack.Screen
              name="RecoveryBackup"
              component={RecoveryBackupScreen}
            />
          </Stack.Navigator>
        ) : (
          <Stack.Navigator
            key="main-app"
            syncUrl={false}
            screenOptions={{ headerShown: false }}
          >
            <Stack.Screen
              name="MainApp"
              component={AppNavigator}
            />
          </Stack.Navigator>
        )}
      </NavigationContainer>
    </Suspense>
  );
}

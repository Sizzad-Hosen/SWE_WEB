import { toSubjectSlug } from "./slugs";

/**
 * Frontend API contract.
 * Screens and stores call these named routes through `src/api`.
 * When EXPO_PUBLIC_API_BASE_URL is set, requests go to that REST API.
 * Otherwise the same endpoint names are fulfilled by the Supabase adapters.
 */

export const API_ENDPOINTS = {
  auth: {
    parentLogin: "/api/v1/auth/parent/login",
    parentRegister: "/api/v1/auth/parent/register",
    parentLogout: "/api/v1/auth/parent/logout",
    parentMe: "/api/v1/auth/parent/me",
    parentForgotPassword: "/api/v1/auth/parent/forgot-password",
    parentResetPassword: "/api/v1/auth/parent/reset-password",
    parentRecoverySession: "/api/v1/auth/parent/recovery-session",
  },
  student: {
    create: "/api/v1/students",
    me: "/api/v1/students/me",
    restore: "/api/v1/students/restore",
    profile: "/api/v1/students/me/profile",
    recoveryProgress: "/api/v1/students/me/recovery-progress",
    parentLink: "/api/v1/students/me/parent-link",
    pendingParentLink: "/api/v1/students/me/parent-link/pending",
    respondParentLink: "/api/v1/students/me/parent-link/respond",
    signOut: "/api/v1/students/me/sign-out",
  },
  curriculum: {
    chapters: (classId: number | string, subjectId: string) =>
      `/api/v1/classes/${classId}/subjects/${toSubjectSlug(subjectId)}/chapters`,
    lesson: (classId: number | string, subjectId: string, lessonId: string) =>
      `/api/v1/classes/${classId}/subjects/${toSubjectSlug(subjectId)}/lessons/${encodeURIComponent(lessonId)}`,
    chapter: (chapterId: string) =>
      `/api/v1/lessons/${encodeURIComponent(chapterId)}`,
  },
  progress: {
    me: "/api/v1/progress/me",
    sync: "/api/v1/progress/sync",
    chapterComplete: "/api/v1/progress/chapters/complete",
  },
  leaderboard: {
    classRanking: "/api/v1/leaderboard",
  },
  donation: {
    mine: "/api/v1/donations/me",
    create: "/api/v1/donations",
  },
  parent: {
    children: "/api/v1/parent/children",
    linkRequests: "/api/v1/parent/link-requests",
    requestLink: "/api/v1/parent/link-requests",
    recoverChild: "/api/v1/parent/children/recover",
  },
  admin: {
    login: "/api/v1/admin/login",
    me: "/api/v1/admin/me",
    logout: "/api/v1/admin/logout",
    chapters: "/api/v1/admin/chapters",
    chapter: (chapterId: string) => `/api/v1/admin/chapters/${chapterId}`,
    chapterStatus: (chapterId: string) =>
      `/api/v1/admin/chapters/${chapterId}/status`,
    activities: (chapterId: string) =>
      `/api/v1/admin/chapters/${chapterId}/activities`,
    activity: (activityId: string) => `/api/v1/admin/activities/${activityId}`,
    activityStatus: (activityId: string) =>
      `/api/v1/admin/activities/${activityId}/status`,
    quizzes: (chapterId: string) =>
      `/api/v1/admin/chapters/${chapterId}/quizzes`,
    quiz: (questionId: string) => `/api/v1/admin/quizzes/${questionId}`,
    quizStatus: (questionId: string) =>
      `/api/v1/admin/quizzes/${questionId}/status`,
  },
} as const;

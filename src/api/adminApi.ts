import { API_ENDPOINTS } from "./endpoints";
import { callEndpoint } from "./client";
import {
  adminService,
  type AdminActivity,
  type AdminActivityInput,
  type AdminChapter,
  type AdminChapterInput,
  type AdminQuizQuestion,
  type AdminQuizQuestionInput,
  type AdminUser,
} from "../features/admin/services/adminService";
import type { PublicationStatus } from "../features/learning/types/supabaseCurriculum";

export const adminApi = {
  endpoints: API_ENDPOINTS.admin,

  async login(email: string, password: string) {
    return callEndpoint<AdminUser>(
      API_ENDPOINTS.admin.login,
      () => adminService.login(email, password),
      { method: "POST", body: { email, password }, auth: false },
    );
  },

  async getCurrentAdmin() {
    return callEndpoint<AdminUser | null>(
      API_ENDPOINTS.admin.me,
      () => adminService.getCurrentAdmin(),
      { method: "GET" },
    );
  },

  async logout() {
    return callEndpoint(
      API_ENDPOINTS.admin.logout,
      () => adminService.logout(),
      { method: "POST" },
    );
  },

  async listChapters() {
    return callEndpoint<AdminChapter[]>(
      API_ENDPOINTS.admin.chapters,
      () => adminService.listChapters(),
      { method: "GET" },
    );
  },

  async saveChapter(input: AdminChapterInput) {
    return callEndpoint(
      input.id
        ? API_ENDPOINTS.admin.chapter(input.id)
        : API_ENDPOINTS.admin.chapters,
      () => adminService.saveChapter(input),
      { method: input.id ? "PUT" : "POST", body: input },
    );
  },

  async setChapterStatus(chapterId: string, status: PublicationStatus) {
    return callEndpoint(
      API_ENDPOINTS.admin.chapterStatus(chapterId),
      () => adminService.setChapterStatus(chapterId, status),
      { method: "PATCH", body: { status } },
    );
  },

  async listActivities(chapterId: string) {
    return callEndpoint<AdminActivity[]>(
      API_ENDPOINTS.admin.activities(chapterId),
      () => adminService.listActivities(chapterId),
      { method: "GET" },
    );
  },

  async saveActivity(input: AdminActivityInput) {
    return callEndpoint(
      input.id
        ? API_ENDPOINTS.admin.activity(input.id)
        : API_ENDPOINTS.admin.activities(input.chapterId),
      () => adminService.saveActivity(input),
      { method: input.id ? "PUT" : "POST", body: input },
    );
  },

  async setActivityStatus(activityId: string, status: PublicationStatus) {
    return callEndpoint(
      API_ENDPOINTS.admin.activityStatus(activityId),
      () => adminService.setActivityStatus(activityId, status),
      { method: "PATCH", body: { status } },
    );
  },

  async deleteActivity(activityId: string) {
    return callEndpoint(
      API_ENDPOINTS.admin.activity(activityId),
      () => adminService.deleteActivity(activityId),
      { method: "DELETE" },
    );
  },

  async listQuizQuestions(chapterId: string) {
    return callEndpoint<AdminQuizQuestion[]>(
      API_ENDPOINTS.admin.quizzes(chapterId),
      () => adminService.listQuizQuestions(chapterId),
      { method: "GET" },
    );
  },

  async saveQuizQuestion(input: AdminQuizQuestionInput) {
    return callEndpoint(
      input.id
        ? API_ENDPOINTS.admin.quiz(input.id)
        : API_ENDPOINTS.admin.quizzes(input.chapterId),
      () => adminService.saveQuizQuestion(input),
      { method: input.id ? "PUT" : "POST", body: input },
    );
  },

  async setQuizQuestionStatus(questionId: string, status: PublicationStatus) {
    return callEndpoint(
      API_ENDPOINTS.admin.quizStatus(questionId),
      () => adminService.setQuizQuestionStatus(questionId, status),
      { method: "PATCH", body: { status } },
    );
  },

  async deleteQuizQuestion(questionId: string) {
    return callEndpoint(
      API_ENDPOINTS.admin.quiz(questionId),
      () => adminService.deleteQuizQuestion(questionId),
      { method: "DELETE" },
    );
  },

  async hasPublishedQuizQuestions(
    chapterId: string,
    activityId?: string | null,
  ) {
    return adminService.hasPublishedQuizQuestions(chapterId, activityId);
  },
};

export type {
  AdminActivity,
  AdminActivityInput,
  AdminChapter,
  AdminChapterInput,
  AdminQuizOption,
  AdminQuizQuestion,
  AdminQuizQuestionInput,
  AdminRole,
  AdminUser,
} from "../features/admin/services/adminService";

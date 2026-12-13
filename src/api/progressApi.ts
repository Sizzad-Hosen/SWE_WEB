import { API_ENDPOINTS } from "./endpoints";
import { callEndpoint } from "./client";
import { progressService as cloudProgressService } from "../features/learning/services/progressService";
import { progressService as restProgressService } from "../features/gamification/services/progressService";

export const progressApi = {
  endpoints: API_ENDPOINTS.progress,

  async completeChapter(studentId: string, chapterId: string) {
    return callEndpoint(
      API_ENDPOINTS.progress.chapterComplete,
      () => cloudProgressService.completeChapter(studentId, chapterId),
      { method: "POST", body: { studentId, chapterId } },
    );
  },

  async syncProgressToBackend() {
    return restProgressService.syncProgressToBackend();
  },

  async downloadProgressFromBackend() {
    return restProgressService.downloadProgressFromBackend();
  },
};

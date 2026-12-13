import { API_ENDPOINTS } from "./endpoints";
import { callEndpoint } from "./client";
import {
  getCurriculumChapter,
  getPublishedChapters,
  type ChapterListItem,
} from "../features/learning/services/curriculumService";
import { getChapter } from "../features/learning/data/curriculum";
import { inferClassSubjectFromChapterId } from "./slugs";
import type { SupabaseCurriculumChapter } from "../features/learning/types/supabaseCurriculum";

type ChapterRequestOptions = {
  includeDrafts?: boolean;
  classId?: number;
  subjectId?: string;
};

export const curriculumApi = {
  endpoints: API_ENDPOINTS.curriculum,

  async getPublishedChapters(classLevel: number, subjectId: string) {
    return callEndpoint<ChapterListItem[]>(
      API_ENDPOINTS.curriculum.chapters(classLevel, subjectId),
      () => getPublishedChapters(classLevel, subjectId),
      { method: "GET", auth: false },
    );
  },

  async getCurriculumChapter(
    chapterId: string,
    options: ChapterRequestOptions = {},
  ) {
    const local = getChapter(chapterId);
    const inferred = inferClassSubjectFromChapterId(chapterId);
    const classId = options.classId ?? local?.classId ?? inferred?.classId;
    const subjectId = options.subjectId ?? local?.subject.id ?? inferred?.subjectId;
    const route =
      classId && subjectId
        ? API_ENDPOINTS.curriculum.lesson(classId, subjectId, chapterId)
        : API_ENDPOINTS.curriculum.chapter(chapterId);

    return callEndpoint<SupabaseCurriculumChapter | null>(
      route,
      () => getCurriculumChapter(chapterId, options),
      {
        method: "GET",
        auth: false,
        query: { includeDrafts: options.includeDrafts },
      },
    );
  },
};

export type { ChapterListItem };

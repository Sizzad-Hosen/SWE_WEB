const SUBJECT_TO_SLUG: Record<string, string> = {
  bangla: "ban",
  english: "eng",
  math: "math",
  mathematics: "math",
};

const SLUG_TO_SUBJECT: Record<string, string> = {
  ban: "bangla",
  bangla: "bangla",
  eng: "english",
  english: "english",
  math: "math",
  mathematics: "math",
};

export function toSubjectSlug(subjectId: string): string {
  const key = subjectId.trim().toLowerCase();
  return SUBJECT_TO_SLUG[key] ?? key;
}

export function subjectIdFromSlug(slug: string): string | null {
  const key = slug.trim().toLowerCase();
  return SLUG_TO_SUBJECT[key] ?? null;
}

export function classSlug(classId: number): string {
  return `class${classId}`;
}

export function classIdFromSlug(slug: string): number | null {
  const match = /^class([1-9]\d*)$/i.exec(slug.trim());
  if (!match) return null;
  const classId = Number(match[1]);
  return Number.isInteger(classId) ? classId : null;
}

export function inferClassSubjectFromChapterId(chapterId: string): {
  classId: number;
  subjectId: string;
} | null {
  const match = /^c(\d+)-(bangla|english|math|mathematics)\b/i.exec(chapterId);
  if (!match) return null;
  const subjectId = subjectIdFromSlug(match[2]);
  if (!subjectId) return null;
  return { classId: Number(match[1]), subjectId };
}

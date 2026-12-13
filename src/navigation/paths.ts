import {
  classIdFromSlug,
  classSlug,
  inferClassSubjectFromChapterId,
  subjectIdFromSlug,
  toSubjectSlug,
} from "../api/slugs";
import { getChapter } from "../features/learning/data/curriculum";
import { useStudentStore } from "../features/student/store/studentStore";

export type RouteEntry = { name: string; params?: any };

const LESSON_SEGMENTS = new Set(["lesson", "lession"]);

export function hasRecoveryHash(hash = window.location.hash): boolean {
  const value = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!value) return false;
  const params = new URLSearchParams(value);
  return Boolean(
    params.get("access_token") ||
      params.get("refresh_token") ||
      params.get("type") === "recovery" ||
      params.get("error_description"),
  );
}

export function currentClassId(params?: { classId?: number }): number {
  if (params?.classId && Number.isInteger(params.classId)) {
    return params.classId;
  }
  return useStudentStore.getState().student?.classLevel ?? 1;
}

function lessonLocation(chapterId: string, params?: { classId?: number; subjectId?: string }) {
  const local = getChapter(chapterId);
  const inferred = inferClassSubjectFromChapterId(chapterId);
  const classId =
    params?.classId ??
    local?.classId ??
    inferred?.classId ??
    currentClassId();
  const subjectId =
    params?.subjectId ??
    local?.subject.id ??
    inferred?.subjectId ??
    "bangla";
  return {
    classId,
    subjectId,
    slug: toSubjectSlug(subjectId),
  };
}

export function pathForRoute(route: RouteEntry): string {
  const params = route.params ?? {};

  switch (route.name) {
    case "StudentSetup":
    case "MainApp":
      return "/";
    case "StudentRecovery":
      return "/recovery";
    case "ParentLinkedRecovery":
      return "/recovery/parent";
    case "RecoveryBackup":
      return "/backup";
    case "PasswordRecovery":
      return "/reset-password";
    case "Subjects":
      return `/${classSlug(currentClassId(params))}`;
    case "ChapterPath": {
      const classId = currentClassId(params);
      const slug = toSubjectSlug(String(params.subjectId ?? "bangla"));
      return `/${classSlug(classId)}/${slug}`;
    }
    case "Lesson": {
      const chapterId = String(params.chapterId ?? "");
      const location = lessonLocation(chapterId, params);
      return `/${classSlug(location.classId)}/${location.slug}/lesson/${encodeURIComponent(chapterId)}`;
    }
    case "Progress":
      return "/progress";
    case "Leaderboard":
      return "/ranks";
    case "Donation":
      return "/support";
    case "Settings":
      return "/settings";
    case "AdultGate":
      return params.destination === "admin" ? "/admin" : "/parent";
    case "Login":
      return "/login";
    case "Register":
      return "/register";
    case "ForgotPassword":
      return "/forgot-password";
    case "ParentDashboard":
      return "/parent/dashboard";
    case "AdminLogin":
      return "/admin/login";
    case "AdminDashboard":
      return "/admin/studio";
    case "AdminContentEditor":
      return `/admin/studio/chapters/${encodeURIComponent(String(params.chapterId ?? ""))}`;
    case "AdminQuizEditor":
      return `/admin/studio/quizzes/${encodeURIComponent(String(params.chapterId ?? ""))}`;
    default:
      return "/";
  }
}

function homeRoute(names: string[]): RouteEntry {
  if (names.includes("StudentSetup")) return { name: "StudentSetup" };
  if (names.includes("PasswordRecovery")) return { name: "PasswordRecovery" };
  if (names.includes("RecoveryBackup")) return { name: "RecoveryBackup" };
  if (names.includes("Subjects")) {
    return { name: "Subjects", params: { classId: currentClassId() } };
  }
  return { name: names[0] };
}

export function routeFromPath(pathname: string, names: string[]): RouteEntry | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  const parts = path.split("/").filter(Boolean).map((part) => decodeURIComponent(part));

  if (path === "/") {
    return homeRoute(names);
  }

  if (path === "/recovery" && names.includes("StudentRecovery")) {
    return { name: "StudentRecovery" };
  }
  if (path === "/recovery/parent" && names.includes("ParentLinkedRecovery")) {
    return { name: "ParentLinkedRecovery" };
  }
  if (path === "/backup" && names.includes("RecoveryBackup")) {
    return { name: "RecoveryBackup" };
  }
  if (path === "/reset-password" && names.includes("PasswordRecovery")) {
    return { name: "PasswordRecovery" };
  }

  const classId = parts[0] ? classIdFromSlug(parts[0]) : null;
  if (classId && names.includes("Subjects")) {
    if (parts.length === 1) {
      return { name: "Subjects", params: { classId } };
    }
    const subjectId = parts[1] ? subjectIdFromSlug(parts[1]) : null;
    if (subjectId && parts.length === 2 && names.includes("ChapterPath")) {
      return { name: "ChapterPath", params: { classId, subjectId } };
    }
    if (
      subjectId &&
      parts.length >= 4 &&
      LESSON_SEGMENTS.has(parts[2].toLowerCase()) &&
      names.includes("Lesson")
    ) {
      return {
        name: "Lesson",
        params: {
          chapterId: parts.slice(3).join("/"),
          classId,
          subjectId,
        },
      };
    }
  }

  const simple: Record<string, RouteEntry> = {
    "/progress": { name: "Progress" },
    "/ranks": { name: "Leaderboard" },
    "/support": { name: "Donation" },
    "/settings": { name: "Settings" },
    "/parent": { name: "AdultGate", params: { destination: "parent" } },
    "/admin": { name: "AdultGate", params: { destination: "admin" } },
    "/login": { name: "Login" },
    "/register": { name: "Register" },
    "/forgot-password": { name: "ForgotPassword" },
    "/parent/dashboard": { name: "ParentDashboard" },
    "/admin/login": { name: "AdminLogin" },
    "/admin/studio": { name: "AdminDashboard" },
  };

  const matched = simple[path];
  if (matched && names.includes(matched.name)) return matched;

  if (parts[0] === "admin" && parts[1] === "studio" && parts[2] === "chapters" && parts[3]) {
    if (names.includes("AdminContentEditor")) {
      return {
        name: "AdminContentEditor",
        params: { chapterId: parts[3], chapterTitle: parts[3] },
      };
    }
  }

  if (parts[0] === "admin" && parts[1] === "studio" && parts[2] === "quizzes" && parts[3]) {
    if (names.includes("AdminQuizEditor")) {
      return {
        name: "AdminQuizEditor",
        params: { chapterId: parts[3], chapterTitle: parts[3] },
      };
    }
  }

  return null;
}

export function stackFromPath(pathname: string, names: string[], initial: string): RouteEntry[] {
  const route = routeFromPath(pathname, names) ?? { name: initial };
  if (!names.includes(route.name)) {
    return [{ name: initial }];
  }

  if (route.name === "Lesson" && names.includes("ChapterPath") && names.includes("Subjects")) {
    const classId = currentClassId(route.params);
    const subjectId = String(route.params?.subjectId ?? "bangla");
    return [
      { name: "Subjects", params: { classId } },
      { name: "ChapterPath", params: { classId, subjectId } },
      route,
    ];
  }

  if (route.name === "ChapterPath" && names.includes("Subjects")) {
    return [
      { name: "Subjects", params: { classId: currentClassId(route.params) } },
      route,
    ];
  }

  if (
    route.name !== "Subjects" &&
    route.name !== "StudentSetup" &&
    route.name !== "PasswordRecovery" &&
    route.name !== "RecoveryBackup" &&
    names.includes("Subjects")
  ) {
    return [{ name: "Subjects", params: { classId: currentClassId() } }, route];
  }

  if (
    (route.name === "StudentRecovery" || route.name === "ParentLinkedRecovery") &&
    names.includes("StudentSetup")
  ) {
    return [{ name: "StudentSetup" }, route];
  }

  return [route];
}

export function normalizeLegacyHash() {
  if (typeof window === "undefined" || hasRecoveryHash()) return;

  const hash = window.location.hash;
  if (!hash.startsWith("#/")) return;

  const legacy = hash.slice(2).split("?")[0].replace(/\/+$/, "").toLowerCase();
  const map: Record<string, string> = {
    subjects: `/${classSlug(currentClassId())}`,
    mainapp: `/${classSlug(currentClassId())}`,
    chapterpath: `/${classSlug(currentClassId())}`,
    lesson: `/${classSlug(currentClassId())}`,
    progress: "/progress",
    leaderboard: "/ranks",
    donation: "/support",
    settings: "/settings",
    adultgate: "/parent",
    login: "/login",
    register: "/register",
    forgotpassword: "/forgot-password",
    parentdashboard: "/parent/dashboard",
    adminlogin: "/admin/login",
    admindashboard: "/admin/studio",
    studentsetup: "/",
    studentrecovery: "/recovery",
    parentlinkedrecovery: "/recovery/parent",
    recoverybackup: "/backup",
    passwordrecovery: "/reset-password",
  };

  const next = map[legacy] ?? "/";
  window.history.replaceState({ nctb: true }, "", next);
}

export function writeRoute(route: RouteEntry, mode: "push" | "replace") {
  if (typeof window === "undefined" || hasRecoveryHash()) return;
  const path = pathForRoute(route);
  const state = { nctb: true, name: route.name, params: route.params ?? null };
  if (mode === "push") {
    window.history.pushState(state, "", path);
  } else {
    window.history.replaceState(state, "", path);
  }
}

export function seedHistory(stack: RouteEntry[], names: string[]) {
  if (typeof window === "undefined" || hasRecoveryHash() || stack.length === 0) return;

  const current = window.location.pathname.replace(/\/+$/, "") || "/";
  if (current !== "/" && !routeFromPath(current, names)) {
    return;
  }

  const paths = stack.map((route) => pathForRoute(route));
  const target = paths[paths.length - 1].replace(/\/+$/, "") || "/";
  if (window.history.state?.nctb && current === target) {
    return;
  }

  window.history.replaceState(
    { nctb: true, name: stack[0].name, params: stack[0].params ?? null },
    "",
    paths[0],
  );
  for (let index = 1; index < stack.length; index += 1) {
    window.history.pushState(
      { nctb: true, name: stack[index].name, params: stack[index].params ?? null },
      "",
      paths[index],
    );
  }
}

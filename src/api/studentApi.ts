import { API_ENDPOINTS } from "./endpoints";
import { callEndpoint } from "./client";
import {
  studentService,
  type RecoveryProgressSnapshot,
  type StudentRow,
} from "../features/student/services/studentService";

export const studentApi = {
  endpoints: API_ENDPOINTS.student,

  async ensureSession() {
    return studentService.ensureSession();
  },

  async createStudent(classLevel: number, nickname = "তুমি") {
    return callEndpoint<StudentRow>(
      API_ENDPOINTS.student.create,
      () => studentService.createStudent(classLevel, nickname),
      { method: "POST", body: { classLevel, nickname } },
    );
  },

  async restoreStudent(studentCode: string, recoveryCode: string) {
    return callEndpoint(
      API_ENDPOINTS.student.restore,
      () => studentService.restoreStudent(studentCode, recoveryCode),
      { method: "POST", body: { studentCode, recoveryCode }, auth: false },
    );
  },

  async getStudent(studentId: string) {
    return callEndpoint(
      API_ENDPOINTS.student.me,
      () => studentService.getStudent(studentId),
      { method: "GET", query: { studentId } },
    );
  },

  async getRecoveryProgress(studentId: string, classLevel: number) {
    return callEndpoint<RecoveryProgressSnapshot>(
      API_ENDPOINTS.student.recoveryProgress,
      () => studentService.getRecoveryProgress(studentId, classLevel),
      { method: "GET", query: { studentId, classLevel } },
    );
  },

  async findChildDeviceStudent(userId: string) {
    return studentService.findChildDeviceStudent(userId);
  },

  async hasParentLink(studentId: string) {
    return callEndpoint<boolean>(
      API_ENDPOINTS.student.parentLink,
      () => studentService.hasParentLink(studentId),
      { method: "GET", query: { studentId } },
    );
  },

  async getPendingParentLinkRequest(studentId: string) {
    return callEndpoint(
      API_ENDPOINTS.student.pendingParentLink,
      () => studentService.getPendingParentLinkRequest(studentId),
      { method: "GET", query: { studentId } },
    );
  },

  async respondToParentLink(requestId: string, accept: boolean) {
    return callEndpoint(
      API_ENDPOINTS.student.respondParentLink,
      () => studentService.respondToParentLink(requestId, accept),
      { method: "POST", body: { requestId, accept } },
    );
  },

  subscribeToParentLinkRequests(
    studentId: string,
    onChange: () => void,
  ) {
    return studentService.subscribeToParentLinkRequests(studentId, onChange);
  },

  async signOutChild() {
    return callEndpoint(
      API_ENDPOINTS.student.signOut,
      () => studentService.signOutChild(),
      { method: "POST" },
    );
  },

  async updateProfile(
    studentId: string,
    updates: {
      display_name?: string;
      avatar_key?: string;
      class_level?: number;
    },
  ) {
    return callEndpoint(
      API_ENDPOINTS.student.profile,
      () => studentService.updateProfile(studentId, updates),
      { method: "PATCH", body: { studentId, ...updates } },
    );
  },
};

export type {
  PendingParentLinkRequest,
  RecoveryCompletedChapter,
  RecoveryProgressSnapshot,
  StudentRow,
} from "../features/student/services/studentService";

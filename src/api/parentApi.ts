import { API_ENDPOINTS } from "./endpoints";
import { callEndpoint } from "./client";
import {
  parentService,
  type ParentChild,
  type ParentLinkRequest,
} from "../features/parent/services/parentService";

export const parentApi = {
  endpoints: API_ENDPOINTS.parent,

  async requestLink(studentCode: string, childName: string) {
    return callEndpoint<string>(
      API_ENDPOINTS.parent.requestLink,
      () => parentService.requestLink(studentCode, childName),
      { method: "POST", body: { studentCode, childName } },
    );
  },

  async getChildren() {
    return callEndpoint<ParentChild[]>(
      API_ENDPOINTS.parent.children,
      () => parentService.getChildren(),
      { method: "GET" },
    );
  },

  async recoverLinkedChild(studentId: string, newChildUserId: string) {
    return callEndpoint(
      API_ENDPOINTS.parent.recoverChild,
      () => parentService.recoverLinkedChild(studentId, newChildUserId),
      { method: "POST", body: { studentId, newChildUserId } },
    );
  },

  async getLinkRequests() {
    return callEndpoint<ParentLinkRequest[]>(
      API_ENDPOINTS.parent.linkRequests,
      () => parentService.getLinkRequests(),
      { method: "GET" },
    );
  },

  async subscribeToLinkChanges(onChange: () => void) {
    return parentService.subscribeToLinkChanges(onChange);
  },
};

export type { ParentChild, ParentLinkRequest, SubjectProgress } from "../features/parent/services/parentService";

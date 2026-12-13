import { API_ENDPOINTS } from "./endpoints";
import { callEndpoint } from "./client";
import {
  leaderboardService,
  type LeaderboardProfile,
  type LeaderboardResult,
} from "../features/leaderboard/services/leaderboardService";

export const leaderboardApi = {
  endpoints: API_ENDPOINTS.leaderboard,

  async getTopLeaderboard(limit = 30) {
    return callEndpoint<LeaderboardResult>(
      API_ENDPOINTS.leaderboard.classRanking,
      () => leaderboardService.getTopLeaderboard(limit),
      { method: "GET", query: { limit } },
    );
  },

  subscribeToLeaderboard(onChange: () => void) {
    return leaderboardService.subscribeToLeaderboard(onChange);
  },
};

export type { LeaderboardProfile, LeaderboardResult };

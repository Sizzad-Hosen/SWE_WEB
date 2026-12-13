import { useCallback, useEffect, useState } from 'react';
import {
  leaderboardApi as leaderboardService,
  type LeaderboardProfile,
  type LeaderboardResult,
} from '../../../api/leaderboardApi';

export function useLeaderboard() {
  const [users, setUsers] = useState<LeaderboardProfile[]>([]);
  const [mode, setMode] = useState<LeaderboardResult['mode']>('student_and_family_db');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLeaderboard = useCallback(async () => {
    setError(null);

    try {
      const result = await leaderboardService.getTopLeaderboard(30);
      setUsers(result.entries);
      setMode(result.mode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load leaderboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLeaderboard();

    const unsubscribe = leaderboardService.subscribeToLeaderboard(() => {
      void loadLeaderboard();
    });

    return unsubscribe;
  }, [loadLeaderboard]);

  return {
    users,
    mode,
    loading,
    error,
    reload: loadLeaderboard,
  };
}

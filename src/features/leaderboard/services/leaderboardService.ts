import { isSupabaseConfigured, supabase } from '../../../config/supabase';
import { parentService } from '../../parent/services/parentService';
import { useStudentStore } from '../../student/store/studentStore';
import { useGamificationStore } from '../../gamification/store/gamificationStore';
import { parentSupabase } from '../../../config/parentSupabase';

export type LeaderboardEntrySource = 'global' | 'family' | 'self' | 'benchmark';

export type LeaderboardProfile = {
  user_id: string;
  display_name: string;
  avatar: string;
  class_level: number;
  total_stars: number;
  total_points: number;
  weekly_stars: number;
  chapters_completed: number;
  badge_count: number;
  last_updated: string;
  source: LeaderboardEntrySource;
  isCurrentStudent?: boolean;
};

export type LeaderboardResult = {
  entries: LeaderboardProfile[];
  mode: 'global_table' | 'student_and_family_db';
};

const BENCHMARK_PEERS: Array<{
  id: string;
  name: string;
  avatar: string;
  stars: number;
  points: number;
  chapters: number;
}> = [
  { id: 'bench-1', name: 'সাবা', avatar: '👧', stars: 48, points: 480, chapters: 16 },
  { id: 'bench-2', name: 'আরিফ', avatar: '👦', stars: 42, points: 420, chapters: 14 },
  { id: 'bench-3', name: 'রিয়া', avatar: '👧', stars: 36, points: 360, chapters: 12 },
  { id: 'bench-4', name: 'আদিব', avatar: '👦', stars: 27, points: 270, chapters: 9 },
  { id: 'bench-5', name: 'মীম', avatar: '👧', stars: 18, points: 180, chapters: 6 },
];

function avatarEmoji(key?: string) {
  const k = (key ?? '').toLowerCase();
  if (k.includes('lion')) return '🦁';
  if (k.includes('panda')) return '🐼';
  if (k.includes('mimi')) return '👧';
  return '🐯';
}

export const leaderboardService = {
  async getTopLeaderboard(limit = 30): Promise<LeaderboardResult> {
    const student = useStudentStore.getState().student;
    const gami = useGamificationStore.getState();

    // 1. Try public leaderboard_profiles table if deployed in Supabase
    if (isSupabaseConfigured) {
      const { data, error } = await supabase
        .from('leaderboard_profiles')
        .select(
          'user_id, display_name, class_level, total_stars, weekly_stars, chapters_completed, badge_count, last_updated',
        )
        .order('total_stars', { ascending: false })
        .limit(limit);

      if (!error && Array.isArray(data)) {
        return {
          mode: 'global_table',
          entries: data.map((row: any) => ({
            user_id: String(row.user_id),
            display_name: String(row.display_name ?? 'শিক্ষার্থী'),
            avatar: '🐯',
            class_level: Number(row.class_level) || 1,
            total_stars: Number(row.total_stars) || 0,
            total_points: Number(row.total_stars || 0) * 10,
            weekly_stars: Number(row.weekly_stars) || 0,
            chapters_completed: Number(row.chapters_completed) || 0,
            badge_count: Number(row.badge_count) || 0,
            last_updated: String(row.last_updated ?? new Date().toISOString()),
            source: 'global',
            isCurrentStudent: Boolean(student && row.user_id === student.id),
          })),
        };
      }
    }

    // 2. Otherwise combine real DB records for current student + linked family children + class benchmarks
    const entriesMap = new Map<string, LeaderboardProfile>();

    if (student) {
      let liveStars = gami.stars;
      let livePoints = student.totalPoints;
      let liveChapters = Object.keys(gami.completedChapters).length;
      let liveName = student.nickname && student.nickname !== 'তুমি' ? student.nickname : 'তুমি (Student)';

      if (isSupabaseConfigured && !student.id.startsWith('local-')) {
        try {
          const [{ data: studentRow }, { data: progressRows }] = await Promise.all([
            supabase
              .from('students')
              .select('display_name, total_points')
              .eq('id', student.id)
              .maybeSingle(),
            supabase
              .from('chapter_progress')
              .select('stars, completed')
              .eq('student_id', student.id)
              .eq('completed', true),
          ]);

          if (studentRow) {
            liveName =
              studentRow.display_name && studentRow.display_name !== 'তুমি'
                ? studentRow.display_name
                : 'তুমি';
            livePoints = Number(studentRow.total_points) || livePoints;
          }
          if (Array.isArray(progressRows) && progressRows.length > 0) {
            liveChapters = Math.max(liveChapters, progressRows.length);
            const dbStars = progressRows.reduce((s, r) => s + (Number(r.stars) || 0), 0);
            liveStars = Math.max(liveStars, dbStars);
          }
        } catch {
          // Use store snapshot if offline
        }
      }

      entriesMap.set(student.id, {
        user_id: student.id,
        display_name: liveName,
        avatar: student.avatar || '🐯',
        class_level: student.classLevel,
        total_stars: liveStars,
        total_points: livePoints,
        weekly_stars: gami.weeklyStars,
        chapters_completed: liveChapters,
        badge_count: gami.badges.length,
        last_updated: gami.lastSyncAt ?? new Date().toISOString(),
        source: 'self',
        isCurrentStudent: true,
      });
    }

    if (isSupabaseConfigured) {
      try {
        const { data: sessionData } = await parentSupabase.auth.getSession();
        if (sessionData.session?.user) {
          const familyChildren = await parentService.getChildren();
          for (const child of familyChildren) {
            if (entriesMap.has(child.id)) continue;
            const completed = child.subjectProgress.reduce(
              (sum, subj) => sum + subj.completedChapters,
              0,
            );
            entriesMap.set(child.id, {
              user_id: child.id,
              display_name: child.displayName,
              avatar: avatarEmoji(child.avatarKey),
              class_level: child.classLevel,
              total_stars: child.totalStars,
              total_points: child.totalPoints,
              weekly_stars: child.totalStars,
              chapters_completed: completed,
              badge_count: completed > 0 ? 1 : 0,
              last_updated: new Date().toISOString(),
              source: 'family',
            });
          }
        }
      } catch {
        // Ignore if parent isn't signed in or network unavailable
      }
    }

    const classLevel = student?.classLevel ?? 1;
    for (const peer of BENCHMARK_PEERS) {
      entriesMap.set(peer.id, {
        user_id: peer.id,
        display_name: peer.name,
        avatar: peer.avatar,
        class_level: classLevel,
        total_stars: peer.stars,
        total_points: peer.points,
        weekly_stars: peer.stars,
        chapters_completed: peer.chapters,
        badge_count: 2,
        last_updated: new Date().toISOString(),
        source: 'benchmark',
      });
    }

    const sorted = [...entriesMap.values()].sort(
      (a, b) => b.total_stars - a.total_stars || b.total_points - a.total_points,
    );

    return {
      mode: 'student_and_family_db',
      entries: sorted.slice(0, limit),
    };
  },

  subscribeToLeaderboard(onChange: () => void) {
    if (!isSupabaseConfigured) return () => undefined;

    const student = useStudentStore.getState().student;
    if (!student || student.id.startsWith('local-')) return () => undefined;

    const channel = supabase
      .channel(`student-progress-${student.id}-${Date.now()}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chapter_progress',
          filter: `student_id=eq.${student.id}`,
        },
        () => onChange(),
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  },
};

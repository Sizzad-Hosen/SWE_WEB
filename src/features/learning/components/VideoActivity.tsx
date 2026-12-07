import React, { useState } from 'react';
import { useEventListener } from '../../../web/expo';
import { Pressable, StyleSheet, Text, View } from '../../../web/dom';
import { VideoView, useVideoPlayer } from '../../../web/video';

import { colors } from '../../../theme/theme';

type VideoActivityProps = {
  title: string;
  url: string;
  completed: boolean;
  onComplete: () => void;
};

export function VideoActivity({
  title,
  url,
  completed,
  onComplete,
}: VideoActivityProps) {
  const [watchedToEnd, setWatchedToEnd] = useState(completed);
  const [videoError, setVideoError] = useState(false);

  const player = useVideoPlayer(url, (instance) => {
    instance.loop = false;
  });

  useEventListener(player, 'playToEnd', () => {
    setWatchedToEnd(true);
    onComplete();
  });

  useEventListener(player, 'statusChange', (payload: any) => {
    if (payload?.status === 'error') {
      setVideoError(true);
    }
  });

  const markWatched = () => {
    setWatchedToEnd(true);
    onComplete();
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>

      <VideoView
        style={styles.video}
        player={player}
        nativeControls
        fullscreenOptions={{ enable: true }}
        contentFit="contain"
      />

      {player.isEmbedded || videoError ? (
        <Pressable
          onPress={markWatched}
          style={[styles.completeBtn, watchedToEnd && styles.completedBtn]}
        >
          <Text style={styles.completeBtnText}>
            {watchedToEnd ? '✓ ভিডিও দেখা সম্পন্ন হয়েছে' : 'ভিডিও দেখা শেষ করেছি ✓'}
          </Text>
        </Pressable>
      ) : null}

      <Text style={watchedToEnd ? styles.completedText : styles.help}>
        {watchedToEnd
          ? '✓ ভিডিওটি সম্পূর্ণ দেখা হয়েছে। এখন পরের শেখার কাজে যাও।'
          : player.isEmbedded
            ? 'ভিডিওটি দেখে উপরের “ভিডিও দেখা শেষ করেছি” বাটনে চাপ দাও।'
            : 'ভিডিওটি শেষ পর্যন্ত দেখলে পরের শেখার কাজ খুলবে।'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 14,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.ink,
    textAlign: 'center',
  },
  video: {
    width: '100%',
    minHeight: 240,
    borderRadius: 18,
    backgroundColor: '#0f172a',
  },
  completeBtn: {
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 18,
    backgroundColor: '#6D4EC9',
  },
  completedBtn: {
    backgroundColor: colors.greenDark,
  },
  completeBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },
  help: {
    textAlign: 'center',
    color: colors.muted,
    fontWeight: '700',
    lineHeight: 20,
  },
  completedText: {
    textAlign: 'center',
    color: colors.greenDark,
    fontWeight: '900',
    lineHeight: 20,
  },
});

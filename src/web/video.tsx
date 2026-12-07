import React, { useEffect, useMemo } from 'react';

export function extractYouTubeVideoId(rawUrl: string): string | null {
  if (!rawUrl) return null;
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      return url.pathname.replace(/^\//, '').split('/')[0] || null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (url.pathname.startsWith('/embed/')) {
        return url.pathname.split('/embed/')[1]?.split('/')[0] || null;
      }
      if (url.pathname.startsWith('/shorts/')) {
        return url.pathname.split('/shorts/')[1]?.split('/')[0] || null;
      }
      return url.searchParams.get('v');
    }
  } catch {
    return null;
  }
  return null;
}

type Player = {
  source: string;
  youtubeId: string | null;
  isEmbedded: boolean;
  loop: boolean;
  play: () => void;
  pause: () => void;
  _element: HTMLVideoElement | null;
  playing: boolean;
  status: string;
  _listeners: Map<string, Set<(payload?: any) => void>>;
  addEventListener: (name: string, listener: (payload?: any) => void) => void;
  removeEventListener: (name: string, listener: (payload?: any) => void) => void;
  _emit: (name: string, payload?: any) => void;
};

export function useVideoPlayer(
  source: string | { uri?: string },
  setup?: (player: Player) => void,
): any {
  const sourceUri = typeof source === 'string' ? source : source?.uri ?? '';
  return useMemo(() => {
    const youtubeId = extractYouTubeVideoId(sourceUri);
    const listeners = new Map<string, Set<(payload?: any) => void>>();

    const player: Player = {
      source: sourceUri,
      youtubeId,
      isEmbedded: Boolean(youtubeId),
      loop: false,
      _element: null,
      playing: false,
      status: youtubeId ? 'readyToPlay' : 'idle',
      _listeners: listeners,
      _emit(name, payload) {
        listeners.get(name)?.forEach((fn) => fn(payload));
      },
      play() {
        player.playing = true;
        player.status = 'readyToPlay';
        player._emit('playingChange', { isPlaying: true });
        void player._element?.play();
      },
      pause() {
        player.playing = false;
        player._emit('playingChange', { isPlaying: false });
        player._element?.pause();
      },
      addEventListener(name, listener) {
        if (!listeners.has(name)) listeners.set(name, new Set());
        listeners.get(name)!.add(listener);
      },
      removeEventListener(name, listener) {
        listeners.get(name)?.delete(listener);
      },
    };
    setup?.(player);
    return player;
  }, [sourceUri]);
}

export function VideoView({ player, style, nativeControls = true }: any) {
  useEffect(() => {
    const element = player._element as HTMLVideoElement | null;
    if (!element) return;

    const onPlay = () => {
      player.playing = true;
      player.status = 'readyToPlay';
      player._emit('playingChange', { isPlaying: true });
      player._emit('statusChange', { status: 'readyToPlay' });
    };
    const onPause = () => {
      player.playing = false;
      player._emit('playingChange', { isPlaying: false });
    };
    const onEnded = () => {
      player.playing = false;
      player._emit('playingChange', { isPlaying: false });
      player._emit('playToEnd');
    };
    const onError = () => {
      player.status = 'error';
      player._emit('statusChange', {
        status: 'error',
        error: { message: 'Video could not be loaded.' },
      });
    };

    element.addEventListener('play', onPlay);
    element.addEventListener('pause', onPause);
    element.addEventListener('ended', onEnded);
    element.addEventListener('error', onError);

    return () => {
      element.removeEventListener('play', onPlay);
      element.removeEventListener('pause', onPause);
      element.removeEventListener('ended', onEnded);
      element.removeEventListener('error', onError);
    };
  }, [player]);

  if (player.youtubeId) {
    return (
      <div
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '16 / 9',
          borderRadius: 18,
          overflow: 'hidden',
          background: '#0f172a',
          ...style,
        }}
      >
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${player.youtubeId}?rel=0`}
          title="Lesson Video"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            border: 0,
          }}
        />
      </div>
    );
  }

  return (
    <video
      ref={(element) => {
        player._element = element;
        if (element) element.loop = player.loop;
      }}
      src={player.source}
      controls={nativeControls}
      style={{
        width: '100%',
        borderRadius: 18,
        backgroundColor: '#0f172a',
        ...style,
      }}
      playsInline
    />
  );
}

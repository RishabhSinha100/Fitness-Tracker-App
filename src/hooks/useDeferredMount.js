import { useEffect, useState } from 'react';
import { InteractionManager } from 'react-native';

/**
 * Mount schedule from first Home paint (ms).
 * Shell (header + placeholder + skeleton cards) is instant — no delay.
 */
export const HOME_MOUNT_DELAYS = {
  interactions: 150,
  carousel: 500,
  rings: 750,
};

/** Quiet preload Add while user is still on Home — avoids JS spike on first tab tap */
export const TAB_PRELOAD_DELAYS = {
  add: 1000,
};

const INITIAL_HOME_FLAGS = {
  cards: true,
  carousel: false,
  rings: false,
  sheet: true,
  interactions: false,
};

/**
 * Progressive Home hydration — spreads CPU work after login.
 * Bottom sheet mounts immediately; carousel and rings defer to avoid jank.
 */
export function useHomeProgressiveMount(enabled = true) {
  const [flags, setFlags] = useState(
    enabled ? INITIAL_HOME_FLAGS : {
      cards: true,
      carousel: true,
      rings: true,
      sheet: true,
      interactions: true,
    },
  );

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    let cancelled = false;
    const timers = [];

    const schedule = (key, delayMs) => {
      timers.push(
        setTimeout(() => {
          if (!cancelled) {
            setFlags((prev) => ({ ...prev, [key]: true }));
          }
        }, delayMs),
      );
    };

    schedule('interactions', HOME_MOUNT_DELAYS.interactions);
    schedule('carousel', HOME_MOUNT_DELAYS.carousel);
    schedule('rings', HOME_MOUNT_DELAYS.rings);

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [enabled]);

  return flags;
}

/**
 * Returns true after navigation transitions / interactions finish.
 */
export function useDeferredMount(enabled = true) {
  const [isReady, setIsReady] = useState(!enabled);

  useEffect(() => {
    if (!enabled) {
      setIsReady(true);
      return undefined;
    }

    let cancelled = false;
    let frameId;

    const task = InteractionManager.runAfterInteractions(() => {
      if (cancelled) {
        return;
      }
      frameId = requestAnimationFrame(() => {
        if (!cancelled) {
          setIsReady(true);
        }
      });
    });

    return () => {
      cancelled = true;
      task.cancel();
      if (frameId != null) {
        cancelAnimationFrame(frameId);
      }
    };
  }, [enabled]);

  return isReady;
}

import type { StudySession } from '../types/tracker';

/**
 * FR-15 Integration Adapter:
 * Connects Focus Mode & Progress pages from StudyFlow v1.0 to the Monthly Tracker Dashboard.
 * When StudyFlow Focus Mode writes sessions to `study_sessions` in Supabase (or emits a
 * `studyflow:focus-session` CustomEvent), the tracker reflects updated hours beside habits.
 */
export interface FocusSessionEventDetail {
  study_date: string; // YYYY-MM-DD (user local timezone)
  hours: number;
  source: StudySession['source'];
}

export const FOCUS_SESSION_EVENT = 'studyflow:focus-session';

export function emitFocusSessionUpdate(detail: FocusSessionEventDetail): void {
  window.dispatchEvent(new CustomEvent<FocusSessionEventDetail>(FOCUS_SESSION_EVENT, { detail }));
}

export function subscribeFocusSessionUpdates(
  handler: (detail: FocusSessionEventDetail) => void,
): () => void {
  const listener = (event: Event) => {
    const custom = event as CustomEvent<FocusSessionEventDetail>;
    if (custom.detail?.study_date && typeof custom.detail.hours === 'number') {
      handler(custom.detail);
    }
  };
  window.addEventListener(FOCUS_SESSION_EVENT, listener);
  return () => window.removeEventListener(FOCUS_SESSION_EVENT, listener);
}

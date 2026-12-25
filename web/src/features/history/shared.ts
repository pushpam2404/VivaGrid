import { ApiError } from '@/lib/api/client';
import type { TimetableSummary } from '@/lib/api/types';

export function toError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }
  return new ApiError(0, 'ERROR', error instanceof Error ? error.message : 'Something went wrong.');
}

/** The timetable screen's words for a saved timetable. */
export function timetableState(item: TimetableSummary): 'draft' | 'published' | 'replaced' {
  if (item.status === 'draft') {
    return 'draft';
  }
  return item.is_live ? 'published' : 'replaced';
}

export function timetableOptionLabel(item: TimetableSummary): string {
  return `Timetable ${item.number}, ${timetableState(item)}`;
}

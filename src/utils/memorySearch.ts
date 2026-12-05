import type { Memory } from '../types';
import { formatDate } from './format';
import { matchesSearch } from './search';

export interface MemorySearchFilters {
  search: string;
  startDate: string;
  endDate: string;
  rating: number | null;
  includeAuthor?: boolean;
  includeDate?: boolean;
  includePlace?: boolean;
}

export function filterMemories(memories: Memory[], filters: MemorySearchFilters): Memory[] {
  return memories.filter((memory) => (
    matchesSearch(
      filters.search,
      ...(filters.includeAuthor === false ? [] : [memory.authorName, `@${memory.authorUsername}`]),
      memory.title,
      ...(filters.includePlace ? [memory.placeName] : []),
      ...(filters.includeDate === false ? [] : [memory.travelDate, formatDate(memory.travelDate)]),
    )
    && (filters.rating === null || memory.rating === filters.rating)
    && (!filters.startDate || memory.travelDate >= filters.startDate)
    && (!filters.endDate || memory.travelDate <= filters.endDate)
  ));
}

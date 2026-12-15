import type { Impact as DbImpact, PageType as DbPageType, Platform as DbPlatform } from '@prisma/client';
import type { Impact, PageType, Platform } from '../types';

export const toDbPlatform = (p: Platform): DbPlatform => p.toUpperCase() as DbPlatform;
export const fromDbPlatform = (p: DbPlatform): Platform => p.toLowerCase() as Platform;
export const toDbPageType = (p: PageType): DbPageType => p.toUpperCase() as DbPageType;
export const fromDbPageType = (p: DbPageType): PageType => p.toLowerCase() as PageType;
export const toDbImpact = (i: Impact): DbImpact => i.toUpperCase() as DbImpact;
export const fromDbImpact = (i: DbImpact): Impact => i.toLowerCase() as Impact;

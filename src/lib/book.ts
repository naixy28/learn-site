import { getCollection, type CollectionEntry } from 'astro:content';

export type Chapter = CollectionEntry<'bookPstack'>;

export const BOOK = {
  title: 'pstack 中文导读',
  subtitle: '把 poteto-mode 和整套技能包翻成大白话',
  base: '/books/pstack/',
  version: '0.15.48',
  snapshot: '2026-11-26',
};

export async function chapters(): Promise<Chapter[]> {
  return (await getCollection('bookPstack')).sort((a, b) => a.data.order - b.data.order);
}

export function chapterUrl(chapter: Chapter): string {
  return `${BOOK.base}${chapter.id}/`;
}

/** 按 part 分组，保持章节顺序。 */
export function byPart(list: Chapter[]): { part: string; chapters: Chapter[] }[] {
  const groups: { part: string; chapters: Chapter[] }[] = [];
  for (const chapter of list) {
    const last = groups.at(-1);
    if (last && last.part === chapter.data.part) last.chapters.push(chapter);
    else groups.push({ part: chapter.data.part, chapters: [chapter] });
  }
  return groups;
}

/**
 * The course map behind the top bar's Browse dialog: every course, chapter, topic and practice
 * by name, built from the content registry, so a new course appears in it without any other
 * change. Served once as `/outline.json` and fetched when the dialog first opens, so no page
 * carries it. Pure: no React, no storage.
 */
import type { Course } from "@/content/schema";
import { chapterShort } from "./location";

export interface OutlinePractice {
  id: string;
  title: string;
  /** The practice's question labels, in order: searchable, so "best-fit" finds the practice that holds it. */
  steps: string[];
}
export interface OutlineTopic {
  id: string;
  title: string;
  summary: string;
  practices: OutlinePractice[];
}
export interface OutlineChapter {
  id: string;
  title: string;
  topics: OutlineTopic[];
}
export interface OutlineCourse {
  id: string;
  code: string;
  title: string;
  chapters: OutlineChapter[];
}
export type Outline = OutlineCourse[];

export function buildOutline(courses: Course[]): Outline {
  return courses.map((c) => ({
    id: c.id,
    code: c.code,
    title: c.title,
    chapters: c.modules.map((m) => ({
      id: m.id,
      title: m.title,
      topics: m.topics.map((t) => ({
        id: t.id,
        title: t.title,
        summary: t.summary,
        practices: t.activities.map((a) => ({ id: a.id, title: a.title, steps: a.questions.flatMap((q) => (q.label ? [q.label] : [])) })),
      })),
    })),
  }));
}

export interface Hit {
  kind: "course" | "chapter" | "topic" | "practice";
  title: string;
  href: string;
  /** Where it sits, e.g. "ECET 111 · Chapter 1 · Binary arithmetic"; empty for a course. */
  path: string;
  /** A practice found through one of its steps: that step's label. */
  step?: string;
  score: number;
}

const startsWord = (hay: string, token: string) => {
  for (let i = hay.indexOf(token); i >= 0; i = hay.indexOf(token, i + 1)) if (i === 0 || !/[a-z0-9]/.test(hay[i - 1])) return true;
  return false;
};

/** Every word of the query must be found: 3 at the start of a word of the name, 2 inside the name, 1 in its context; 0 rejects. */
function score(own: string, context: string, tokens: string[]): number {
  let total = 0;
  for (const token of tokens) {
    const points = startsWord(own, token) ? 3 : own.includes(token) ? 2 : context.includes(token) ? 1 : 0;
    if (!points) return 0;
    total += points;
  }
  return total;
}

/** Best matches first; equal matches stay in course order. */
export function searchOutline(outline: Outline, query: string, limit = 40): Hit[] {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  const hits: Hit[] = [];
  const add = (hit: Omit<Hit, "score">, own: string, context: string) => {
    const s = score(own.toLowerCase(), context.toLowerCase(), tokens);
    if (s) hits.push({ ...hit, score: s });
    return s > 0;
  };
  for (const c of outline) {
    const courseHref = `/courses/${c.id}/`;
    // "ecet111" as well as "ECET 111"
    add({ kind: "course", title: `${c.code} · ${c.title}`, href: courseHref, path: "" }, `${c.code} ${c.code.replace(/\s+/g, "")} ${c.title}`, "");
    for (const ch of c.chapters) {
      add({ kind: "chapter", title: ch.title, href: `${courseHref}#chapter-${ch.id}`, path: c.code }, ch.title, c.code);
      const chapterPath = `${c.code} · ${chapterShort(ch.title)}`;
      for (const t of ch.topics) {
        const topicHref = `${courseHref}${t.id}/`;
        const topicHit = add({ kind: "topic", title: t.title, href: topicHref, path: chapterPath }, t.title, `${t.summary} ${c.code} ${ch.title}`);
        for (const p of t.practices) {
          // a one-practice topic named like its practice: the topic row already stands for it
          if (topicHit && t.practices.length === 1 && p.title === t.title) continue;
          const own = p.title.toLowerCase();
          const step = p.steps.find((label) => tokens.some((token) => !own.includes(token) && label.toLowerCase().includes(token)));
          add({ kind: "practice", title: p.title, href: `${topicHref}${p.id}/`, path: `${chapterPath} · ${t.title}`, step }, p.title, `${p.steps.join(" ")} ${t.title} ${c.code}`);
        }
      }
    }
  }
  // Array.prototype.sort is stable: ties keep course order
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}

"use client";

import Link from "next/link";
import type { Activity, Course, Topic } from "@/content/schema";
import { practiceHref } from "../primaryAction";
import { UiText, useUiText } from "./uiText";
import styles from "./r1.module.css";

/**
 * Under a practice: the practice before it and the one after it in the course's order, crossing
 * topic and chapter borders. Plain links: they read no progress and write none, so moving along
 * never changes what Home offers to continue (ADR-0013).
 */
export function PracticeNav({ course, topic, activity }: { course: Course; topic: Topic; activity: Activity }) {
  const all = course.modules.flatMap((m) => m.topics.flatMap((t) => t.activities.map((a) => ({ t, a }))));
  const i = all.findIndex((x) => x.t.id === topic.id && x.a.id === activity.id);
  const prev = all[i - 1];
  const next = all[i + 1];
  const { t } = useUiText();
  return (
    <nav className={styles.practiceNav} aria-label={t("ui.nav.practice-steps")}>
      {prev ? (
        <Link href={practiceHref(course, prev.t, prev.a)} className={styles.quiet} rel="prev">
          <span aria-hidden="true">←</span> <UiText k="ui.nav.previous" vars={{ title: prev.a.title }} />
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link href={practiceHref(course, next.t, next.a)} className={styles.quiet} rel="next">
          <UiText k="ui.nav.next" vars={{ title: next.a.title }} /> <span aria-hidden="true">→</span>
        </Link>
      )}
    </nav>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { searchOutline, type Outline } from "../outline";
import { UiText, useUiText } from "./uiText";
import styles from "./r1.module.css";

let cache: Promise<Outline> | undefined;
/** The course map, fetched once per visit; a failed fetch is tried again on the next opening. */
function loadOutline(): Promise<Outline> {
  cache ??= fetch("/outline.json")
    .then((r) => {
      if (!r.ok) throw new Error(`outline ${r.status}`);
      return r.json() as Promise<Outline>;
    })
    .catch((e) => {
      cache = undefined;
      throw e;
    });
  return cache;
}

const isTyping = (target: EventTarget | null) => target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/**
 * Browse: the way to any topic from any page. A button (in the top bar, or a search-field look on
 * Home) opens a dialog with one search box over every course, chapter, topic and practice, and
 * under it the whole map as a tree with the current place open and marked. Every row is a plain
 * link, so nothing here writes progress or changes "continue". `/` or Ctrl+K opens it (bar only).
 * A native <dialog>: focus trap, Escape and the backdrop come from the platform.
 */
export function BrowseMenu({ variant = "bar" }: { variant?: "bar" | "field" }) {
  const { t } = useUiText();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const firstHitRef = useRef<HTMLAnchorElement>(null);
  const [outline, setOutline] = useState<Outline | "failed" | null>(null);
  const [query, setQuery] = useState("");
  // "/courses/<course>/<topic>/<practice>/"
  const [, section, courseId, topicId, practiceId] = (usePathname() ?? "").split("/");
  const here = section === "courses" ? { course: courseId, topic: topicId, practice: practiceId } : {};

  const open = () => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    setQuery("");
    dialog.showModal();
    loadOutline().then(
      (map) => {
        setOutline(map);
        // once the map is painted, bring the current place into view
        requestAnimationFrame(() => dialog.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "center" }));
      },
      () => setOutline("failed"),
    );
  };
  const close = () => dialogRef.current?.close();

  const openRef = useRef(open);
  useEffect(() => {
    openRef.current = open;
  });
  useEffect(() => {
    if (variant !== "bar") return;
    const onKey = (e: KeyboardEvent) => {
      const shortcut = (e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !isTyping(e.target));
      if (!shortcut) return;
      e.preventDefault();
      openRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [variant]);

  const hits = outline && outline !== "failed" && query.trim() ? searchOutline(outline, query) : null;
  const icon = (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" className={styles.utilIcon}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );

  return (
    <>
      {variant === "bar" ? (
        <button type="button" className={`${styles.util} ${styles.browseButton}`} aria-haspopup="dialog" aria-label={t("ui.browse.open")} onClick={open} onPointerEnter={() => void loadOutline().catch(() => {})}>
          {icon}
          <span className={styles.utilText}>
            <UiText k="ui.browse.button" />
          </span>
        </button>
      ) : (
        <button type="button" className={styles.browseField} aria-haspopup="dialog" onClick={open}>
          {icon}
          <UiText k="ui.browse.field" />
        </button>
      )}
      {/* a click on the backdrop lands on the dialog element itself */}
      <dialog ref={dialogRef} className={styles.browse} aria-label={t("ui.browse.open")} onClick={(e) => e.target === e.currentTarget && close()}>
        <div className={styles.browseBox}>
          <div className={styles.browseHead}>
            <input
              type="search"
              className={styles.browseInput}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && firstHitRef.current?.click()}
              placeholder={t("ui.browse.placeholder")}
              aria-label={t("ui.browse.placeholder")}
              autoComplete="off"
              enterKeyHint="go"
            />
            <button type="button" className={styles.util} onClick={close}>
              <UiText k="ui.browse.close" />
            </button>
          </div>
          <div className={styles.browseBody} aria-live="polite">
            {outline === null ? (
              <p className={styles.browseNote}>
                <UiText k="ui.browse.loading" />
              </p>
            ) : outline === "failed" ? (
              <p className={styles.browseNote}>
                <UiText k="ui.browse.failed" />{" "}
                <Link href="/#courses" onClick={close}>
                  <UiText k="ui.nav.go-courses" />
                </Link>
              </p>
            ) : hits ? (
              hits.length ? (
                <ul className={styles.browseHits}>
                  {hits.map((h, i) => (
                    <li key={h.href}>
                      <Link href={h.href} ref={i === 0 ? firstHitRef : undefined} onClick={close} className={styles.browseHit}>
                        <span className={styles.browseHitTitle}>{h.title}</span>
                        <span className={styles.browseHitMeta}>
                          <UiText k={`ui.browse.kind.${h.kind}`} />
                          {h.path && ` · ${h.path}`}
                          {h.step && (
                            <>
                              {" · "}
                              <UiText k="ui.browse.step" vars={{ label: h.step }} />
                            </>
                          )}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={styles.browseNote}>
                  <UiText k="ui.browse.none" />
                </p>
              )
            ) : (
              <nav aria-label={t("ui.browse.map")} className={styles.browseTree}>
                {outline.map((c) => (
                  <details key={c.id} className={styles.browseCourse} open={c.id === here.course || outline.length === 1}>
                    <summary>
                      <span className={styles.eyebrow}>{c.code}</span> {c.title}
                    </summary>
                    <Link href={`/courses/${c.id}/`} onClick={close} className={styles.browseLink} aria-current={c.id === here.course && !here.topic ? "page" : undefined}>
                      <UiText k="ui.browse.course-page" /> <span aria-hidden="true">→</span>
                    </Link>
                    {c.chapters.map((ch) =>
                      ch.topics.length === 0 ? (
                        <p key={ch.id} className={styles.browseSoon}>
                          {ch.title} · <UiText k="ui.browse.soon" />
                        </p>
                      ) : (
                        <details key={ch.id} className={styles.browseChapter} open={c.id === here.course && ch.topics.some((topic) => topic.id === here.topic)}>
                          <summary>{ch.title}</summary>
                          <ul>
                            {ch.topics.map((topic) => {
                              const topicHere = c.id === here.course && topic.id === here.topic;
                              // a one-practice topic named like its practice is one row
                              const single = topic.practices.length === 1 && topic.practices[0].title === topic.title;
                              return (
                                <li key={topic.id}>
                                  <Link href={`/courses/${c.id}/${topic.id}/`} onClick={close} className={styles.browseLink} aria-current={topicHere && !here.practice ? "page" : undefined}>
                                    {topic.title}
                                  </Link>
                                  {!single && (
                                    <ul>
                                      {topic.practices.map((p) => (
                                        <li key={p.id}>
                                          <Link href={`/courses/${c.id}/${topic.id}/${p.id}/`} onClick={close} className={`${styles.browseLink} ${styles.browsePractice}`} aria-current={topicHere && p.id === here.practice ? "page" : undefined}>
                                            {p.title}
                                          </Link>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        </details>
                      ),
                    )}
                  </details>
                ))}
              </nav>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}

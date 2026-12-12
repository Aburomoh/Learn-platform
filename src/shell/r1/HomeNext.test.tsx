import { afterEach, describe, expect, it } from "vitest";
import { act, render, screen, within } from "@testing-library/react";
import { courses, getCourse } from "@/content";
import type { Course } from "@/content/schema";
import { clearLocalData, getProgressStore } from "@/learner";
import { completeQuestion, emptyProgress, markExplained, recordAttempt, startActivity } from "@/learner/progress";
import { product } from "../../../config/product";
import { HomeNext, pickCourse, remainingCue, rowActionLabel } from "./HomeNext";
import { courseAction } from "../primaryAction";

const course = getCourse("ecet111")!;
const firstTopic = course.modules[0].topics[0];
const practice = firstTopic.activities[0];

afterEach(() => {
  act(() => {
    clearLocalData();
  });
});

describe("remainingCue", () => {
  it("says 'about' and scales the authored minutes by the challenges still ahead", () => {
    expect(remainingCue(1, 4, 10)).toBe("Challenge 2 of 4 · about 8 min left");
    expect(remainingCue(3, 4, 10)).toBe("Challenge 4 of 4 · about 3 min left");
    expect(remainingCue(3, 4, 1)).toBe("Challenge 4 of 4 · about 1 min left");
  });
});

describe("pickCourse: one course today, a list later", () => {
  const other: Course = { ...course, id: "other", code: "OTHER 101", offeringId: "other.2026" };
  const firstOf = (c: Course) => c.modules[0].topics[0].activities[0];
  /** One attempt at `at`: meaningful progress (ADR-0013). */
  const started = (c: Course, at: number) => recordAttempt(emptyProgress(c.offeringId), { activityId: firstOf(c).id, questionId: firstOf(c).questions[0].id, conceptId: "c", correct: false, hintsUsed: 0 }, at);
  /** Opened only (the shape older builds wrote on mount), or Explain Slowly alone: not progress. */
  const visited = (c: Course, at: number) => startActivity(emptyProgress(c.offeringId), firstOf(c).id, at);
  const explained = (c: Course, at: number) => markExplained(visited(c, at), firstOf(c).id);

  it("leads with the first course when nothing is in progress", () => {
    expect(pickCourse([course, other], (c) => emptyProgress(c.offeringId)).course.id).toBe(course.id);
  });

  it("leads with the course whose practice has the newest meaningful lastAt", () => {
    const progress = { [course.id]: started(course, 10), other: started(other, 20) };
    expect(pickCourse([course, other], (c) => progress[c.id]).course.id).toBe("other");
    expect(pickCourse([course, other], (c) => (c.id === course.id ? started(course, 10) : emptyProgress(c.offeringId))).course.id).toBe(course.id);
  });

  it("a look at another course, or an explanation read there, never switches the active course (ADR-0013 rule 5, journey F)", () => {
    const looked = { [course.id]: started(course, 10), other: visited(other, 20) };
    expect(pickCourse([course, other], (c) => looked[c.id]).course.id).toBe(course.id);
    const read = { [course.id]: started(course, 10), other: explained(other, 20) };
    expect(pickCourse([course, other], (c) => read[c.id]).course.id).toBe(course.id);
    // visited only everywhere: the first course, with Start
    const pick = pickCourse([course, other], (c) => (c.id === "other" ? visited(other, 20) : emptyProgress(c.offeringId)));
    expect(pick.course.id).toBe(course.id);
    expect(pick.action.kind).toBe("start");
  });
});

describe("HomeNext", () => {
  it("first visit: 'Start here', Start practice on the first topic, name and owner from config", () => {
    render(<HomeNext courses={courses} />);
    expect(screen.getByRole("heading", { level: 1, name: "Start here" })).toBeInTheDocument();
    expect(screen.getByText(product.tagline)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`Practice for ${product.owner.displayName}'s courses`))).toBeInTheDocument();
    const button = document.querySelector("[data-primary-action]")!;
    expect(document.querySelectorAll("[data-primary-action]")).toHaveLength(1);
    expect(button).toHaveTextContent(`Start · ${practice.title}`);
    expect(button.getAttribute("href")).toContain(`/${firstTopic.id}/${practice.id}`);
    expect(screen.getByRole("heading", { level: 2, name: firstTopic.title })).toBeInTheDocument();
  });

  it("returning: 'Pick up where you left off', Continue and what is left; no challenge dots in the hero (#675)", () => {
    act(() => {
      getProgressStore(course.offeringId).set((p) => completeQuestion(startActivity(p, practice.id), practice.id, practice.questions[0].id));
    });
    render(<HomeNext courses={courses} />);
    expect(screen.getByRole("heading", { level: 1, name: "Pick up where you left off" })).toBeInTheDocument();
    expect(document.querySelector("[data-primary-action]")).toHaveTextContent("Continue");
    expect(screen.queryByRole("list", { name: "Challenges" })).not.toBeInTheDocument();
    expect(screen.getByText(new RegExp(`Challenge 2 of ${practice.questions.length} · about \\d+ min left`))).toBeInTheDocument();
  });

  it("visited only: still 'Start here', Start on the first topic and no 'started' count on the row (ADR-0013, journey E)", () => {
    act(() => {
      getProgressStore(course.offeringId).set((p) => markExplained(startActivity(p, practice.id), practice.id));
    });
    render(<HomeNext courses={courses} />);
    expect(screen.getByRole("heading", { level: 1, name: "Start here" })).toBeInTheDocument();
    expect(document.querySelector("[data-home]")).toHaveAttribute("data-home", "first");
    expect(document.querySelector("[data-primary-action]")).toHaveTextContent(`Start · ${practice.title}`);
    const row = screen.getByRole("region", { name: "Your courses" }).querySelector(`[data-course='${course.id}']`)!;
    expect(row.getAttribute("data-action")).toBe("start");
    expect(row.textContent).not.toMatch(/started/);
  });

  it("lists every course as a card whose one button opens the course; the catalogue is #courses", () => {
    render(<HomeNext courses={courses} />);
    const section = screen.getByRole("region", { name: courses.length === 1 ? "Your course" : "Your courses" });
    expect(section.id).toBe("courses");
    const rows = within(section).getAllByRole("listitem");
    expect(rows).toHaveLength(courses.length);
    expect(within(rows[0]).getByRole("link", { name: `Open course: ${course.title}` }).getAttribute("href")).toMatch(/\/courses\/ecet111\/?$/);
    // first visit: a card has that one link (the course page recommends the first step), and the courses come before the recommended step
    for (const row of rows) expect(within(row).getAllByRole("link")).toHaveLength(1);
    expect(section.compareDocumentPosition(document.querySelector("[data-primary-action]")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("returning: the row of the course in progress says Continue · its practice; the other course only opens", () => {
    const other = courses.find((c) => c.id !== course.id)!;
    act(() => {
      getProgressStore(course.offeringId).set((p) => completeQuestion(startActivity(p, practice.id), practice.id, practice.questions[0].id));
    });
    render(<HomeNext courses={courses} />);
    const section = screen.getByRole("region", { name: "Your courses" });
    const row = (c: Course) => section.querySelector(`[data-course='${c.id}']`)!;
    expect(row(course).getAttribute("data-action")).toBe("continue");
    expect(within(row(course) as HTMLElement).getByRole("link", { name: `Continue · ${practice.title}: ${course.title}` }).getAttribute("href")).toMatch(new RegExp(`^/courses/${course.id}/${firstTopic.id}/${practice.id}/?$`));
    expect(row(other).getAttribute("data-action")).toBe("start");
    expect(within(row(other) as HTMLElement).getAllByRole("link")).toHaveLength(1);
    // a returning student picks up first: the panel's button comes before the courses
    expect(section.compareDocumentPosition(document.querySelector("[data-primary-action]")!) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
    // the label is the shared catalogue's, filled with the practice title
    expect(rowActionLabel(courseAction(course, getProgressStore(course.offeringId).get()))).toBe(`Continue · ${practice.title}`);
  });
});

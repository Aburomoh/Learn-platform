import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { courses } from "@/content";
import { PracticeNav } from "./PracticeNav";

const course = courses[0];
const all = course.modules.flatMap((m) => m.topics.flatMap((t) => t.activities.map((a) => ({ t, a }))));

describe("PracticeNav", () => {
  it("links the practice before and after, across a topic border; the first practice has no Previous", () => {
    // the last practice of a topic that is followed by another topic
    const i = all.findIndex((x, n) => all[n + 1] && all[n + 1].t.id !== x.t.id && n > 0);
    const { unmount } = render(<PracticeNav course={course} topic={all[i].t} activity={all[i].a} />);
    const prev = document.querySelector("a[rel='prev']")!;
    expect(prev).toHaveTextContent(`Previous · ${all[i - 1].a.title}`);
    expect(prev.getAttribute("href")).toMatch(new RegExp(`^/courses/${course.id}/${all[i - 1].t.id}/${all[i - 1].a.id}/?$`));
    const next = document.querySelector("a[rel='next']")!;
    expect(next).toHaveTextContent(`Next · ${all[i + 1].a.title}`);
    expect(next.getAttribute("href")).toMatch(new RegExp(`^/courses/${course.id}/${all[i + 1].t.id}/${all[i + 1].a.id}/?$`));
    unmount();
    render(<PracticeNav course={course} topic={all[0].t} activity={all[0].a} />);
    expect(screen.queryByRole("link", { name: /Previous/ })).toBeNull();
  });
});

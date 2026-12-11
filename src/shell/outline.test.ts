import { describe, expect, it } from "vitest";
import { courses, listActivityParams } from "@/content";
import { buildOutline, searchOutline } from "./outline";

const outline = buildOutline(courses);
const find = (q: string) => searchOutline(outline, q);

describe("course map (Browse)", () => {
  it("holds every course and every practice of the registry", () => {
    expect(outline.map((c) => c.id)).toEqual(courses.map((c) => c.id));
    const practices = outline.flatMap((c) => c.chapters.flatMap((ch) => ch.topics.flatMap((t) => t.practices)));
    expect(practices).toHaveLength(listActivityParams().length);
  });

  it("finds a practice by name, whatever the course", () => {
    const hits = find("subtraction");
    expect(hits[0]).toMatchObject({ kind: "practice", href: "/courses/ecet111/binary-arithmetic/subtraction-positive/", path: "ECET 111 · Chapter 1 · Binary arithmetic" });
    expect(find("round robin").some((h) => h.href.startsWith("/courses/cpet181/"))).toBe(true);
  });

  it("finds a practice through a step it holds, and says which step", () => {
    expect(find("end carry")[0]).toMatchObject({ kind: "practice", title: "Subtraction by 2's complement", step: "End carry" });
    // "best-fit" is a step of the one practice of Fixed partitions: its topic is found
    expect(find("best-fit").map((h) => h.href)).toContain("/courses/cpet181/fixed-partitions/");
  });

  it("needs every word, in the name or its context; the name counts more", () => {
    const hits = find("binary subtraction");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((h) => h.kind === "practice" && h.path.endsWith("Binary arithmetic"))).toBe(true);
    expect(find("zzzz")).toEqual([]);
    expect(find("   ")).toEqual([]);
  });

  it("finds a course by its code, with or without the space, and a chapter by name", () => {
    expect(find("ecet111")[0]).toMatchObject({ kind: "course", href: "/courses/ecet111/" });
    expect(find("cpet 181")[0]).toMatchObject({ kind: "course", href: "/courses/cpet181/" });
    expect(find("k-map simplification")[0]).toMatchObject({ kind: "chapter", href: "/courses/ecet111/#chapter-chapter-3" });
  });

  it("does not list a one-practice topic twice", () => {
    const hits = find("laws and rules");
    expect(hits.filter((h) => h.title === "Laws and rules")).toHaveLength(1);
  });
});

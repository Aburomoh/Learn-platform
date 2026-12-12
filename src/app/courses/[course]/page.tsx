import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { courses, getCourse } from "@/content";
// direct imports, not the shell barrel (#675 size trim: the barrel would add MeetCard's figures here)
import { ChapterIndex, CourseTopics } from "@/shell/r1/CourseTopics";
import { CourseTutor } from "@/shell/r1/CourseTutor";
import { PageFrame } from "@/shell/r1/PageFrame";
import { PageHeading } from "@/shell/r1/PageHeading";
import { messageTemplate, resolveMessage } from "@/tutor/messages";

type Params = { course: string };

export function generateStaticParams(): Params[] {
  return courses.map((c) => ({ course: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { course } = await params;
  return { title: getCourse(course)?.title ?? "Course" };
}

/**
 * Course page (R1 redesign, #198 §9): a chapter map. Title band, then one collapsible section per
 * chapter with its status and one row per topic. On wide screens the right column holds the
 * chapter index and the tutor's one line.
 */
export default async function CoursePage({ params }: { params: Promise<Params> }) {
  const { course: courseId } = await params;
  const course = getCourse(courseId);
  if (!course) notFound();

  const allCourses = { label: resolveMessage("ui.nav.all-courses"), href: "/#courses", template: messageTemplate("ui.nav.all-courses") };

  return (
    <PageFrame
      // the way up from a course is Home's catalogue (epic #670, owner refinement 2: no Courses page)
      back={allCourses}
      demo={course.authority === "DEMO"}
      aside={
        <ChapterIndex course={course}>
          <CourseTutor course={course} />
        </ChapterIndex>
      }
    >
      <PageHeading eyebrow={course.code} title={course.title} route={course.summary} />
      <CourseTopics course={course} />
    </PageFrame>
  );
}

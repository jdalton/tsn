// Student module: defines subject constants, the subject union type and student grade records, and provides constructors and field readers.
export const Subjects = ["math", "english", "science"] as const;

export type Subject = (typeof Subjects)[number];

export const SUBJECT_LABELS: Record<Subject, string> = {
  math: "数学",
  english: "英语",
  science: "科学",
};

export interface Student {
  id: string;
  name: string;
  className: string;
  scores: Record<Subject, number>;
}

export function createStudent(
  id: string,
  name: string,
  className: string,
  math: number,
  english: number,
  science: number,
): Student {
  return {
    id,
    name,
    className,
    scores: { math, english, science },
  };
}

export function scoreOf(student: Student, subject: Subject): number {
  return student.scores[subject];
}

export function subjectLabel(subject: Subject): string {
  return SUBJECT_LABELS[subject];
}

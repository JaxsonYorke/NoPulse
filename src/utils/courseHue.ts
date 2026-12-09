// A steady colour for each course until the owner can choose one (course_prefs, a later slice).
export function courseHue(courseId: number): number {
  return (courseId * 47) % 360;
}

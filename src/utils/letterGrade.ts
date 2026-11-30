// Dalhousie's undergraduate scale (A+ 90 to 100 ... F below 50), as listed in the design.
// Graduate courses and some faculties may differ. Check the registrar's page before trusting this for real grades.
export function letterGrade(percent: number): string {
  if (percent >= 90) return 'A+';
  if (percent >= 85) return 'A';
  if (percent >= 80) return 'A-';
  if (percent >= 77) return 'B+';
  if (percent >= 73) return 'B';
  if (percent >= 70) return 'B-';
  if (percent >= 65) return 'C+';
  if (percent >= 60) return 'C';
  if (percent >= 55) return 'C-';
  if (percent >= 50) return 'D';
  return 'F';
}

// What the classlist call gives for one person. Only the name and the role are read; everything else the server sends about
// other people is dropped (Dal's policy, see docs/guides/brightspace-api-findings.md).
export type ClasslistPerson = { DisplayName?: string | null; ClasslistRoleDisplayName?: string | null };

// The names of the course's instructors, in the order Brightspace gave them. Students and TAs are not kept.
export function instructorNames(people: ClasslistPerson[]): string[] {
  return people
    .filter((person) => person.ClasslistRoleDisplayName?.trim().toLowerCase() === 'instructor' && person.DisplayName)
    .map((person) => firstNameFirst((person.DisplayName ?? '').trim()))
    .filter((name) => name !== '');
}

// Brightspace writes "Last, First". The app shows "First Last".
function firstNameFirst(name: string): string {
  const parts = name.split(',').map((part) => part.trim());
  return parts.length === 2 && parts[0] && parts[1] ? `${parts[1]} ${parts[0]}` : name;
}

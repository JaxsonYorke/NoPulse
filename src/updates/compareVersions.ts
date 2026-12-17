// Compares version names such as "1.2.3" and "1.2.3-beta.1". A pre-release is older than the same version without the dash.
export function compareVersions(first: string, second: string): number {
  const [firstNumbers, firstPre = ''] = first.replace(/^v/, '').split('-');
  const [secondNumbers, secondPre = ''] = second.replace(/^v/, '').split('-');
  const a = firstNumbers.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const b = secondNumbers.split('.').map((part) => Number.parseInt(part, 10) || 0);
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0);
    if (difference !== 0) return difference > 0 ? 1 : -1;
  }
  if (firstPre === secondPre) return 0;
  if (firstPre === '') return 1;
  if (secondPre === '') return -1;
  return firstPre.localeCompare(secondPre, undefined, { numeric: true }) > 0 ? 1 : -1;
}

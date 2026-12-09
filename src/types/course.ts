export type Course = {
  id: number;
  name: string;
  // Brightspace's own code for the course. Turning it into the short form (SMPL 3101) waits until real names have been seen.
  code: string;
};

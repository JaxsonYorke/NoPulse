import { z } from 'zod';

import { Cached } from '../api/cachedGet';
import { htmlToText } from '../utils/htmlToText';
import { foldersPath, getOrEmpty, listOf } from './dueRepository';

// One assignment folder: its instructions and the names of the files the instructor attached. Read only; the student's own
// submission is never read here and nothing is ever submitted.
// UNVERIFIED on Dal's data: CustomInstructions and Attachments are from Brightspace's documented API.
const folderSchema = z.object({
  Id: z.number(),
  CustomInstructions: z.object({ Text: z.string().nullish(), Html: z.string().nullish() }).nullish(),
  Attachments: z.array(z.object({ FileName: z.string(), Size: z.number().nullish() })).nullish(),
});

export type AssignmentDetail = { instructions: string; attachmentNames: string[] };

// Read from the folders list (the same call the Work tab makes, so it is usually already saved): a single-folder call came back
// without the instructions on Dal's data.
export async function getAssignmentDetail(courseId: string, folderId: string): Promise<Cached<AssignmentDetail>> {
  const result = await getOrEmpty(foldersPath(courseId), listOf(folderSchema), [], 'instructions');
  const folder = result.data.find((candidate) => String(candidate.Id) === folderId);
  const instructions = folder?.CustomInstructions;
  return {
    ...result,
    data: {
      instructions: instructions?.Text?.trim() ? instructions.Text : htmlToText(instructions?.Html ?? ''),
      attachmentNames: (folder?.Attachments ?? []).map((file) => file.FileName),
    },
  };
}

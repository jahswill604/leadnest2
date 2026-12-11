import { createHash } from 'node:crypto';

// Matches the loaded rows: sha256 of the URL, first 32 hex characters.
export const fingerprint = (url: string) =>
  createHash('sha256').update(url).digest('hex').slice(0, 32);

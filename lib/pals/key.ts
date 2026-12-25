/** Two texts that sound the same have the same key, so small differences in quotes or capitals still find the recording. */
export const clipKey = (text: string) => text.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim();

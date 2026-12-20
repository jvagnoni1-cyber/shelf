// Cast, crew and alternate posters are split into small files so a film or
// person page loads only what it needs:
//   public/data/films/<shard>.json   film key -> credits and posters
//   public/data/people/<shard>.json  person slug -> name and films
// The scripts that write them and the app that reads them both use these
// functions, so the shard for a key is always the same.

export const SHARD_COUNT = 256;

// FNV-1a over UTF-16 code units, as two lowercase hex digits.
export function shardOf(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return (hash % SHARD_COUNT).toString(16).padStart(2, "0");
}

export function roleForJob(job: string): string | null {
  if (job === "Director") return "Director";
  if (job === "Producer" || job === "Executive Producer") return "Producer";
  if (job === "Screenplay" || job === "Writer" || job === "Story") return "Writer";
  if (job === "Director of Photography") return "Cinematography";
  if (job === "Original Music Composer") return "Music";
  return null;
}

// A person's entry in a people shard: [film key, roles, jobs, character].
export type PersonShardFilm = [string, string[], string[], string?];
export type PersonShardEntry = { name: string; films: PersonShardFilm[] };

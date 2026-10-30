import { toTime, type TimeInput } from './relative-time';

/*
 * Files (file-explorer), the pure part: what is a folder, the family an
 * extension belongs to (its colour), sizes in KB and MB, a free name in a
 * folder ("Nueva carpeta (2)") and the order of a folder's content (folders
 * first, then by name, size or date; numbers in names in their natural order).
 */

export interface FileEntry {
  id: string;
  name: string;
  /** 'folder' or 'file'; without it, an entry with children is a folder. */
  kind?: 'folder' | 'file';
  children?: FileEntry[];
  /** Bytes. */
  size?: number;
  modified?: TimeInput;
}

export type FileFamily = 'folder' | 'image' | 'pdf' | 'doc' | 'sheet' | 'slides' | 'code' | 'archive' | 'media' | 'other';
export type FileSort = 'name' | 'size' | 'modified';

export const isFolder = (entry: FileEntry) => (entry.kind ? entry.kind === 'folder' : Array.isArray(entry.children));

/** "pdf" for "Informe.PDF"; '' without one (".gitignore" has none). */
export function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot > 0 && dot < name.length - 1 ? name.slice(dot + 1).toLowerCase() : '';
}

const FAMILIES: Record<Exclude<FileFamily, 'folder' | 'other'>, string[]> = {
  image: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif', 'heic', 'bmp', 'ico', 'fig', 'psd', 'ai', 'sketch'],
  pdf: ['pdf'],
  doc: ['doc', 'docx', 'txt', 'md', 'rtf', 'odt', 'pages'],
  sheet: ['xls', 'xlsx', 'csv', 'numbers', 'ods'],
  slides: ['ppt', 'pptx', 'key', 'odp'],
  code: ['js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'json', 'css', 'scss', 'html', 'astro', 'vue', 'svelte', 'py', 'rb', 'go', 'rs', 'java', 'c', 'cpp', 'h', 'php', 'sh', 'sql', 'xml', 'yml', 'yaml', 'toml'],
  archive: ['zip', 'rar', '7z', 'tar', 'gz', 'tgz', 'bz2'],
  media: ['mp3', 'wav', 'ogg', 'flac', 'm4a', 'mp4', 'mov', 'avi', 'mkv', 'webm'],
};

export function fileFamily(entry: FileEntry): FileFamily {
  if (isFolder(entry)) return 'folder';
  const extension = extensionOf(entry.name);
  for (const [family, extensions] of Object.entries(FAMILIES)) if (extensions.includes(extension)) return family as FileFamily;
  return 'other';
}

/** "820 B", "12 KB", "3,4 MB" (in the given language). */
export function formatSize(bytes: number, locale = 'es'): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let value = Math.max(0, bytes);
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  let format: Intl.NumberFormat;
  try {
    format = new Intl.NumberFormat(locale, { maximumFractionDigits: unit && value < 10 ? 1 : 0 });
  } catch {
    format = new Intl.NumberFormat(undefined, { maximumFractionDigits: unit && value < 10 ? 1 : 0 });
  }
  return `${format.format(value)} ${units[unit]}`;
}

const same = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'accent' }) === 0;

/** Does a sibling (other than `except`) already have this name? Case does not count ("foto" is "Foto"); accents do. */
export const nameTaken = (name: string, siblings: FileEntry[], except?: string) => siblings.some((sibling) => sibling.id !== except && same(sibling.name, name));

/** `name`, or "name (2)", "name (3)"… (before the extension for files) when a sibling has it; `except` is the entry being renamed. */
export function uniqueName(name: string, siblings: FileEntry[], except?: string): string {
  if (!nameTaken(name, siblings, except)) return name;
  const extension = extensionOf(name);
  const base = extension ? name.slice(0, -extension.length - 1) : name;
  for (let n = 2; ; n++) {
    const candidate = extension ? `${base} (${n}).${extension}` : `${base} (${n})`;
    if (!nameTaken(candidate, siblings, except)) return candidate;
  }
}

/** Folders first; then by `key` (names in natural order: "Foto 2" before "Foto 10"). */
export function sortEntries(entries: FileEntry[], key: FileSort = 'name', direction: 1 | -1 = 1, locale = 'es'): FileEntry[] {
  let collator: Intl.Collator;
  try {
    collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' });
  } catch {
    collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  }
  const time = (entry: FileEntry) => toTime(entry.modified)?.getTime() ?? 0;
  return [...entries].sort((a, b) => {
    const folderA = isFolder(a);
    if (folderA !== isFolder(b)) return folderA ? -1 : 1;
    let diff = 0;
    // Folders have no size of their own: by name, as file managers do.
    if (key === 'size' && !folderA) diff = (a.size ?? 0) - (b.size ?? 0);
    else if (key === 'modified') diff = time(a) - time(b);
    if (!diff) diff = collator.compare(a.name, b.name);
    return diff * direction;
  });
}

/** A deep copy of entries (dates and other values are kept as they are). */
export const cloneEntries = (entries: FileEntry[]): FileEntry[] =>
  entries.map((entry) => (entry.children ? { ...entry, children: cloneEntries(entry.children) } : { ...entry }));

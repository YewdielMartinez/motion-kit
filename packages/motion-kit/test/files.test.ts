import { describe, expect, test } from 'vitest';
import { extensionOf, fileFamily, formatSize, nameTaken, sortEntries, uniqueName, type FileEntry } from '../src/core/files';

const entries: FileEntry[] = [
  { id: '1', name: 'Foto 10.jpg', size: 2_400_000, modified: '2026-03-02' },
  { id: '2', name: 'notas.md', size: 820, modified: '2026-05-01' },
  { id: '3', name: 'Proyectos', children: [] },
  { id: '4', name: 'Foto 2.jpg', size: 1_100_000, modified: '2026-01-20' },
  { id: '5', name: 'Archivo', kind: 'folder' },
];

describe('files', () => {
  test('extensions and families', () => {
    expect([extensionOf('Informe.PDF'), extensionOf('.gitignore'), extensionOf('LEEME'), extensionOf('a.tar.gz')]).toEqual(['pdf', '', '', 'gz']);
    expect(['x.png', 'x.pdf', 'x.docx', 'x.csv', 'x.key', 'x.tsx', 'x.zip', 'x.mp4', 'x.xyz'].map((name) => fileFamily({ id: name, name }))).toEqual([
      'image', 'pdf', 'doc', 'sheet', 'slides', 'code', 'archive', 'media', 'other',
    ]);
    expect(fileFamily({ id: 'f', name: 'Carpeta.png', kind: 'folder' })).toBe('folder');
  });

  test('sizes', () => {
    expect([formatSize(820), formatSize(12 * 1024), formatSize(3.4 * 1024 * 1024)]).toEqual(['820 B', '12 KB', '3,4 MB']);
    expect(formatSize(3.4 * 1024 * 1024, 'en')).toBe('3.4 MB');
  });

  test('a free name: numbered before the extension; case does not count', () => {
    const siblings: FileEntry[] = [{ id: 'a', name: 'Nueva carpeta' }, { id: 'b', name: 'nueva carpeta (2)' }, { id: 'c', name: 'plan.pdf' }];
    expect(uniqueName('Nueva carpeta', siblings)).toBe('Nueva carpeta (3)');
    expect(uniqueName('Plan.pdf', siblings)).toBe('Plan (2).pdf');
    expect(uniqueName('plan.pdf', siblings, 'c')).toBe('plan.pdf');
    expect(nameTaken('PLAN.PDF', siblings)).toBe(true);
  });

  test('order: folders first, names in natural order, by size or date either way', () => {
    expect(sortEntries(entries).map((entry) => entry.name)).toEqual(['Archivo', 'Proyectos', 'Foto 2.jpg', 'Foto 10.jpg', 'notas.md']);
    expect(sortEntries(entries, 'size', -1).map((entry) => entry.id)).toEqual(['3', '5', '1', '4', '2']);
    expect(sortEntries(entries, 'modified').slice(2).map((entry) => entry.id)).toEqual(['4', '1', '2']);
  });
});

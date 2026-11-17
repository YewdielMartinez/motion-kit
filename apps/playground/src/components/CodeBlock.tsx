// Island entry for the kit's CodeBlock. An island is a separate entry point of the bundle and Rollup keeps
// every export of an entry module, so hydrating `CodeBlock` straight from `@yewdiel21/motion-kit/react`
// shipped all React wrappers (about 170 modules). Re-exporting just this one keeps the island small.
export { CodeBlock } from '@yewdiel21/motion-kit/react';

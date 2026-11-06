import { blurIn, blurOut, collapse } from '@yewdiel21/motion-kit';

/**
 * Shared by the Vanilla and React demos so both empty the trash the same way:
 * the rows leave one after another (blur out to the left, then fold away), and the
 * empty note pops in afterwards. Returns a cancel function (cleanup / interruption).
 */
export function cascadeOut(rows: HTMLElement[], done: () => void, gap = 90) {
  if (!rows.length) {
    done();
    return () => {};
  }
  let finished = 0;
  const timers: ReturnType<typeof setTimeout>[] = [];
  rows.forEach((row, index) => {
    timers.push(
      setTimeout(() => {
        blurOut(row, { to: 'left', onComplete: () => collapse(row, { onComplete: () => ++finished === rows.length && done() }) });
      }, index * gap),
    );
  });
  return () => timers.forEach(clearTimeout);
}

export const popIn = (el: HTMLElement | null) => blurIn(el, { from: 'pop' });

export const TRASH = ['Factura #2041', 'Factura #2042', 'Factura #2043'];

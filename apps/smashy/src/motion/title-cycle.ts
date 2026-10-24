export const TITLE_WORDS = ['Chisporroteando', 'A la plancha', 'Volteando', 'Sirviendo', '¡Provecho!'] as const;

export const titleFor = (page: string, tick: number) => `${page} | ${TITLE_WORDS[tick % TITLE_WORDS.length]}`;

export function createTitleCycle(getPage: () => string, interval = 800) {
  let id: ReturnType<typeof setInterval> | undefined;
  let tick = 0;
  const show = () => {
    document.title = titleFor(getPage(), tick++);
  };
  const stop = () => {
    clearInterval(id);
    id = undefined;
  };
  return {
    start() {
      if (id !== undefined) return;
      tick = 0;
      show();
      id = setInterval(show, interval);
    },
    stop,
    hold(text: string) {
      stop();
      document.title = text;
    },
  };
}

export const durations = Array.from({ length: 18 }, (_, index) => ({ value: String((index + 1) * 5), label: `${(index + 1) * 5} min`, disabled: index === 6 }));

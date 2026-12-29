type Typed = { currentTarget: { value: string } };

export const read = (set: (value: string) => void) => (e: Typed) => set(e.currentTarget.value);
export const submit = (run: () => void) => (e: Event) => {
  e.preventDefault();
  run();
};

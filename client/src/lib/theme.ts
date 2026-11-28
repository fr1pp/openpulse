import { createColorScheme, createLocalStorage } from "@ui-sdk/core";

export const colorScheme = createColorScheme({
  storage: createLocalStorage("openpulse-color-scheme"),
  global: true,
});

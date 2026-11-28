import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

declare global {
  var __UI_SDK_STRICT__: boolean | undefined;
}
// Makes ui-sdk's development warnings fail the test that caused them.
globalThis.__UI_SDK_STRICT__ = true;

// jsdom has no layout or top layer. These are the gaps ui-sdk's popups and lists reach into.
HTMLElement.prototype.showPopover = function () {};
HTMLElement.prototype.hidePopover = function () {};
Element.prototype.getAnimations = () => [];
Element.prototype.scrollIntoView = function () {};
Element.prototype.checkVisibility = () => true;
Element.prototype.getClientRects = () => [] as unknown as DOMRectList;
window.scrollTo = () => {};
document.elementFromPoint = () => null;
document.elementsFromPoint = () => [];
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
document.head.append(
  Object.assign(document.createElement("style"), {
    textContent: "[popover] { display: block !important }",
  }),
);

window.matchMedia ??= (query: string) =>
  ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }) as unknown as MediaQueryList;

// The app opens a live socket once someone is signed in; tests never reach a server.
globalThis.WebSocket = class extends EventTarget {
  close() {}
  send() {}
} as unknown as typeof WebSocket;

afterEach(cleanup);

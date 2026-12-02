import { useEffect, useState } from "react";

// The width of an element, for drawing that has to be laid out in pixels. The ref is a callback,
// so it follows the element when it mounts late or is replaced.
export function useWidth<T extends HTMLElement = HTMLDivElement>() {
  const [element, setElement] = useState<T | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!element) return;
    // An observer reports the size it starts with, so this also takes the first measurement.
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return [setElement, width, element] as const;
}

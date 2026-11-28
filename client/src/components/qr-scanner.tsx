import { BarcodeDetector, prepareZXingModule } from "barcode-detector/ponyfill";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import wasmUrl from "zxing-wasm/reader/zxing_reader.wasm?url";

// The decoder's default is to fetch its wasm from a public CDN; this serves our own copy.
prepareZXingModule({
  overrides: {
    locateFile: (path: string, prefix: string) =>
      path.endsWith(".wasm") ? wasmUrl : prefix + path,
  },
});

const SCAN_INTERVAL_MS = 200;

interface QrScannerProps {
  /** Return true to stop scanning once the text is one you can use. */
  onScan: (text: string) => boolean;
}

export default function QrScanner({ onScan }: QrScannerProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const report = useEffectEvent(onScan);

  useEffect(() => {
    let stopped = false;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const detector = new BarcodeDetector({ formats: ["qr_code"] });

    const scan = async () => {
      const element = video.current;
      if (stopped || !element) return;
      if (element.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        const codes = await detector.detect(element).catch(() => []);
        if (stopped) return;
        if (codes.some((code) => report(code.rawValue))) return;
      }
      timer = setTimeout(scan, SCAN_INTERVAL_MS);
    };

    const start = async () => {
      try {
        // Undefined outside a secure context, where the camera is never available.
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });
      } catch {
        setFailed(true);
        return;
      }
      if (stopped || !video.current) {
        for (const track of stream.getTracks()) track.stop();
        return;
      }
      video.current.srcObject = stream;
      await video.current.play().catch(() => {});
      void scan();
    };
    void start();

    return () => {
      stopped = true;
      clearTimeout(timer);
      for (const track of stream?.getTracks() ?? []) track.stop();
    };
  }, []);

  if (failed) {
    return (
      <p
        role="alert"
        className="rounded-(--radius-control) px-4 py-6 text-center text-sm wash-concerning"
      >
        The camera isn't available. Type the code printed on your card instead.
      </p>
    );
  }

  return (
    <video
      ref={video}
      muted
      playsInline
      aria-label="Camera view for scanning a QR code"
      className="aspect-square w-full rounded-(--radius-control) bg-sunken object-cover"
    />
  );
}

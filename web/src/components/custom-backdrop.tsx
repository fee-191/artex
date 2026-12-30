"use client";

import { useEffect, useRef, useState } from "react";

import Link from "next/link";

import { t } from "@/i18n";
import {
  type CustomAssetRecord,
  getCustomAsset,
  getMascotHidden,
  getMascotSize,
  getSurfaceOpacity,
  setMascotHidden,
  subscribeCustomAssets,
  subscribeMascotSettings,
  subscribeSurfaceOpacity,
} from "@/lib/custom-theme-assets";
import { usePreferencesStore } from "@/stores/preferences/preferences-provider";

// Fixed, hand-picked positions (not Math.random at render time, which would
// mismatch between the static-export HTML and the client hydration pass).
const STARS: Array<{ top: number; left: number; delay: number }> = [
  { top: 6, left: 8, delay: 0 },
  { top: 12, left: 22, delay: 0.6 },
  { top: 4, left: 35, delay: 1.1 },
  { top: 18, left: 48, delay: 0.3 },
  { top: 9, left: 60, delay: 1.6 },
  { top: 22, left: 72, delay: 0.8 },
  { top: 14, left: 85, delay: 2.1 },
  { top: 28, left: 15, delay: 1.4 },
  { top: 32, left: 40, delay: 0.2 },
  { top: 26, left: 55, delay: 1.9 },
  { top: 38, left: 90, delay: 0.5 },
  { top: 16, left: 5, delay: 2.4 },
  { top: 42, left: 25, delay: 1.0 },
  { top: 48, left: 65, delay: 0.7 },
  { top: 3, left: 78, delay: 1.3 },
];

const PETALS: Array<{ left: number; delay: number; duration: number }> = [
  { left: 5, delay: 0, duration: 9 },
  { left: 16, delay: 2.2, duration: 11 },
  { left: 28, delay: 4.1, duration: 8.5 },
  { left: 41, delay: 1.1, duration: 10 },
  { left: 53, delay: 5.4, duration: 9.5 },
  { left: 64, delay: 2.8, duration: 12 },
  { left: 76, delay: 0.6, duration: 8 },
  { left: 85, delay: 4.8, duration: 10.5 },
  { left: 94, delay: 3.3, duration: 9 },
];

// Flavor text for the mascot speech bubble, in the operator's own language —
// kept as plain strings (like the guide content) rather than routed through
// the t() UI-translation system, which assumes an English source key.
const TIPS = [
  'Nhớ bật "Target gate" ở tab Overview trước khi để mình chạy thật nhé!',
  "Turbo mode đang tắt chứ? Bật nhầm là Target gate mất tác dụng đó~",
  "Goal càng hẹp, mình càng ít lan man. Chia nhỏ từng wave nha.",
  "Luôn tự verify lại PoC trước khi báo cáo cho dev nhé.",
  "Đánh hệ thống thật đang live thì nhớ đổi noise profile sang quiet/balanced.",
  "Bấm vào mình để mở Hướng dẫn vận hành bất cứ lúc nào!",
];

const MASCOT_POSITION_KEY = "artex-custom-mascot-pos";
// Rough footprint used only to keep the dragged widget on-screen; does not
// need to match the CSS box pixel-for-pixel.
const MASCOT_FOOTPRINT = 100;

function clampMascotPosition(x: number, y: number) {
  const maxX = Math.max(0, window.innerWidth - MASCOT_FOOTPRINT);
  const maxY = Math.max(0, window.innerHeight - MASCOT_FOOTPRINT);
  return { x: Math.min(Math.max(0, x), maxX), y: Math.min(Math.max(0, y), maxY) };
}

function useCustomAsset(key: "background" | "mascot") {
  const [asset, setAsset] = useState<CustomAssetRecord | undefined>(undefined);
  const [url, setUrl] = useState<string | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    // IndexedDB can be unavailable (private browsing in some browsers, storage
    // denied by policy) or a read can fail; either way this is a cosmetic
    // feature, so any error just means "show the default", never a thrown
    // error that could blank the whole app shell.
    getCustomAsset(key)
      .then((rec) => {
        if (!cancelled) setAsset(rec);
      })
      .catch(() => {
        if (!cancelled) setAsset(undefined);
      });
    const unsubscribe = subscribeCustomAssets((changedKey) => {
      if (changedKey !== key) return;
      getCustomAsset(key)
        .then((rec) => {
          if (!cancelled) setAsset(rec);
        })
        .catch(() => {
          if (!cancelled) setAsset(undefined);
        });
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [key]);

  useEffect(() => {
    if (!asset) {
      setUrl(undefined);
      return;
    }
    const objectUrl = URL.createObjectURL(asset.blob);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [asset]);

  return { asset, url };
}

// CustomBackdrop mounts once (root layout) and renders nothing outside
// theme_mode = "custom". It draws an original CSS/SVG scene by default and
// swaps in the operator's own uploaded background/mascot when present —
// those uploads stay in the browser's IndexedDB, never sent anywhere.
export function CustomBackdrop() {
  const themeMode = usePreferencesStore((s) => s.themeMode);
  const background = useCustomAsset("background");
  const mascot = useCustomAsset("mascot");
  const [tipIndex, setTipIndex] = useState(0);
  const [showBubble, setShowBubble] = useState(true);
  const [waving, setWaving] = useState(false);
  // A broken/undecodable upload (corrupt blob, format the browser can't play)
  // falls back to the ARTEX logo instead of a broken-image icon. Session-only:
  // it does not delete the stored upload, so the operator keeps the option to
  // remove it manually from the upload panel.
  const [mascotBroken, setMascotBroken] = useState(false);
  // Draggable position: null = use the default bottom-right CSS corner.
  // Once dragged, pinned by left/top pixel coordinates and remembered in
  // localStorage (purely a layout preference, same client-only spirit as the
  // theme assets — no server round-trip).
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; originX: number; originY: number; dragged: boolean } | null>(
    null,
  );
  const justDraggedRef = useRef(false);
  const mascotRef = useRef<HTMLDivElement>(null);
  const [mascotSize, setMascotSizeState] = useState<number | null>(null);
  const [mascotHidden, setMascotHiddenState] = useState(false);

  useEffect(() => {
    const sync = () => {
      setMascotSizeState(getMascotSize());
      setMascotHiddenState(getMascotHidden());
    };
    sync();
    const unsubscribe = subscribeMascotSettings(sync);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(MASCOT_POSITION_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved) as { x?: unknown; y?: unknown };
      if (typeof parsed.x === "number" && typeof parsed.y === "number") {
        setPos(clampMascotPosition(parsed.x, parsed.y));
      }
    } catch {
      // Corrupt or inaccessible localStorage: keep the default corner.
    }
  }, []);

  useEffect(() => {
    if (!pos) return;
    const onResize = () => setPos((p) => (p ? clampMascotPosition(p.x, p.y) : p));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [pos]);

  // Drive the "show the uploaded background through the UI" CSS from here: the
  // attribute gates the translucency rules (only when custom mode + a real
  // background is present), the var sets how see-through the panels are.
  useEffect(() => {
    const root = document.documentElement;
    const hasBg = themeMode === "custom" && !!background.url;
    root.setAttribute("data-custom-bg", hasBg ? "1" : "0");
    const applyOpacity = (v: number) => root.style.setProperty("--custom-surface-opacity", String(v));
    applyOpacity(getSurfaceOpacity());
    const unsubscribe = subscribeSurfaceOpacity(applyOpacity);
    return () => {
      unsubscribe();
      root.setAttribute("data-custom-bg", "0");
    };
  }, [themeMode, background.url]);

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    const rect = mascotRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragRef.current = { startX: e.clientX, startY: e.clientY, originX: rect.left, originY: rect.top, dragged: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.dragged && Math.hypot(dx, dy) < 4) return;
    drag.dragged = true;
    setPos(clampMascotPosition(drag.originX + dx, drag.originY + dy));
  }

  function handlePointerUp() {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag?.dragged) return;
    justDraggedRef.current = true;
    setPos((current) => {
      if (current) {
        try {
          window.localStorage.setItem(MASCOT_POSITION_KEY, JSON.stringify(current));
        } catch {
          // Quota or private-mode storage denial: position just resets on reload.
        }
      }
      return current;
    });
  }

  function handleAvatarClick(e: React.MouseEvent) {
    if (justDraggedRef.current) {
      e.preventDefault();
      justDraggedRef.current = false;
      return;
    }
    setWaving(true);
  }

  useEffect(() => {
    const id = window.setInterval(() => {
      setTipIndex((i) => (i + 1) % TIPS.length);
    }, 9000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setMascotBroken(false);
  }, [mascot.url]);

  useEffect(() => {
    if (!waving) return;
    const id = window.setTimeout(() => setWaving(false), 650);
    return () => window.clearTimeout(id);
  }, [waving]);

  const isVideoAsset = mascot.asset?.type.startsWith("video/") ?? false;
  const mascotImageSrc = !mascotBroken ? mascot.url : undefined;

  const isCustomMode = themeMode === "custom";

  return (
    <>
      {isCustomMode && (
        <div className="custom-scene" aria-hidden="true">
        {background.url ? (
          background.asset?.type.startsWith("video/") ? (
            // biome-ignore lint/a11y/noAutofocus: decorative, muted, user-provided background loop.
            <video className="custom-scene__custom" src={background.url} autoPlay loop muted playsInline />
          ) : (
            // biome-ignore lint/performance/noImgElement: user-uploaded object URL, not a static asset.
            <img className="custom-scene__custom" src={background.url} alt="" />
          )
        ) : (
          <>
            <div className="custom-scene__moon" />
            {STARS.map((s, i) => (
              <span
                key={`star-${i}`}
                className="custom-scene__star"
                style={{ top: `${s.top}%`, left: `${s.left}%`, animationDelay: `${s.delay}s` }}
              />
            ))}
            {PETALS.map((p, i) => (
              <span
                key={`petal-${i}`}
                className="custom-scene__petal"
                style={{
                  left: `${p.left}%`,
                  animationDelay: `${p.delay}s`,
                  animationDuration: `${p.duration}s`,
                }}
              />
            ))}
            <div className="custom-scene__skyline" />
          </>
        )}
          <div className="custom-scene__dim" />
        </div>
      )}

      {!mascotHidden && (
        <div
          ref={mascotRef}
          className={waving ? "custom-mascot custom-mascot--waving" : "custom-mascot"}
          style={{
            ...(pos ? { left: pos.x, top: pos.y, right: "auto", bottom: "auto" } : {}),
            ...(mascotSize ? ({ "--custom-mascot-size": `${mascotSize}px` } as React.CSSProperties) : {}),
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <button
            type="button"
            className="custom-mascot__close"
            aria-label={t("Hide assistant")}
            title={t("Hide assistant")}
            // Pointer handlers on the parent would start a drag; stop it here so a
            // tap on the close button only closes.
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => setMascotHidden(true)}
          >
            ×
          </button>
          {showBubble && (
            <div className="custom-mascot__bubble">
              <button
                type="button"
                className="custom-mascot__dismiss"
                aria-label={t("Dismiss")}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => setShowBubble(false)}
              >
                ×
              </button>
              {TIPS[tipIndex]}
            </div>
          )}
          <Link
            href="/guide"
            className="custom-mascot__avatar"
            aria-label={t("Custom assistant — open operator guide")}
            draggable={false}
            onClick={handleAvatarClick}
            onMouseEnter={() => setWaving(true)}
          >
            {mascotImageSrc ? (
              isVideoAsset ? (
                // biome-ignore lint/a11y/noAutofocus: decorative, muted, user-provided mascot loop.
                <video
                  src={mascotImageSrc}
                  autoPlay
                  loop
                  muted
                  playsInline
                  draggable={false}
                  onError={() => setMascotBroken(true)}
                />
              ) : (
                // biome-ignore lint/performance/noImgElement: user-uploaded object URL, not a static asset.
                <img
                  src={mascotImageSrc}
                  alt={t("Custom assistant mascot")}
                  draggable={false}
                  onError={() => setMascotBroken(true)}
                />
              )
            ) : (
              // biome-ignore lint/performance/noImgElement: static /public asset, not optimizable by next/image under static export.
              <img src="/logo.png" alt="ARTEX" draggable={false} />
            )}
          </Link>
        </div>
      )}
    </>
  );
}

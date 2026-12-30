"use client";

import { useEffect, useRef, useState } from "react";

import { ImageIcon, Trash2Icon, UploadIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { t } from "@/i18n";
import {
  type CustomAssetKey,
  type CustomAssetRecord,
  MASCOT_SIZE_MAX,
  MASCOT_SIZE_MIN,
  clearCustomAsset,
  getCustomAsset,
  getMascotHidden,
  getMascotSize,
  getSurfaceOpacity,
  setCustomAsset,
  setMascotHidden,
  setMascotSize,
  setSurfaceOpacity,
  subscribeCustomAssets,
  subscribeMascotSettings,
} from "@/lib/custom-theme-assets";

const MAX_BYTES = 15 * 1024 * 1024; // 15 MiB — generous for a wallpaper/avatar, still IndexedDB-friendly.

// Kept to a short, well-supported list: easy to produce (any editor/export
// dialog has these), easy to re-encode/resize if the operator wants to swap
// assets later. SVG is deliberately excluded (script/XXE surface).
const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif", "video/mp4", "video/webm"];
const ACCEPT_ATTR = ACCEPTED_TYPES.join(",");

function AssetRow({ assetKey, label, hint }: { assetKey: CustomAssetKey; label: string; hint: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [record, setRecord] = useState<CustomAssetRecord | undefined>(undefined);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getCustomAsset(assetKey).then((rec) => {
      if (!cancelled) setRecord(rec);
    });
    const unsubscribe = subscribeCustomAssets((changedKey) => {
      if (changedKey !== assetKey) return;
      getCustomAsset(assetKey).then((rec) => {
        if (!cancelled) setRecord(rec);
      });
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [assetKey]);

  async function handleFile(file: File | undefined) {
    setError("");
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError(t("Supported formats: PNG, JPEG, WebP, GIF, MP4, WebM."));
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(t("File is too large (max 15 MiB)."));
      return;
    }
    await setCustomAsset(assetKey, file);
  }

  return (
    <div className="space-y-1">
      <Label className="font-medium text-xs">{label}</Label>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-7 flex-1 text-xs"
          onClick={() => inputRef.current?.click()}
        >
          <UploadIcon className="size-3.5" />
          {record ? record.name : t("Upload…")}
        </Button>
        {record && (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-7"
            aria-label={t("Remove, use default")}
            onClick={() => void clearCustomAsset(assetKey)}
          >
            <Trash2Icon className="size-3.5" />
          </Button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTR}
        className="hidden"
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />
      <p className="text-[11px] text-muted-foreground">{hint}</p>
      {error && <p className="text-[11px] text-red-500">{error}</p>}
    </div>
  );
}

// Slider that controls how opaque the app panels stay over an uploaded
// background (lower = more see-through). Only meaningful once a background is
// set, but shown always so the operator can pre-set it.
function SurfaceOpacityRow() {
  const [opacity, setOpacity] = useState(0.8);
  useEffect(() => {
    setOpacity(getSurfaceOpacity());
  }, []);
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <Label className="font-medium text-xs">{t("Panel opacity over background")}</Label>
        <span className="text-[11px] text-muted-foreground tabular-nums">{Math.round(opacity * 100)}%</span>
      </div>
      <Slider
        min={30}
        max={100}
        step={1}
        value={[Math.round(opacity * 100)]}
        onValueChange={(v) => {
          const next = (v[0] ?? 80) / 100;
          setOpacity(next);
          setSurfaceOpacity(next);
        }}
      />
      <p className="text-[11px] text-muted-foreground">{t("Lower = the background shows through more.")}</p>
    </div>
  );
}

// Mascot size slider + a show/hide toggle (the mascot's own × hides it; this is
// how it comes back).
function MascotControlsRow() {
  const [size, setSize] = useState(88);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const sync = () => {
      setSize(getMascotSize());
      setHidden(getMascotHidden());
    };
    sync();
    return subscribeMascotSettings(sync);
  }, []);
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label className="font-medium text-xs">{t("Assistant mascot")}</Label>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-6 px-2 text-[11px]"
          onClick={() => setMascotHidden(!hidden)}
        >
          {hidden ? t("Show") : t("Hide")}
        </Button>
      </div>
      <div className="flex items-center justify-between">
        <Label className="font-medium text-xs text-muted-foreground">{t("Size")}</Label>
        <span className="text-[11px] text-muted-foreground tabular-nums">{size}px</span>
      </div>
      <Slider
        min={MASCOT_SIZE_MIN}
        max={MASCOT_SIZE_MAX}
        step={2}
        disabled={hidden}
        value={[size]}
        onValueChange={(v) => {
          const next = v[0] ?? 88;
          setSize(next);
          setMascotSize(next);
        }}
      />
    </div>
  );
}

// Shown under the Theme Mode toggle only when "Custom" is selected. Uploads
// stay in this browser's IndexedDB (see lib/custom-theme-assets.ts) — nothing
// is sent to the ARTEX server, so this adds no new backend upload surface.
export function CustomThemeUploadPanel() {
  return (
    <div className="space-y-3 rounded-md border border-dashed p-2.5">
      <div className="flex items-center gap-1.5 text-muted-foreground text-xs">
        <ImageIcon className="size-3.5" />
        {t("Custom theme assets (stored only in this browser)")}
      </div>
      <AssetRow
        assetKey="background"
        label={t("Background")}
        hint={t("PNG, JPEG, WebP, GIF, MP4 or WebM. Leave empty to use the built-in night-sky scene.")}
      />
      <AssetRow
        assetKey="mascot"
        label={t("Mascot image")}
        hint={t("PNG, JPEG, WebP, GIF, MP4 or WebM. Leave empty to use the built-in mascot.")}
      />
      <MascotControlsRow />
      <SurfaceOpacityRow />
    </div>
  );
}

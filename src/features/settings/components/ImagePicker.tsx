"use client";

import { useRef } from "react";
import { ImagePlus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import styles from "./ImagePicker.module.css";

interface Props {
  label: string;
  hint: string;
  /** Data URL of the custom image, or empty to use the built-in file. */
  value: string;
  fallback: string;
  maxWidth: number;
  onChange: (dataUrl: string) => void;
  onError: (message: string) => void;
}

/** Shrinks the picked image so it fits comfortably in browser storage. */
function toDataUrl(file: File, maxWidth: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxWidth / img.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("That file is not an image we can read.")); };
    img.src = url;
  });
}

export function ImagePicker({ label, hint, value, fallback, maxWidth, onChange, onError }: Props) {
  const ref = useRef<HTMLInputElement>(null);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    try {
      if (!file.type.startsWith("image/")) throw new Error("Choose a PNG, JPG or WebP image.");
      const data = await toDataUrl(file, maxWidth);
      if (data.length > 1_500_000) throw new Error("That image is too large. Try a smaller one.");
      onChange(data);
    } catch (e) {
      onError(e instanceof Error ? e.message : "Could not use that image");
    } finally {
      if (ref.current) ref.current.value = "";
    }
  };

  return (
    <div className={styles.item}>
      <div className={styles.thumb}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={value || fallback} alt="" />
      </div>
      <div className={styles.meta}>
        <p className={styles.label}>{label}</p>
        <p className={styles.hint}>{value ? "Custom image" : "Default image"}. {hint}</p>
        <div className={styles.actions}>
          <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
          <Button variant="ghost" onClick={() => ref.current?.click()}><ImagePlus size={15} /> Replace</Button>
          {value && <Button variant="ghost" onClick={() => onChange("")}><RotateCcw size={15} /> Use default</Button>}
        </div>
      </div>
    </div>
  );
}

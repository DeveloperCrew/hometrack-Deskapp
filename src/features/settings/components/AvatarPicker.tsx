"use client";

import { useRef } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { initials } from "@/lib/initials";
import styles from "./AvatarPicker.module.css";

interface Props {
  name: string;
  /** Data URL of the photo, or empty to show initials. */
  value: string;
  onChange: (dataUrl: string) => void;
  onError: (message: string) => void;
}

const SIZE = 256;

/** Crops the picked image to a centred square and shrinks it so it fits comfortably in browser storage. */
function toSquareDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = Math.min(SIZE, side);
      canvas.getContext("2d")?.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("That file is not an image we can read.")); };
    img.src = url;
  });
}

export function AvatarPicker({ name, value, onChange, onError }: Props) {
  const ref = useRef<HTMLInputElement>(null);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    try {
      if (!file.type.startsWith("image/")) throw new Error("Choose a PNG, JPG or WebP image.");
      onChange(await toSquareDataUrl(file));
    } catch (e) {
      onError(e instanceof Error ? e.message : "Could not use that image");
    } finally {
      if (ref.current) ref.current.value = "";
    }
  };

  return (
    <div className={styles.item}>
      <span className={styles.avatar} aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {value ? <img src={value} alt="" /> : initials(name)}
      </span>
      <div className={styles.actions}>
        <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
        <Button variant="ghost" onClick={() => ref.current?.click()}><ImagePlus size={15} /> {value ? "Change photo" : "Upload photo"}</Button>
        {value && <Button variant="ghost" onClick={() => onChange("")}><Trash2 size={15} /> Remove</Button>}
      </div>
    </div>
  );
}

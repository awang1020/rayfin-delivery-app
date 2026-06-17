import { useId, useRef, useState } from 'react';

import { fileToCompressedImage } from '@/services/imageCompression';
import type { DraftPhoto, PhotoKind } from '@/services/deliveryTypes';

interface PhotoInputProps {
  photos: DraftPhoto[];
  onChange: (photos: DraftPhoto[]) => void;
  kind: PhotoKind;
  label: string;
  helper?: string;
  /** Max number of photos allowed. */
  max?: number;
}

/**
 * Capture or upload one or more photos. Each file is compressed to a small
 * JPEG data URL (so it fits the data layer) and previewed with a remove
 * action. On mobile, `capture` opens the camera directly.
 */
export function PhotoInput({
  photos,
  onChange,
  kind,
  label,
  helper,
  max = 6,
}: PhotoInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const atMax = photos.length >= max;

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    setBusy(true);
    try {
      const remaining = max - photos.length;
      const files = Array.from(fileList).slice(0, Math.max(0, remaining));
      const added: DraftPhoto[] = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        const image = await fileToCompressedImage(file);
        added.push({ image, kind });
      }
      if (added.length > 0) onChange([...photos, ...added]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add photo.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const removeAt = (index: number) => {
    onChange(photos.filter((_, i) => i !== index));
  };

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <label htmlFor={inputId} className="text-sm font-medium text-gray-700">
          {label}
        </label>
        <span className="text-xs text-gray-400">
          {photos.length}/{max}
        </span>
      </div>

      {helper && <p className="mb-2 text-xs text-gray-400">{helper}</p>}

      <div className="flex flex-wrap gap-2">
        {photos.map((photo, index) => (
          <div
            key={index}
            className="group relative h-20 w-20 overflow-hidden rounded-lg border border-gray-200 bg-gray-100"
          >
            <img
              src={photo.image}
              alt={`${label} ${index + 1}`}
              className="h-full w-full object-cover"
            />
            <button
              type="button"
              onClick={() => removeAt(index)}
              className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100"
              aria-label="Remove photo"
            >
              ×
            </button>
          </div>
        ))}

        {!atMax && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="flex h-20 w-20 flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 text-gray-400 transition-colors hover:border-emerald-400 hover:text-emerald-500 disabled:opacity-50"
          >
            {busy ? (
              <span className="text-xs">Adding…</span>
            ) : (
              <>
                <span className="text-2xl leading-none">+</span>
                <span className="text-[11px]">Photo</span>
              </>
            )}
          </button>
        )}
      </div>

      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        className="hidden"
        onChange={(e) => void handleFiles(e.target.files)}
      />

      {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
    </div>
  );
}

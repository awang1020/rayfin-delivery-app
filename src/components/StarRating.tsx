interface StarRatingProps {
  value: number;
  /** When provided the control is interactive; omit for read-only display. */
  onChange?: (value: number) => void;
  size?: 'sm' | 'md';
}

/** Five-star rating used by customers when confirming a delivery. */
export function StarRating({ value, onChange, size = 'md' }: StarRatingProps) {
  const readOnly = !onChange;
  const textSize = size === 'sm' ? 'text-base' : 'text-2xl';

  return (
    <div className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        const star_ = (
          <span
            className={`${textSize} leading-none ${
              filled ? 'text-amber-400' : 'text-gray-300'
            }`}
            aria-hidden
          >
            ★
          </span>
        );
        if (readOnly) return <span key={star}>{star_}</span>;
        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            className="transition-transform hover:scale-110"
            aria-label={`${star} star${star === 1 ? '' : 's'}`}
            aria-pressed={filled}
          >
            {star_}
          </button>
        );
      })}
    </div>
  );
}

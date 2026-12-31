import { colorName } from "@/lib/cover-color";

export function ColorDots({
  colors,
  chosen,
  onChoose,
  disabled = false,
}: {
  colors: string[];
  chosen: string | null;
  onChoose: (color: string) => void;
  disabled?: boolean;
}) {
  return (
    <div role="group" aria-label="Color" className="-ml-1.5 flex gap-1">
      {colors.map((color) => (
        <button
          key={color}
          type="button"
          disabled={disabled}
          aria-pressed={color === chosen}
          aria-label={colorName(color)}
          onClick={() => onChoose(color)}
          className="size-13 rounded-full border-2 border-transparent p-1 aria-pressed:border-ink wide:size-17"
        >
          <span
            className="block size-full rounded-full border border-line"
            style={{ backgroundColor: color }}
          />
        </button>
      ))}
    </div>
  );
}

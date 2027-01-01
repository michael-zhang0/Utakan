import { outlinedButton } from "@/components/button";
import { formatLength } from "@/lib/song-search";
import type { Video } from "@/lib/video-search";

/** Videos to pick from. */
export function VideoList({
  videos,
  action,
  disabled,
  onChoose,
}: {
  videos: Video[];
  /** What the buttons say, such as "Play". */
  action: string;
  disabled: boolean;
  onChoose: (id: string) => void;
}) {
  return (
    <ul className="divide-y divide-line">
      {videos.map(({ id, title, channel, seconds }) => (
        <li key={id} className="flex items-center justify-between gap-4 py-3">
          <div className="min-w-0">
            <p lang="ja" className="font-ja font-semibold wrap-anywhere">
              {title}
            </p>
            <p className="text-ink-soft wrap-anywhere">
              {channel}, {formatLength(seconds)}
            </p>
          </div>
          <button
            disabled={disabled}
            aria-label={`${action} ${title}, ${formatLength(seconds)}`}
            className={`${outlinedButton} shrink-0`}
            onClick={() => onChoose(id)}
          >
            {action}
          </button>
        </li>
      ))}
    </ul>
  );
}

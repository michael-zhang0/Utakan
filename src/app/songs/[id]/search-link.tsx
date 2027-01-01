import { searchAddress } from "@/lib/video-search";

/** Opens YouTube with the song's title and artist already in its search bar. */
export function SearchYouTube({
  title,
  artist,
  className,
}: {
  title: string;
  artist: string;
  className: string;
}) {
  return (
    <a
      href={searchAddress({ title, artist })}
      target="_blank"
      rel="noreferrer"
      className={className}
    >
      Search YouTube
    </a>
  );
}

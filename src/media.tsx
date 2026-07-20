import type { Media } from "./proto";

export function MediaElem({ media, autoPlay }: { media: Media; autoPlay: boolean; }) {
  return <div className="media-container">
    <MediaContents media={media} autoPlay={autoPlay} />
  </div>;
}

function MediaContents({ media, autoPlay }: { media: Media; autoPlay: boolean; }) {
  switch (media.kind) {
    case "audio":
      return <audio className="media media-audio" controls autoPlay={autoPlay}>
        <source src={media.src} type="audio/ogg; codecs=opus" />
      </audio>;

    case "image":
      return <img className="media media-image" src={media.src} alt="Media" />;

    case "video":
      return <video className="media media-video" controls autoPlay={autoPlay}>
        <source src={media.src} />
      </video>;

    default:
      media satisfies never;
      throw new Error("unreachable");
  }
}
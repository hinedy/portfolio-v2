import { DitherReveal } from "@/components/DitherReveal";
import { POST_ART_ASPECT, postArtSrc } from "@/lib/post-art";

/* Per-post dithered plate: --ink on --paper (flips under .dark), still until
   hovered, faint colour flashlight on hover, still frame under reduced motion.
   The wrapper reserves the aspect ratio so SSR and hydration don't shift. */
export function PostArt({
  slug,
  revealed,
  interactive = true,
  className,
}: {
  slug: string;
  revealed?: boolean;
  interactive?: boolean;
  className?: string;
}) {
  return (
    <div className={className} style={{ aspectRatio: POST_ART_ASPECT }}>
      <DitherReveal
        src={postArtSrc(slug)}
        alt=""
        revealed={revealed}
        interactive={interactive}
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  );
}

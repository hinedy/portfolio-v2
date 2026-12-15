import { useEffect, useState } from "react";
import { DitherReveal, type DitherSource } from "@/components/DitherReveal";
import { HERO_PLATE_SOURCE, drawHeroPlateSource } from "@/lib/hero-plate";

/* Hero companion plate (PORTFOLIO.md §11): a second specimen beside the ASCII
   portrait. Two-tone dither in --ink / --paper, still until the cursor
   arrives; the cursor reveals it in palette tones (ink, accent, paper) with a
   faint, slow drift instead of the full wave. Source lives in
   src/lib/hero-plate.ts. */

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

export function HeroPlate({ caption, className = "" }: { caption: string; className?: string }) {
  // Client-only: the source canvas is drawn once after mount (SSR renders
  // the empty frame at the same size, so nothing shifts).
  const [src, setSrc] = useState<DitherSource | null>(null);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    if (!hasWebGL()) {
      setSupported(false);
      return;
    }
    setSrc(HERO_PLATE_SOURCE ?? drawHeroPlateSource());
  }, []);

  if (!supported) return null;

  return (
    <figure className={`flex flex-col gap-2 ${className}`}>
      <div className="border border-rule bg-paper p-1.5">
        <div className="aspect-[3/1] w-full">
          {src ? (
            <DitherReveal
              src={src}
              alt="Dithered calibration chart; hover to reveal it in tone"
              wave={0.2}
              className="h-full w-full cursor-crosshair"
            />
          ) : null}
        </div>
      </div>
      <figcaption className="section-label leading-snug">{caption}</figcaption>
    </figure>
  );
}

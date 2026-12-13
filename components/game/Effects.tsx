"use client";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";

/** Cinematic post stack: HDR bloom on emissives + film vignette. Disabled on LOW. */
export default function Effects({ quality }: { quality: string }) {
  if (quality === "LOW") return null;
  return (
    <EffectComposer multisampling={quality === "ULTRA" ? 4 : 0}>
      <Bloom
        mipmapBlur
        intensity={quality === "ULTRA" ? 0.75 : 0.55}
        luminanceThreshold={0.72}
        luminanceSmoothing={0.18}
        blendFunction={BlendFunction.ADD}
      />
      <Vignette eskil={false} offset={0.22} darkness={0.6} blendFunction={BlendFunction.NORMAL} />
    </EffectComposer>
  );
}

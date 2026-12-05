import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ACTIVE_FEATURES, getFeatureMeta } from "@/features/meta";
import { TOOL_COMPONENTS } from "@/components/tools";

type Params = { params: Promise<{ feature: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return ACTIVE_FEATURES.map((f) => ({ feature: f.id }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const meta = getFeatureMeta((await params).feature);
  return meta ? { title: meta.name, description: meta.tagline } : {};
}

export default async function FeaturePage({ params }: Params) {
  const { feature } = await params;
  const meta = getFeatureMeta(feature);
  const Tool = TOOL_COMPONENTS[feature];
  if (!meta || meta.comingSoon || !Tool) notFound();

  return (
    <div className="tool-page">
      <header className="tool-head">
        <h1>
          <span className="marker">{meta.name}</span>
        </h1>
        <p>{meta.tagline}</p>
      </header>
      <Tool />
    </div>
  );
}

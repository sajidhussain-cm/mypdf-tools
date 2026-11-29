'use client';
import dynamic from 'next/dynamic';
import { TOOL_COMPONENTS } from './tools/index';

const loaders = {};
for (const [slug, Comp] of Object.entries(TOOL_COMPONENTS)) {
  loaders[slug] = dynamic(() => Promise.resolve(Comp), { ssr: false });
}

export default function ToolPageClient({ tool }) {
  const Comp = loaders[tool.slug];
  if (!Comp) return null;
  return <Comp tool={tool} />;
}

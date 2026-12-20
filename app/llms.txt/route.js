// llms.txt — a plain-text map of the site for AI assistants and answer
// engines, generated from the same tool list the site itself uses so it
// can never drift out of date.
import { SITE_NAME, SITE_DESCRIPTION, SITE_URL } from '../../lib/site';
import { TOOLS, CATEGORIES } from '../../lib/tools';

export const dynamic = 'force-static';

export function GET() {
  const lines = [
    `# ${SITE_NAME}`,
    '',
    `> ${SITE_DESCRIPTION}`,
    '',
    `${SITE_NAME} is a free online PDF toolbox with ${TOOLS.length} tools. Every tool runs entirely in the visitor's browser — files are processed on the user's own device and are never uploaded to a server. No account is needed for the free tools. A Premium plan unlocks the heavier tools (OCR, Compare PDF, AI Summarizer, Translate PDF, PDF/A archiving and form building).`,
    '',
  ];

  for (const cat of CATEGORIES.filter((c) => c.id !== 'all')) {
    const tools = TOOLS.filter((t) => t.category === cat.id);
    if (!tools.length) continue;
    lines.push(`## ${cat.label}`, '');
    for (const tool of tools) {
      const tier = tool.premium || tool.premiumOnly ? ' (Premium)' : ' (Free)';
      lines.push(`- [${tool.name}](${SITE_URL}/tools/${tool.slug}): ${tool.blurb}${tier}`);
    }
    lines.push('');
  }

  lines.push(
    '## More',
    '',
    `- [All tools](${SITE_URL}/#tools): Browse and search the full toolbox.`,
    `- [Premium](${SITE_URL}/premium): Plans and pricing.`,
    `- [Privacy Policy](${SITE_URL}/privacy): How files and data are handled.`,
    `- [Terms of Use](${SITE_URL}/terms): Terms that apply when using the site.`,
    '',
  );

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

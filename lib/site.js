// ── Central site configuration ─────────────────────────────────────────────
// Change SITE_NAME here and the whole site (header, titles, footer, premium
// page, downloads) follows. Nothing else in the codebase hard-codes the name.
export const SITE_NAME = 'MyPDF Tools';
export const SITE_TAGLINE = 'Every PDF tool you need, right in your browser';
export const SITE_DESCRIPTION =
  'Merge, split, compress, convert and edit PDFs with tools that run entirely in your browser. Your files never leave your device.';
export const SITE_DOMAIN_PLACEHOLDER = 'mypdftools.example.com';
// Live canonical URL. Switch to 'https://mypdftools.vip' once the custom
// domain is connected (Porkbun checkout pending) and redeploy.
export const SITE_URL = 'https://mypdf-tools.vercel.app';

// Pricing (placeholder PKR pricing — edit freely)
export const PRICING = {
  currency: 'PKR',
  currencySymbol: 'Rs',
  tiers: [
    {
      id: 'free',
      name: 'Free',
      monthly: 0,
      blurb: 'For everyday documents',
      features: [
        'All Organize, Edit & Convert basics',
        'Up to 10 files per day',
        'Files up to 25 MB',
        'No account needed',
      ],
      cta: 'Start free',
    },
    {
      id: 'pro',
      name: 'Pro',
      monthly: 749,
      blurb: 'For freelancers & small teams',
      featured: true,
      features: [
        'Everything in Free, unlimited tasks',
        'Files up to 200 MB & batch processing',
        'OCR, Compare & PDF to Markdown',
        'Password protection & form creation',
        'Priority processing',
      ],
      cta: 'Go Pro',
    },
    {
      id: 'business',
      name: 'Business',
      monthly: 1999,
      blurb: 'For offices that live in PDFs',
      features: [
        'Everything in Pro',
        '5 team seats included',
        'AI Summarizer & Translate PDF',
        'PDF/A archiving',
        'Shared workspaces & admin controls',
      ],
      cta: 'Contact sales',
    },
  ],
};

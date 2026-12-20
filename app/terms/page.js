import { SITE_URL } from '../../lib/site';
import Link from 'next/link';

export function generateMetadata() {
  return {
    title: 'Terms of Use',
    description:
      'The terms that apply when you use MyPDF Tools — free online PDF tools that run in your browser.',
    alternates: { canonical: `${SITE_URL}/terms` },
  };
}

export default function TermsPage() {
  return (
    <div className="wrap">
      <section className="tool-head">
        <h1>Terms of Use</h1>
        <p>Last updated: December 6, 2026. By using MyPDF Tools you agree to these terms.</p>
      </section>

      <div className="legal-doc">
        <h2>The service</h2>
        <p>
          MyPDF Tools provides browser-based tools for working with PDF and related files — merging,
          splitting, converting, compressing, signing and similar tasks. All processing happens on
          your own device; we do not receive, store or have access to your files (see the{' '}
          <Link href="/privacy">Privacy Policy</Link>).
        </p>

        <h2>Free and Premium tools</h2>
        <p>
          Most tools are free to use. Some tools are marked Premium and may require a paid plan once
          checkout opens; until then, Premium gates are shown as they will appear at launch and no
          payment is taken through this site. Prices shown on the <Link href="/premium">Premium page</Link>{' '}
          are introductory and may change before launch.
        </p>

        <h2>Your responsibilities</h2>
        <ul>
          <li>Only process files you own or have the right to modify.</li>
          <li>
            Check every output file before relying on it — conversions can simplify complex layouts,
            and you are responsible for verifying the result, especially for legal, financial or
            official documents.
          </li>
          <li>Keep your own copies of important files; because nothing is uploaded, we cannot recover a file for you.</li>
          <li>Do not use the tools for unlawful purposes or attempt to disrupt the site.</li>
        </ul>

        <h2>No warranty</h2>
        <p>
          The tools are provided &quot;as is&quot;. We work to keep them accurate and available, but we
          do not guarantee that every file will convert perfectly or that the service will be
          uninterrupted. To the maximum extent permitted by law, we are not liable for losses arising
          from use of the tools or their output.
        </p>

        <h2>Intellectual property</h2>
        <p>
          The site, its design and its code belong to MyPDF Tools. Your documents remain entirely
          yours — using a tool gives us no rights over your files or their contents.
        </p>

        <h2>Changes</h2>
        <p>
          We may update these terms as the service grows. The current version will always be on this
          page with its date; continuing to use the site after an update means you accept the new terms.
        </p>

        <h2>Contact</h2>
        <p>
          Questions about these terms can be raised through the contact options on the{' '}
          <Link href="/">homepage</Link>.
        </p>
      </div>
    </div>
  );
}

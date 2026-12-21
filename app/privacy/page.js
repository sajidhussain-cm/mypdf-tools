import { SITE_URL } from '../../lib/site';
import Link from 'next/link';

export function generateMetadata() {
  return {
    title: 'Privacy Policy',
    description:
      'How MyPDF Tools handles your information. Free tools run in your browser, so your files are never uploaded to a server.',
    alternates: { canonical: `${SITE_URL}/privacy` },
  };
}

export default function PrivacyPage() {
  return (
    <div className="wrap">
      <section className="tool-head">
        <h1>Privacy Policy</h1>
        <p>Last updated: December 21, 2026. Written in plain language, because policies should be readable.</p>
      </section>

      <div className="legal-doc">
        <h2>The short version</h2>
        <p>
          The free MyPDF Tools tools run entirely in your own browser. The files you open, merge, split,
          convert or sign with them are processed on your device and are <strong>never uploaded to our servers</strong>.
          We could not look at them even if we wanted to. When you close the tab, the file data is gone.
          Tools marked Premium are not part of the free in-browser set; if a Premium tool ever needs
          server-side processing, this page will say so before that tool opens.
        </p>

        <h2>What we collect</h2>
        <ul>
          <li>
            <strong>Your files:</strong> nothing. Files are read by your browser only, processed locally
            with JavaScript, and never transmitted to us or any third party.
          </li>
          <li>
            <strong>Accounts:</strong> visitors do not create accounts on MyPDF Tools, so we hold no
            names, email addresses or passwords for tool users.
          </li>
          <li>
            <strong>Basic technical logs:</strong> like every website, our hosting provider may record
            standard request data (pages visited, browser type, approximate region) to keep the site
            running and secure. This is not linked to your documents.
          </li>
        </ul>

        <h2>Cookies</h2>
        <p>
          MyPDF Tools does not set advertising or tracking cookies for visitors. A single strictly
          necessary session cookie is used only in the site-owner administration area to keep the
          owner signed in; it is never used to profile visitors. If advertising is introduced on the
          site in future, this policy will be updated first to describe the cookies involved and how
          to opt out.
        </p>

        <h2>Third-party services</h2>
        <p>
          The site is hosted on Vercel, and its fonts and libraries are served with the site itself.
          One exception: the OCR tool downloads its language pack from a public content delivery
          network the first time you use it. That download brings code and language data to your
          browser; your document is not sent anywhere. Because free-tool processing happens on your
          device, no document data is shared with any third party.
        </p>

        <h2>Your choices</h2>
        <p>
          Because we do not store your files or personal data, there is nothing to export or delete.
          You can clear your browser&apos;s site data at any time; the tools will keep working.
        </p>

        <h2>Changes to this policy</h2>
        <p>
          If how the site works changes in a way that affects your privacy, we will update this page
          and change the date at the top before the change takes effect.
        </p>

        <h2>Related pages</h2>
        <p>
          See also our <Link href="/terms">Terms of Use</Link> and the{' '}
          <Link href="/#tools">full list of tools</Link>.
        </p>
      </div>
    </div>
  );
}

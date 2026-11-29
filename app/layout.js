import './globals.css';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { getSettings, mergeTools } from '../lib/settings';

// Admin edits re-render the public pages within about a minute.
export const revalidate = 60;

export async function generateMetadata() {
  const settings = await getSettings();
  return {
    title: {
      default: `${settings.siteName} — Free Online PDF Tools`,
      template: `%s | ${settings.siteName}`,
    },
    description: settings.description,
    icons: { icon: '/favicon.svg' },
  };
}

export default async function RootLayout({ children }) {
  const settings = await getSettings();
  const tools = mergeTools(settings);
  return (
    <html lang="en">
      <body>
        <Header siteName={settings.siteName} />
        <main>{children}</main>
        <Footer siteName={settings.siteName} tagline={settings.tagline} tools={tools} />
      </body>
    </html>
  );
}

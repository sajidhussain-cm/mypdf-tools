import './globals.css';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { SITE_NAME, SITE_DESCRIPTION } from '../lib/site';

export const metadata = {
  title: { default: `${SITE_NAME} — Free Online PDF Tools`, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  icons: { icon: '/favicon.svg' },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}

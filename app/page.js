import HomeClient from '../components/HomeClient';
import { getSettings, mergeTools } from '../lib/settings';
import { SITE_URL } from '../lib/site';

export const metadata = {
  alternates: { canonical: SITE_URL },
};

export default async function HomePage() {
  const settings = await getSettings();
  const tools = mergeTools(settings).filter((t) => t.enabled);
  return <HomeClient tools={tools} settings={settings} />;
}

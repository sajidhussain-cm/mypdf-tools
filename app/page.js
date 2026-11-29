import HomeClient from '../components/HomeClient';
import { getSettings, mergeTools } from '../lib/settings';

export default async function HomePage() {
  const settings = await getSettings();
  const tools = mergeTools(settings).filter((t) => t.enabled);
  return <HomeClient tools={tools} settings={settings} />;
}

import SiteEditor from "../../../components/admin/SiteEditor";

export const metadata = {
  title: "Admin — Site & content",
  robots: { index: false, follow: false },
};

export default function AdminSitePage() {
  return <SiteEditor />;
}

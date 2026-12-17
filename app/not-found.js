import Link from "next/link";

export const metadata = {
  title: "Page not found | MyPDF Tools",
  description: "This page does not exist. All the free PDF tools are on the home page.",
};

export default function NotFound() {
  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: "72px 20px", textAlign: "center" }}>
      <p style={{ fontSize: 56, fontWeight: 800, margin: "0 0 8px" }}>404</p>
      <h1 style={{ fontSize: 28, margin: "0 0 12px" }}>Page not found</h1>
      <p style={{ lineHeight: 1.6, margin: "0 0 28px" }}>This page does not exist. All the free PDF tools are on the home page.</p>
      <Link
        href="/"
        style={{
          display: "inline-block",
          padding: "12px 24px",
          border: "2px solid currentColor",
          borderRadius: 999,
          fontWeight: 700,
        }}
      >
        Back to the tools
      </Link>
    </main>
  );
}

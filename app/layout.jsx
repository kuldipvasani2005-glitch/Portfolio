import "./globals.css";
import Navbar from "./Navbar";

export const metadata = {
  title: "Kuldip Vasani | Full-Stack Web Developer",
  description:
    "Single-page portfolio of Kuldip Vasani — Full-Stack Web Developer in Surat, India crafting thoughtful interfaces and scalable backend systems with React, Next.js, Node.js, NestJS, and PostgreSQL.",
  keywords: [
    "Kuldip Vasani",
    "Full-Stack Web Developer",
    "Next.js Developer",
    "NestJS Developer",
    "React Developer",
    "Surat",
    "Portfolio",
  ],
  authors: [{ name: "Kuldip Vasani" }],
  creator: "Kuldip Vasani",
  openGraph: {
    title: "Kuldip Vasani | Full-Stack Web Developer",
    description:
      "Full-Stack Web Developer building responsive web interfaces and dependable backend systems with React, Next.js, Node.js, NestJS, and PostgreSQL.",
    type: "website",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "Kuldip Vasani | Full-Stack Web Developer",
    description:
      "Full-Stack Web Developer building modern web applications with React, Next.js, Node.js, NestJS, and PostgreSQL.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#111111",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <Navbar />
        <main>{children}</main>
      </body>
    </html>
  );
}

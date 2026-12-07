import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Moneta — Personal Finance",
  description: "A calmer, clearer view of your money.",
  applicationName: "Moneta"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
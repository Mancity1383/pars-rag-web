import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast";

export const metadata: Metadata = {
  title: {
    default: "Pars RAG",
    template: "%s · Pars RAG",
  },
  description:
    "Local Persian-English enterprise document RAG with grounded citations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <body className="font-sans antialiased">
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: "#1c222e",
              color: "#e5e7eb",
              border: "1px solid #374151",
            },
          }}
        />
      </body>
    </html>
  );
}

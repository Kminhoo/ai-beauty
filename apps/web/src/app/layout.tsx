import "./globals.css";
import { AuthSessionProvider } from "@/providers/auth-session-provider";

export const metadata = {
  title: "AI Avatar Web",
  description: "Next.js 16 + shadcn/ui",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground antialiased">
        <AuthSessionProvider>{children}</AuthSessionProvider>
      </body>
    </html>
  );
}

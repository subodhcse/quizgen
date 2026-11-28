// ============================================================
// FILE: app/layout.tsx  (ROOT LAYOUT)
// KAAM: Yeh poori website ka bahari dhancha (frame) hai. Har page
//       isi ke andar dikhta hai.
// INTERVIEW NOTE: Next.js App Router mein layout.tsx har page ko
//       wrap karta hai, aur <html>/<body> yahin define hote hain.
// ============================================================

import type { Metadata } from "next";
// IMPORTANT: Yeh line globals.css (Tailwind) ko poori site mein load
// karti hai. Iske bina saari styling gayab ho jaati hai.
import "./globals.css";

// Metadata = browser tab ka title aur description
export const metadata: Metadata = {
  title: "AI Quiz Generator",
  description: "Generate and take AI-powered quizzes",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode; // children = jo bhi page abhi khula hai
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
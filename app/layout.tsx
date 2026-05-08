import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "ระบบบันทึกข้อมูลผู้ผ่านการทดสอบมาตรฐานฝีมือแรงงานแห่งชาติ",
  description: "วิทยาลัยการอาชีพลอง Long Industrial and Community Education College"
};

export default function RootLayout({
  children
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}

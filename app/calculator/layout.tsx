import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Material Calculator",
  description: "A mobile-first Material Design calculator.",
};

export default function CalculatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

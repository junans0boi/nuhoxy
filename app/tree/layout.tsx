import { AdGuard } from "@/components/tree/AdGuard";

export default function TreeLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <AdGuard />
      {children}
    </>
  );
}

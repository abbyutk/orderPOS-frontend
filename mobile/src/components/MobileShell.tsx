import { ReactNode } from "react";
import { BottomNav } from "@/components/BottomNav";

export function MobileShell({
  children,
  showNav = true,
  className = "",
}: {
  children: ReactNode;
  showNav?: boolean;
  className?: string;
}) {
  return (
    <div className={`mx-auto min-h-screen max-w-md bg-cream ${className}`}>
      <div className={showNav ? "pb-24" : ""}>{children}</div>
      {showNav && <BottomNav />}
    </div>
  );
}

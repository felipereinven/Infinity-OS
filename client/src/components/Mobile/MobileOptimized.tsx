import { ReactNode } from "react";
import { useIsMobile, useIsStandalone } from "@/hooks/useIsMobile";
import { cn } from "@/lib/utils";

interface MobileOptimizedProps {
  children: ReactNode;
  className?: string;
}

export function MobileContainer({ children, className }: MobileOptimizedProps) {
  const isMobile = useIsMobile();
  const isStandalone = useIsStandalone();

  return (
    <div className={cn(
      "w-full",
      isMobile && "px-4 py-3",
      isStandalone && "pt-safe-area-inset-top pb-safe-area-inset-bottom",
      className
    )}>
      {children}
    </div>
  );
}

export function MobileCard({ children, className }: MobileOptimizedProps) {
  const isMobile = useIsMobile();

  return (
    <div className={cn(
      "bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700",
      isMobile ? "p-4 mx-2 mb-3" : "p-6 m-4",
      className
    )}>
      {children}
    </div>
  );
}

export function MobileGrid({ children, className }: MobileOptimizedProps) {
  const isMobile = useIsMobile();

  return (
    <div className={cn(
      "grid gap-4",
      isMobile ? "grid-cols-1 px-2" : "grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
      className
    )}>
      {children}
    </div>
  );
}

export function MobileButton({ children, className, ...props }: any) {
  const isMobile = useIsMobile();

  return (
    <button
      className={cn(
        "font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2",
        isMobile ? "px-4 py-3 text-base min-h-[48px]" : "px-4 py-2 text-sm",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
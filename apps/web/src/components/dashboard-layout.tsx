"use client";

import { Sidebar } from "@/components/sidebar";
import { Loader2 } from "lucide-react";

export function DashboardLayout({ 
  children, 
  isLoading, 
  loadingText = "Loading..." 
}: { 
  children?: React.ReactNode, 
  isLoading?: boolean, 
  loadingText?: string 
}) {
  if (isLoading) {
    return (
      <div className="flex h-screen bg-background text-foreground font-sans overflow-hidden">
        <Sidebar />
        <div className="flex-1 flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
          <p className="text-zinc-400">{loadingText}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background text-foreground font-sans overflow-hidden">
      <Sidebar />
      <div className="flex-1 overflow-auto p-4 md:p-8">
        {children}
      </div>
    </div>
  );
}

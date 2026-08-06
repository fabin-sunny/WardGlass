"use client";

import { useSession } from "next-auth/react";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Users, Loader2, UserPlus, Shield, Settings, Mail } from "lucide-react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function TeamPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/");
    }
  }, [status, router]);

  if (status === "unauthenticated") return null;

  return (
    <DashboardLayout 
      isLoading={status === "loading"} 
      loadingText="Loading team..."
    >
        <div className="max-w-[1200px] mx-auto space-y-8">
          <header className="flex items-center justify-between border-b border-[var(--color-glass-border)] pb-6">
            <div>
              <h1 className="text-3xl font-bold tracking-tight mb-2 text-foreground flex items-center gap-3">
                <Users className="w-8 h-8 text-primary" />
                Team Management
              </h1>
              <p className="text-zinc-400">Manage who has access to your workspace and security scans.</p>
            </div>
            <button className="flex items-center gap-2 px-4 py-2.5 bg-primary text-on-primary font-bold rounded-lg hover:bg-primary-dim transition-all shadow-[0_0_15px_rgba(16,185,129,0.2)]">
              <UserPlus className="w-4 h-4" />
              Invite Member
            </button>
          </header>

          <div className="grid gap-6">
            <div className="bg-[rgba(255,255,255,0.02)] backdrop-blur-[12px] border border-[var(--color-glass-border)] rounded-xl overflow-hidden">
              <div className="p-6 border-b border-[var(--color-glass-border)] flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <Shield className="w-5 h-5 text-primary" />
                    Active Members
                  </h2>
                  <p className="text-sm text-zinc-400 mt-1">Users currently in your workspace</p>
                </div>
              </div>
              <div className="divide-y divide-[var(--color-glass-border)]">
                {/* Current User */}
                <div className="p-6 flex items-center justify-between hover:bg-[rgba(255,255,255,0.01)] transition-colors">
                  <div className="flex items-center gap-4">
                    {session?.user?.image ? (
                      <img src={session.user.image} alt="Avatar" className="w-12 h-12 rounded-full border border-primary/50" />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-primary/20 border border-primary/50 flex items-center justify-center">
                        <span className="text-primary font-bold text-lg">{session?.user?.name?.[0] || "?"}</span>
                      </div>
                    )}
                    <div>
                      <h3 className="font-bold text-white flex items-center gap-2">
                        {session?.user?.name}
                        <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-primary/20 text-primary border border-primary/30">
                          Owner
                        </span>
                      </h3>
                      <div className="flex items-center gap-1.5 text-sm text-zinc-400 mt-1">
                        <Mail className="w-3.5 h-3.5" />
                        {session?.user?.email || "GitHub User"}
                      </div>
                    </div>
                  </div>
                  <button className="p-2 text-zinc-500 hover:text-white transition-colors rounded-lg hover:bg-[rgba(255,255,255,0.05)]">
                    <Settings className="w-5 h-5" />
                  </button>
                </div>
                
                {/* Placeholder Member */}
                <div className="p-6 flex items-center justify-between hover:bg-[rgba(255,255,255,0.01)] transition-colors opacity-60">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center">
                      <span className="text-zinc-400 font-bold text-lg">A</span>
                    </div>
                    <div>
                      <h3 className="font-bold text-white flex items-center gap-2">
                        Alice Security
                        <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-zinc-800 text-zinc-300 border border-zinc-700">
                          Viewer
                        </span>
                      </h3>
                      <div className="flex items-center gap-1.5 text-sm text-zinc-400 mt-1">
                        <Mail className="w-3.5 h-3.5" />
                        alice@example.com (Pending)
                      </div>
                    </div>
                  </div>
                  <button className="text-sm font-medium text-orange-400 hover:text-orange-300 transition-colors border border-orange-400/20 bg-orange-400/10 px-3 py-1.5 rounded">
                    Resend Invite
                  </button>
                </div>
              </div>
            </div>
            
            <div className="bg-primary/5 border border-primary/20 rounded-xl p-6 flex items-start gap-4">
              <Shield className="w-6 h-6 text-primary shrink-0 mt-1" />
              <div>
                <h3 className="text-lg font-bold text-white mb-1">Enterprise Team Management (Coming Soon)</h3>
                <p className="text-zinc-400 text-sm leading-relaxed max-w-2xl">
                  Advanced RBAC (Role-Based Access Control), audit logs, and SSO integration are currently in development. You'll soon be able to assign granular permissions for who can initiate scans and view reports.
                </p>
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
  );
}

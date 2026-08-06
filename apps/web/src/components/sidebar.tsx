"use client";

import { useSession, signIn, signOut } from "next-auth/react";
import { ShieldCheck, LayoutDashboard, FolderGit2, History, Users, Settings, Plus, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Sidebar() {
  const { data: session } = useSession();
  const pathname = usePathname();

  const handleAuthRedirect = (e: React.MouseEvent, path: string) => {
    if (!session) {
      e.preventDefault();
      signIn("github");
    }
  };

  const navItemClass = (path: string) => {
    const isActive = pathname.startsWith(path);
    return `flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all ${
      isActive 
        ? "bg-[rgba(16,185,129,0.1)] text-primary border border-primary/20 shadow-[0_0_15px_rgba(16,185,129,0.05)]" 
        : "text-zinc-400 hover:text-zinc-200 hover:bg-[rgba(255,255,255,0.03)]"
    }`;
  };

  return (
    <aside className="w-64 border-r border-[var(--color-glass-border)] bg-[rgba(255,255,255,0.01)] flex flex-col h-screen shrink-0 hidden md:flex">
      <div className="p-6 border-b border-[var(--color-glass-border)]">
        <Link href="/" className="flex items-center gap-2 mb-6 hover:opacity-80 transition-opacity">
          <img src="/logo-cropped.png" alt="WardGlass Logo" className="h-10 w-auto object-contain drop-shadow-[0_0_15px_rgba(16,185,129,0.3)]" />
          <span className="text-xl font-bold text-white drop-shadow-[0_0_10px_rgba(16,185,129,0.3)] hidden sm:block">
            Ward<span className="text-primary">Glass</span>
          </span>
        </Link>
        <Link href="/" className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary hover:bg-primary-dim text-on-primary font-medium transition-all shadow-[0_0_15px_rgba(16,185,129,0.2)]">
          <Plus className="w-4 h-4" />
          New Scan
        </Link>
      </div>
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        <Link href="/scan" className={navItemClass("/scan")} >
          <LayoutDashboard className="w-5 h-5" />
          Dashboard
        </Link>
        <Link href="/repositories" className={navItemClass("/repositories")} onClick={(e) => handleAuthRedirect(e, "/repositories")}>
          <FolderGit2 className="w-5 h-5" />
          Repositories
        </Link>
        <Link href="/history" className={navItemClass("/history")} onClick={(e) => handleAuthRedirect(e, "/history")}>
          <History className="w-5 h-5" />
          Scan History
        </Link>
        <Link href="/team" className={navItemClass("/team")} onClick={(e) => handleAuthRedirect(e, "/team")}>
          <Users className="w-5 h-5" />
          Team
        </Link>
      </nav>
      
      <div className="p-4 border-t border-[var(--color-glass-border)]">
        {session ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3 px-2">
              {session.user?.image ? (
                <img src={session.user.image} alt="Avatar" className="w-9 h-9 rounded-full border border-primary/50" />
              ) : (
                <div className="w-9 h-9 rounded-full bg-primary/20 border border-primary/50 flex items-center justify-center">
                  <span className="text-primary font-bold text-sm">{session.user?.name?.[0] || "?"}</span>
                </div>
              )}
              <div className="flex flex-col overflow-hidden">
                <span className="text-sm font-medium text-zinc-200 truncate">{session.user?.name}</span>
                <span className="text-xs text-zinc-500 truncate">{session.user?.email || "GitHub User"}</span>
              </div>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all font-medium text-sm"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        ) : (
          <button
            onClick={() => signIn("github")}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-mono font-bold text-black bg-white border border-white/20 rounded-lg hover:bg-zinc-200 transition-all shadow-[0_0_15px_rgba(255,255,255,0.1)]"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.285 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
            </svg>
            Sign in with GitHub
          </button>
        )}
      </div>
    </aside>
  );
}

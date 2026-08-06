"use client";

import { useSession } from "next-auth/react";
import { DashboardLayout } from "@/components/dashboard-layout";
import { FolderGit2, Loader2, GitBranch, ExternalLink, ShieldCheck, Lock, Unlock, Zap } from "lucide-react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function RepositoriesPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [repos, setRepos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanningRepo, setScanningRepo] = useState<string | null>(null);
  const [scanningType, setScanningType] = useState<"quick" | "deep" | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/");
    }
    
    if (session && (session as any).accessToken) {
      fetch("https://api.github.com/user/repos?sort=updated&per_page=50", {
        headers: {
          Authorization: `Bearer ${(session as any).accessToken}`,
        },
      })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setRepos(data);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to fetch repos", err);
        setLoading(false);
      });
    }
  }, [session, status, router]);

  const handleScan = async (repoUrl: string, scanType: "quick" | "deep" = "quick") => {
    setScanningRepo(repoUrl);
    setScanningType(scanType);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json"
      };
      
      if (session && (session as any).accessToken) {
        headers["X-GitHub-Token"] = String((session as any).accessToken);
      }
      
      if (session?.user && (session.user as any).github_id) {
        headers["X-Github-Id"] = String((session.user as any).github_id);
      }

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/scans/`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          repo_url: repoUrl,
          include_dependency_scan: true,
          scan_type: scanType
        }),
      });
      const data = await res.json();
      if (data.scan_id) {
        router.push(`/scan/${data.scan_id}`);
      }
    } catch (err) {
      console.error(err);
      setScanningRepo(null);
      setScanningType(null);
    }
  };

  if (status === "unauthenticated") return null;

  return (
    <DashboardLayout 
      isLoading={status === "loading" || loading} 
      loadingText="Loading repositories..."
    >
        <div className="max-w-[1200px] mx-auto space-y-8">
          <header className="flex items-center justify-between border-b border-[var(--color-glass-border)] pb-6">
            <div>
              <h1 className="text-3xl font-bold tracking-tight mb-2 text-foreground flex items-center gap-3">
                <FolderGit2 className="w-8 h-8 text-primary" />
                Your Repositories
              </h1>
              <p className="text-zinc-400">Select a repository to initiate a security scan.</p>
            </div>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {repos.map(repo => (
              <div key={repo.id} className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[12px] border border-[var(--color-glass-border)] rounded-xl p-6 flex flex-col hover:border-primary/50 transition-all group">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-2 text-zinc-300 font-mono text-sm">
                    {repo.private ? <Lock className="w-4 h-4 text-orange-400" /> : <Unlock className="w-4 h-4 text-green-400" />}
                    {repo.private ? "Private" : "Public"}
                  </div>
                  <a href={repo.html_url} target="_blank" rel="noreferrer" className="text-zinc-500 hover:text-zinc-300 transition-colors">
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
                
                <h3 className="text-xl font-bold text-foreground mb-2 truncate" title={repo.full_name}>
                  {repo.name}
                </h3>
                <p className="text-sm text-zinc-400 line-clamp-2 mb-6 flex-1">
                  {repo.description || "No description provided."}
                </p>

                <div className="flex items-center gap-4 text-xs text-zinc-500 font-mono mb-6">
                  {repo.language && <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-400"></span>{repo.language}</span>}
                  <span className="flex items-center gap-1.5"><GitBranch className="w-3.5 h-3.5" />{repo.default_branch}</span>
                </div>

                <div className="flex flex-col gap-2 mt-auto">
                  <button
                    onClick={() => handleScan(repo.clone_url, "quick")}
                    disabled={scanningRepo === repo.clone_url}
                    className="w-full bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 hover:border-primary/50 px-4 py-2 rounded-lg font-medium transition-all flex flex-col items-center justify-center gap-1 disabled:opacity-50"
                  >
                    <div className="flex items-center gap-2">
                      {scanningRepo === repo.clone_url && scanningType === "quick" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                      <span>Quick Scan</span>
                    </div>
                    <span className="text-[10px] text-primary/70 font-mono tracking-wider">Completes in ~10 seconds</span>
                  </button>
                  <button
                    onClick={() => handleScan(repo.clone_url, "deep")}
                    disabled={scanningRepo === repo.clone_url}
                    className="w-full bg-[rgba(255,255,255,0.02)] hover:bg-[rgba(255,255,255,0.05)] text-zinc-300 border border-[var(--color-glass-border)] hover:border-zinc-500 px-4 py-2 rounded-lg font-medium transition-all flex flex-col items-center justify-center gap-1 disabled:opacity-50"
                  >
                    <div className="flex items-center gap-2">
                      {scanningRepo === repo.clone_url && scanningType === "deep" ? <Loader2 className="w-4 h-4 text-orange-400 animate-spin" /> : <ShieldCheck className="w-4 h-4 text-orange-400" />}
                      <span className="text-sm">Deep Scan</span>
                    </div>
                    <span className="text-[10px] text-zinc-500 font-mono tracking-wider">May take 5-10 minutes</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </DashboardLayout>
  );
}

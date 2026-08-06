"use client";

import { useSession } from "next-auth/react";
import { DashboardLayout } from "@/components/dashboard-layout";
import { FolderGit2, Loader2, GitBranch, ArrowRight, ShieldCheck, Zap, History } from "lucide-react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [repoUrl, setRepoUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [scanType, setScanType] = useState<"quick" | "deep">("quick");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/");
    }
  }, [status, router]);

  const handleScan = async (e: React.FormEvent, type: "quick" | "deep" = "quick") => {
    e.preventDefault();
    if (!repoUrl) return;

    setLoading(true);
    setScanType(type);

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
          scan_type: type
        }),
      });
      const data = await res.json();
      if (data.scan_id) {
        router.push(`/scan/${data.scan_id}`);
      }
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  if (status === "loading" || status === "unauthenticated") {
    return <DashboardLayout isLoading={true} loadingText="Loading dashboard..." />;
  }

  const firstName = session?.user?.name?.split(" ")[0] || "there";

  return (
    <DashboardLayout>
      <div className="max-w-[1100px] mx-auto pt-24 pb-12 px-4">
        
        {/* Welcome Banner */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[rgba(16,185,129,0.15)] to-transparent border border-[var(--color-glass-border)] p-8 md:p-12 mb-10 shadow-xl"
        >
          <div className="absolute top-[-50%] right-[-10%] w-64 h-64 bg-primary/20 blur-[80px] rounded-full pointer-events-none"></div>
          <div className="relative z-10">
            <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-white mb-4">
              Welcome back, <span className="text-primary">{firstName}</span>.
            </h1>
            <p className="text-zinc-400 text-lg max-w-2xl">
              Your security command center is ready. Initiate a new scan, explore your connected repositories, or review your recent security reports.
            </p>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Main Scan Input Card */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-[rgba(255,255,255,0.02)] backdrop-blur-[12px] border border-[var(--color-glass-border)] rounded-2xl p-8 shadow-xl flex flex-col"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 rounded-lg bg-primary/10 border border-primary/20 text-primary">
                <GitBranch className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Scan a Repository URL</h2>
                <p className="text-sm text-zinc-500 mt-1">Paste any public GitHub repository link below to begin.</p>
              </div>
            </div>
            
            <form className="flex flex-col gap-6 flex-1 justify-center" onSubmit={(e) => handleScan(e, "quick")}>
              <div className="w-full">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <ShieldCheck className="w-5 h-5 text-zinc-500" />
                  </div>
                  <input
                    type="url"
                    required
                    placeholder="https://github.com/username/repository"
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    className="w-full bg-black/40 border border-[var(--color-glass-border)] rounded-xl pl-12 pr-4 py-5 text-white placeholder-zinc-600 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all font-mono text-sm shadow-inner"
                  />
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4 w-full pt-2">
                <button
                  type="button"
                  disabled={loading || !repoUrl}
                  onClick={(e) => handleScan(e as any, "deep")}
                  className="flex-1 flex flex-col items-center justify-center gap-1.5 px-6 py-4 bg-[rgba(255,255,255,0.03)] border border-[var(--color-glass-border)] hover:bg-[rgba(255,255,255,0.08)] hover:border-zinc-500 text-zinc-300 rounded-xl transition-all font-medium disabled:opacity-50 group"
                >
                  <div className="flex items-center gap-2">
                    {loading && scanType === "deep" ? <Loader2 className="w-4 h-4 animate-spin text-orange-400" /> : <ShieldCheck className="w-4 h-4 text-orange-400 group-hover:scale-110 transition-transform" />}
                    Deep Scan
                  </div>
                  <span className="text-[10px] text-zinc-500 font-mono tracking-widest uppercase">Takes 5-10 mins</span>
                </button>

                <button
                  type="submit"
                  disabled={loading || !repoUrl}
                  className="flex-1 flex flex-col items-center justify-center gap-1.5 px-6 py-4 bg-primary hover:bg-primary-dim text-on-primary rounded-xl transition-all font-medium disabled:opacity-50 shadow-[0_0_20px_rgba(16,185,129,0.15)] hover:shadow-[0_0_20px_rgba(16,185,129,0.3)] group"
                >
                  <div className="flex items-center gap-2">
                    {loading && scanType === "quick" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4 group-hover:scale-110 transition-transform" />}
                    Quick Scan
                  </div>
                  <span className="text-[10px] text-black/60 font-mono tracking-widest uppercase">~10 seconds</span>
                </button>
              </div>
            </form>
          </motion.div>

          {/* Quick Action Cards */}
          <div className="flex flex-col gap-6">
            
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Link 
                href="/repositories"
                className="block bg-[rgba(255,255,255,0.02)] backdrop-blur-[12px] border border-[var(--color-glass-border)] rounded-2xl p-6 hover:bg-[rgba(255,255,255,0.04)] hover:border-primary/40 transition-all group shadow-xl h-full"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 group-hover:scale-110 transition-transform">
                    <FolderGit2 className="w-6 h-6" />
                  </div>
                  <ArrowRight className="w-5 h-5 text-zinc-600 group-hover:text-primary transition-colors group-hover:translate-x-1" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Your Repositories</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Browse and select from your connected GitHub repositories for a one-click security scan.
                </p>
              </Link>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
            >
              <Link 
                href="/history"
                className="block bg-[rgba(255,255,255,0.02)] backdrop-blur-[12px] border border-[var(--color-glass-border)] rounded-2xl p-6 hover:bg-[rgba(255,255,255,0.04)] hover:border-orange-500/40 transition-all group shadow-xl h-full"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="p-3 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-400 group-hover:scale-110 transition-transform">
                    <History className="w-6 h-6" />
                  </div>
                  <ArrowRight className="w-5 h-5 text-zinc-600 group-hover:text-orange-400 transition-colors group-hover:translate-x-1" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Explore Reports</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  View past security scans, analyze vulnerabilities, and track your code's health over time.
                </p>
              </Link>
            </motion.div>

          </div>
        </div>

      </div>
    </DashboardLayout>
  );
}

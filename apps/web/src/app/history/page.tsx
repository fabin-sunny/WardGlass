"use client";

import { useSession } from "next-auth/react";
import { DashboardLayout } from "@/components/dashboard-layout";
import { History, Loader2, ShieldAlert, ShieldCheck, AlertTriangle } from "lucide-react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function HistoryPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [scans, setScans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/");
    }
    
    if (status === "authenticated") {
      const headers: Record<string, string> = {
        "Content-Type": "application/json"
      };
      
      if (session?.user && (session.user as any).github_id) {
        headers["X-Github-Id"] = String((session.user as any).github_id);
      }

      fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/scans/`, {
        headers
      })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setScans(data);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to fetch scans", err);
        setLoading(false);
      });
    }
  }, [session, status, router]);

  const getScoreColor = (score: number | null) => {
    if (score === null) return "text-zinc-500";
    if (score >= 80) return "text-green-400";
    if (score >= 50) return "text-orange-400";
    return "text-red-400";
  };

  const getStatusIcon = (scanStatus: string) => {
    if (scanStatus === "completed") return <ShieldCheck className="w-5 h-5 text-green-400" />;
    if (scanStatus === "failed") return <ShieldAlert className="w-5 h-5 text-red-400" />;
    if (scanStatus === "running" || scanStatus === "queued") return <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />;
    return <AlertTriangle className="w-5 h-5 text-zinc-400" />;
  };

  if (status === "unauthenticated") return null;

  return (
    <DashboardLayout 
      isLoading={status === "loading" || loading} 
      loadingText="Loading scan history..."
    >
        <div className="max-w-[1200px] mx-auto space-y-8">
          <header className="flex items-center justify-between border-b border-[var(--color-glass-border)] pb-6">
            <div>
              <h1 className="text-3xl font-bold tracking-tight mb-2 text-foreground flex items-center gap-3">
                <History className="w-8 h-8 text-primary" />
                Scan History
              </h1>
              <p className="text-zinc-400">Review your past security scans across all repositories.</p>
            </div>
          </header>

          <div className="bg-[rgba(255,255,255,0.02)] backdrop-blur-[12px] border border-[var(--color-glass-border)] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[rgba(255,255,255,0.03)] border-b border-[var(--color-glass-border)] text-zinc-400 font-mono uppercase tracking-widest text-xs">
                  <tr>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Repository</th>
                    <th className="px-6 py-4">Type</th>
                    <th className="px-6 py-4">Score</th>
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-glass-border)]">
                  {scans.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-zinc-500 italic">
                        No scans found. Start by scanning a repository.
                      </td>
                    </tr>
                  ) : (
                    scans.map(scan => (
                      <tr key={scan.id} className="hover:bg-[rgba(255,255,255,0.02)] transition-colors">
                        <td className="px-6 py-4 flex items-center gap-3 font-medium capitalize">
                          {getStatusIcon(scan.status)}
                          {scan.status}
                        </td>
                        <td className="px-6 py-4 font-mono font-medium text-zinc-200">
                          {scan.repo_name}
                        </td>
                        <td className="px-6 py-4 capitalize text-zinc-300">
                          <span className={`px-2 py-1 rounded text-xs border ${scan.scan_type === 'deep' ? 'bg-orange-500/10 text-orange-400 border-orange-500/20' : 'bg-primary/10 text-primary border-primary/20'}`}>
                            {scan.scan_type || "quick"}
                          </span>
                        </td>
                        <td className={`px-6 py-4 font-mono font-bold text-lg ${getScoreColor(scan.overall_score)}`}>
                          {scan.overall_score !== null ? scan.overall_score : "-"}
                        </td>
                        <td className="px-6 py-4 text-zinc-400 font-mono text-xs">
                          {scan.started_at ? new Date(scan.started_at).toLocaleString(undefined, {
                            dateStyle: "medium",
                            timeStyle: "short"
                          }) : "-"}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Link href={`/scan/${scan.id}`} className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 hover:border-primary/50 rounded-md font-mono text-xs uppercase tracking-wider font-bold transition-all">
                            View Report
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </DashboardLayout>
  );
}

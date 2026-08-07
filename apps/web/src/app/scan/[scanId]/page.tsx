"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Loader2, ShieldCheck, ShieldAlert, Bug, Code, AlertTriangle, CheckCircle, FileText, LayoutDashboard, FolderGit2, History, Users, Settings, Plus, LogOut, ArrowLeft } from "lucide-react";
import React, { useState } from "react";
import { useSession, signIn, signOut } from "next-auth/react";
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, AreaChart, Area } from "recharts";
import { Sidebar } from "@/components/sidebar";
import * as Diff from "diff";

const CodePane = ({ code, startLine, targetLineStart, targetLineEnd, isFix = false, originalCode }: { code: string, startLine: number, targetLineStart?: number, targetLineEnd?: number, isFix?: boolean, originalCode?: string }) => {
  // Normalize line endings and trim trailing newlines
  const cleanCode = React.useMemo(() => code.replace(/\r\n/g, '\n').replace(/^\n+|\n+$/g, ''), [code]);
  const cleanOrig = React.useMemo(() => originalCode ? originalCode.replace(/\r\n/g, '\n').replace(/^\n+|\n+$/g, '') : '', [originalCode]);

  const changedLines = React.useMemo(() => {
    const changes = new Set<number>();
    if (isFix && cleanOrig) {
      const diffResults = Diff.diffLines(cleanOrig, cleanCode, { ignoreWhitespace: true });
      let currentLineIdx = 0;
      
      diffResults.forEach(part => {
        // diffLines sometimes omits count, calculate by newlines + 1 (if it doesn't end in newline)
        // A safer way is to split the part.value by newline and remove trailing empty string
        const partLines = part.value.split('\n');
        if (partLines.length > 0 && partLines[partLines.length - 1] === '') {
            partLines.pop();
        }
        const lineCount = part.count || partLines.length;

        if (part.added) {
          for (let i = 0; i < lineCount; i++) {
            changes.add(currentLineIdx + i);
          }
          currentLineIdx += lineCount;
        } else if (!part.removed) {
          currentLineIdx += lineCount;
        }
      });
    }
    return changes;
  }, [cleanCode, cleanOrig, isFix]);

  const lines = cleanCode.split('\n');
  
  return (
    <div className="font-mono text-[13px] leading-relaxed py-2">
      <div className="min-w-max">
        {lines.map((line, idx) => {
        const lineNum = startLine + idx;
        const isTarget = targetLineStart !== undefined && targetLineEnd !== undefined 
          ? (lineNum >= targetLineStart && lineNum <= targetLineEnd)
          : (targetLineStart === lineNum);
          
        let bgClass = "hover:bg-[rgba(255,255,255,0.03)] backdrop-blur-[12px]";
        let textClass = "text-zinc-300";
        
        let isBonusFix = false;

        if (!isFix && isTarget) {
          bgClass = "bg-[rgba(239,68,68,0.1)] border-l-2 border-red-500/50";
          textClass = "text-red-300";
        } else if (isFix && changedLines.has(idx)) {
           bgClass = "bg-[var(--color-emerald-glow)] border-l-2 border-primary/50";
           textClass = "text-primary";
           if (!isTarget) isBonusFix = true;
        }
        return (
          <div key={idx} className={`flex px-2 py-0 w-full items-center ${bgClass}`}>
            <div className="w-10 flex-shrink-0 text-zinc-500 text-right pr-3 select-none border-r border-[var(--color-glass-border)] mr-4 py-0.5">
              {lineNum}
            </div>
            <div className={`whitespace-pre flex-1 py-0.5 ${textClass}`}>{line || " "}</div>
            {isBonusFix && (
              <div className="ml-4 flex-shrink-0">
                <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-primary/20 text-primary border border-primary/30 uppercase tracking-widest shadow-[0_0_10px_rgba(16,185,129,0.2)] flex items-center gap-1">
                  Bonus Fix ✨
                </span>
              </div>
            )}
          </div>
        );
      })}
      </div>
    </div>
  );
};




export default function ScanPage() {
  const params = useParams();
  const scanId = params.scanId as string;
  const [expandedFinding, setExpandedFinding] = useState<number | null>(null);
  const [isCodeSectionOpen, setIsCodeSectionOpen] = useState(false);
  const [isDepSectionOpen, setIsDepSectionOpen] = useState(false);

  const { data: scan, isLoading, error } = useQuery({
    queryKey: ["scan", scanId],
    queryFn: async () => {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/scans/${scanId}`);
      if (!res.ok) throw new Error("Failed to fetch scan");
      return res.json();
    },
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data && (data.status === "queued" || data.status === "running")) {
        return 2000;
      }
      return false;
    },
  });

  if (isLoading) {
    return (
      <div className="flex h-screen bg-background text-foreground font-sans overflow-hidden">
        <Sidebar />
        <div className="flex-1 flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
          <p className="text-zinc-400">Loading scan results...</p>
        </div>
      </div>
    );
  }

  if (error || !scan || scan.status === "not_found") {
    return (
      <div className="flex h-screen bg-background text-foreground font-sans overflow-hidden">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center text-red-400">
          <p>Error loading scan results or scan not found.</p>
        </div>
      </div>
    );
  }

  if (scan.status === "queued" || scan.status === "running") {
    return (
      <div className="flex h-screen bg-background text-foreground font-sans overflow-hidden">
        <Sidebar />
        <div className="flex-1 flex flex-col items-center justify-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary mb-6" />
          <h2 className="text-2xl font-bold mb-2 capitalize">{scan.scan_type || "Quick"} Scan Analysis in Progress</h2>
          <p className="text-zinc-400 max-w-md text-center">
            We are currently cloning the repository and running static analysis. This may take a few moments...
          </p>
        </div>
      </div>
    );
  }

  if (scan.status === "failed") {
    return (
      <div className="flex h-screen bg-background text-foreground font-sans overflow-hidden">
        <Sidebar />
        <div className="flex-1 flex flex-col items-center justify-center p-4">
          <ShieldAlert className="w-16 h-16 text-red-500 mb-6" />
          <h2 className="text-2xl font-bold text-red-400 mb-4">Scan Failed</h2>
          <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-6 max-w-2xl w-full text-center mb-8">
            <p className="text-red-300 font-mono text-sm break-words whitespace-pre-wrap">{scan.error || "An unknown error occurred during the scan."}</p>
          </div>
          <Link 
            href="/"
            className="flex items-center gap-2 px-6 py-3 bg-primary text-background font-medium rounded-md hover:bg-primary/90 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const getMappedSeverity = (rawSev: string) => {
    const s = (rawSev || "INFO").toUpperCase();
    if (s === "ERROR" || s === "CRITICAL") return "HIGH";
    if (s === "WARNING") return "MEDIUM";
    return s;
  };

  const formatRuleName = (ruleId: string, toolSource: string) => {
    if (toolSource === "trivy" || (ruleId && ruleId.toLowerCase().startsWith("trivy"))) {
      return "Outdated Dependencies";
    }
    
    if (!ruleId) return "Security Issue";
    
    const parts = ruleId.split('.');
    const lastPart = parts[parts.length - 1];
    
    return lastPart
      .split(/[-_]/)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  };

  const severityCounts: Record<string, number> = {
    HIGH: 0,
    MEDIUM: 0,
    LOW: 0,
    INFO: 0
  };
  
  const categories: Record<string, number> = {
    "Dependencies": 0,
    "Injection": 0,
    "XSS": 0,
    "Auth & Secrets": 0,
    "Network / Web": 0,
    "Cryptography": 0,
    "Code Quality": 0
  };

  const findings = scan.findings || [];
  findings.forEach((f: any) => {
    const sev = getMappedSeverity(f.severity);
    if (severityCounts[sev] !== undefined) {
      severityCounts[sev]++;
    } else {
      severityCounts["INFO"]++;
    }

    // Categorize for the Radar chart
    const ruleId = (f.rule_id || "").toLowerCase();
    
    if (ruleId.startsWith("cve") || ruleId.includes("trivy")) {
      categories["Dependencies"]++;
    } else if (ruleId.includes("xss") || ruleId.includes("cross-site")) {
      categories["XSS"]++;
    } else if (ruleId.includes("sql") || ruleId.includes("injection") || ruleId.includes("command")) {
      categories["Injection"]++;
    } else if (ruleId.includes("auth") || ruleId.includes("jwt") || ruleId.includes("token") || ruleId.includes("secret") || ruleId.includes("password")) {
      categories["Auth & Secrets"]++;
    } else if (ruleId.includes("cors") || ruleId.includes("csrf") || ruleId.includes("header") || ruleId.includes("cookie")) {
      categories["Network / Web"]++;
    } else if (ruleId.includes("crypto") || ruleId.includes("hash") || ruleId.includes("cipher") || ruleId.includes("tls") || ruleId.includes("ssl")) {
      categories["Cryptography"]++;
    } else {
      categories["Code Quality"]++;
    }
  });


  const chartData = [
    "Dependencies",
    "Injection",
    "XSS",
    "Auth & Secrets",
    "Network / Web",
    "Cryptography",
    "Code Quality"
  ].map(subject => ({
    subject,
    count: categories[subject] || 0,
    fullMark: Math.max(5, findings.length)
  }));

  const sanitizeFilePath = (path: string) => {
    const match = path.match(/\/tmp\/wardglass_scans\/scan_[^\/]+\/(.+)/);
    let cleanPath = match ? match[1] : path;
    if (cleanPath.startsWith('./')) cleanPath = cleanPath.substring(2);
    return cleanPath;
  };

  const severityOrder: Record<string, number> = { HIGH: 0, MEDIUM: 1, LOW: 2, INFO: 3 };
  
  const sortedFindings = [...findings].sort((a: any, b: any) => {
    const sevA = getMappedSeverity(a.severity);
    const sevB = getMappedSeverity(b.severity);
    const orderA = severityOrder[sevA] ?? 4;
    const orderB = severityOrder[sevB] ?? 4;
    return orderA - orderB;
  });

  const codeFindings = sortedFindings.filter((f: any) => f.tool_source !== "trivy" && !(f.rule_id || "").toLowerCase().startsWith("cve"));
  const dependencyFindings = sortedFindings.filter((f: any) => f.tool_source === "trivy" || (f.rule_id || "").toLowerCase().startsWith("cve"));

  const renderFindingCard = (finding: any, idx: number, isDependency: boolean) => {
    const isExpanded = expandedFinding === idx;
    const severity = getMappedSeverity(finding.severity);
    const cleanFilePath = sanitizeFilePath(finding.file_path);
    
    let sevColor = "bg-slate-500/20 text-zinc-400 border-slate-500/30";
    if (severity === "HIGH") sevColor = "bg-[rgba(239,68,68,0.1)] text-red-400 border-red-500/30 shadow-[0_0_10px_rgba(239,68,68,0.1)]";
    else if (severity === "MEDIUM") sevColor = "bg-[rgba(245,158,11,0.1)] text-orange-400 border-orange-500/30 shadow-[0_0_10px_rgba(245,158,11,0.1)]";
    else if (severity === "LOW" || severity === "INFO") sevColor = "bg-[rgba(59,130,246,0.1)] text-blue-400 border-blue-500/30 shadow-[0_0_10px_rgba(59,130,246,0.1)]";

    return (
      <div key={idx} className="border border-[var(--color-glass-border)] bg-[rgba(0,0,0,0.2)] rounded-lg overflow-hidden">
        <div 
          className="p-4 hover:bg-[rgba(0,0,0,0.4)] transition-colors cursor-pointer flex justify-between items-center"
          onClick={() => setExpandedFinding(isExpanded ? null : idx)}
        >
          <div>
            <div className="flex items-center gap-3 mb-1">
              <span className={`px-2 py-0.5 rounded text-xs font-mono uppercase tracking-wider border ${sevColor}`}>
                {severity}
              </span>
              <span className="text-sm text-zinc-400 font-mono">
                {cleanFilePath}{!isDependency && `:${finding.line_start}`}
              </span>
            </div>
            <h4 className="font-medium text-lg mt-2">{formatRuleName(finding.rule_id, finding.tool_source)}</h4>
          </div>
          <button className="text-xs text-primary hover:text-primary-dim px-4 py-2 border border-[var(--color-glass-border)] hover:border-primary/50 bg-[rgba(16,185,129,0.05)] rounded-md whitespace-nowrap ml-4 font-mono uppercase tracking-wider transition-all">
            {isExpanded ? "Hide Details" : "View Details"}
          </button>
        </div>
        
        {isExpanded && (
          <div className="p-6 bg-[rgba(0,0,0,0.4)] border-t border-[var(--color-glass-border)] space-y-6 text-sm">
            {finding.explanation_beginner && finding.explanation_beginner !== "N/A" && (
              <div className="bg-[rgba(250,204,21,0.1)] border border-yellow-500/20 rounded-lg p-4 shadow-[0_0_20px_rgba(250,204,21,0.05)]">
                <h5 className="font-semibold text-yellow-400 mb-2 flex items-center gap-2 font-mono uppercase tracking-widest text-xs">
                  💡 What went wrong?
                </h5>
                <p className="text-zinc-300 leading-relaxed text-base">{finding.explanation_beginner}</p>
              </div>
            )}

            {finding.explanation_technical && finding.explanation_technical !== "N/A" && (
              <div>
                <h5 className="font-semibold text-zinc-300 flex items-center gap-2 mb-2 font-mono uppercase tracking-widest text-xs">
                  <AlertTriangle className="w-4 h-4 text-orange-500" /> Technical Details
                </h5>
                <p className="text-zinc-400 leading-relaxed">{finding.explanation_technical}</p>
              </div>
            )}

            {isDependency ? (
              <div className="mt-6 border border-[var(--color-glass-border)] rounded-lg overflow-hidden bg-[rgba(0,0,0,0.3)]">
                <div className="bg-[rgba(255,255,255,0.03)] border-b border-[var(--color-glass-border)] px-4 py-3 flex items-center justify-between">
                  <div className="text-sm font-mono flex items-center gap-2">
                    <FileText className="w-4 h-4 text-primary" />
                    <span className="text-zinc-200 font-bold">Suggested Fix</span>
                  </div>
                </div>
                <div className="p-4 text-primary font-mono whitespace-pre-wrap">
                  {finding.suggested_fix_diff || finding.context || "Upgrade the package to a secure version."}
                </div>
              </div>
            ) : (
              (finding.context || finding.suggested_fix_diff) && (
                <div className="mt-6 border border-[var(--color-glass-border)] rounded-lg overflow-hidden bg-[rgba(0,0,0,0.3)]">
                  <div className="bg-[rgba(255,255,255,0.03)] border-b border-[var(--color-glass-border)] px-4 py-3 flex items-center justify-between">
                    <div className="text-sm font-mono flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-400" />
                      <div>
                        <span className="text-zinc-500">{cleanFilePath.includes('/') ? cleanFilePath.substring(0, cleanFilePath.lastIndexOf('/') + 1) : ''}</span>
                        <span className="text-zinc-200 font-bold">{cleanFilePath.split('/').pop()}</span>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
                    <div className="flex flex-col overflow-hidden">
                      <div className="bg-red-500/10 text-red-400 text-xs px-4 py-2 border-b border-[var(--color-glass-border)] font-semibold uppercase tracking-wider flex items-center gap-2 justify-between">
                        <span>Original File</span>
                        <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-300">L{finding.line_start}</span>
                      </div>
                      <div className="flex-1 overflow-auto max-h-[500px] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent">
                        {finding.context ? (
                          <CodePane 
                            code={finding.context} 
                            startLine={Math.max(1, finding.line_start - 15)} 
                            targetLineStart={finding.line_start}
                            targetLineEnd={finding.line_end || finding.line_start}
                          />
                        ) : (
                          <div className="p-4 text-zinc-500 text-sm italic">No context available</div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col overflow-hidden">
                      <div className="bg-green-500/10 text-primary text-xs px-4 py-2 border-b border-[var(--color-glass-border)] font-semibold uppercase tracking-wider flex items-center gap-2">
                        Suggested Fix
                      </div>
                      <div className="flex-1 overflow-auto max-h-[500px] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent">
                        {finding.suggested_fix_diff ? (
                          <CodePane 
                            code={finding.suggested_fix_diff} 
                            originalCode={finding.context}
                            startLine={Math.max(1, finding.line_start - 15)} 
                            isFix={true} 
                          />
                        ) : (
                          <div className="p-4 text-zinc-500 text-sm italic">No fix available</div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex h-screen bg-background text-foreground font-sans overflow-hidden">
      <Sidebar />
      <div className="flex-1 overflow-auto p-4 md:p-8">
      <div className="max-w-[1800px] mx-auto space-y-8">
        <header className="flex items-center justify-between border-b border-[var(--color-glass-border)] pb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2 text-foreground">
              {scan.repo_name ? `${scan.repo_name.split('/').pop()} Scan Results` : "Scan Results"}
            </h1>
            <p className="text-zinc-400 font-mono text-sm">ID: {scanId}</p>
          </div>
          <div className="flex gap-2">
            {scan.detected_stack?.map((tech: string) => (
              <span key={tech} className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-sm border border-blue-500/20 capitalize">
                {tech}
              </span>
            ))}
          </div>
        </header>

        {/* Main Dashboard Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          
          {/* LEFT COLUMN */}
          <div className="col-span-1 flex flex-col gap-6">
            {/* Security Score */}
            <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[12px] border border-[var(--color-glass-border)] rounded-xl p-6 flex flex-col items-center justify-center flex-1 min-h-[260px]">
              <div className="relative w-40 h-40 flex flex-col items-center justify-center">
                <svg className="w-full h-full transform -rotate-90 overflow-visible" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="45" fill="none" stroke="var(--color-glass-border)" strokeWidth="10" />
                  <circle 
                    cx="50" cy="50" r="45" fill="none" 
                    stroke={scan.overall_score >= 80 ? "var(--color-primary)" : scan.overall_score >= 50 ? "#f59e0b" : "#ef4444"}
                    style={{ filter: `drop-shadow(0 0 8px ${scan.overall_score >= 80 ? 'var(--color-primary)' : scan.overall_score >= 50 ? '#f59e0b' : '#ef4444'})` }} 
                    strokeWidth="10" 
                    strokeDasharray={`${Math.max(0, scan.overall_score) * 2.82} 282`} 
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-4xl font-bold text-foreground font-mono">{scan.overall_score}</span>
                  <span className="text-[10px] text-zinc-400 uppercase tracking-widest mt-1 font-mono">Security Score</span>
                </div>
              </div>
            </div>

            {/* Radar Chart */}
            <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[12px] border border-[var(--color-glass-border)] rounded-xl p-6 h-[260px]">
              <h3 className="text-xs uppercase tracking-widest font-mono text-zinc-400 mb-2">Risk Radar</h3>
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={chartData}>
                  <PolarGrid stroke="var(--color-glass-border)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 10, fontFamily: 'var(--font-mono)' }} />
                  <Radar name="Findings" dataKey="count" stroke="var(--color-primary)" fill="var(--color-primary)" fillOpacity={0.15} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="col-span-1 lg:col-span-3 flex flex-col gap-6">
            {/* Top Metrics Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Total Findings */}
              <div className="bg-[rgba(255,255,255,0.02)] backdrop-blur-[12px] border border-[var(--color-glass-border)] rounded-xl p-6 relative overflow-hidden group hover:border-white/20 transition-all">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-zinc-500 to-transparent opacity-50"></div>
                <div className="flex justify-between items-start mb-4">
                  <span className="text-xs uppercase tracking-widest text-zinc-400 font-mono">Total Findings</span>
                  <Bug className="w-5 h-5 text-zinc-500" />
                </div>
                <div className="text-5xl font-bold text-foreground font-mono">{findings.length}</div>
              </div>

              {/* High Risk */}
              <div className="bg-[rgba(239,68,68,0.03)] backdrop-blur-[12px] border border-red-500/20 rounded-xl p-6 relative overflow-hidden group hover:border-red-500/40 transition-all shadow-[0_4px_30px_rgba(239,68,68,0.05)]">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-500 to-transparent"></div>
                <div className="flex justify-between items-start mb-4">
                  <span className="text-xs uppercase tracking-widest text-red-400/80 font-mono">High Risk</span>
                  <ShieldAlert className="w-5 h-5 text-red-400" />
                </div>
                <div className="text-5xl font-bold text-red-400 font-mono drop-shadow-[0_0_15px_rgba(239,68,68,0.5)]">{severityCounts.HIGH}</div>
              </div>

              {/* Medium Risk */}
              <div className="bg-[rgba(245,158,11,0.03)] backdrop-blur-[12px] border border-orange-500/20 rounded-xl p-6 relative overflow-hidden group hover:border-orange-500/40 transition-all shadow-[0_4px_30px_rgba(245,158,11,0.05)]">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 to-transparent"></div>
                <div className="flex justify-between items-start mb-4">
                  <span className="text-xs uppercase tracking-widest text-orange-400/80 font-mono">Medium Risk</span>
                  <AlertTriangle className="w-5 h-5 text-orange-400" />
                </div>
                <div className="text-5xl font-bold text-orange-400 font-mono drop-shadow-[0_0_15px_rgba(245,158,11,0.5)]">{severityCounts.MEDIUM}</div>
              </div>

              {/* Low Risk */}
              <div className="bg-[rgba(59,130,246,0.03)] backdrop-blur-[12px] border border-blue-500/20 rounded-xl p-6 relative overflow-hidden group hover:border-blue-500/40 transition-all shadow-[0_4px_30px_rgba(59,130,246,0.05)]">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-transparent"></div>
                <div className="flex justify-between items-start mb-4">
                  <span className="text-xs uppercase tracking-widest text-blue-400/80 font-mono">Low Risk</span>
                  <ShieldCheck className="w-5 h-5 text-blue-400" />
                </div>
                <div className="text-5xl font-bold text-blue-400 font-mono drop-shadow-[0_0_15px_rgba(59,130,246,0.5)]">{severityCounts.LOW + severityCounts.INFO}</div>
              </div>
            </div>

            {/* New History Area Chart Area */}
            <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[12px] border border-[var(--color-glass-border)] rounded-xl p-6 flex-1 min-h-[300px]">
              <h3 className="text-sm uppercase tracking-widest font-mono text-zinc-400 mb-6">Security Score History</h3>
              <ResponsiveContainer width="100%" height="90%">
                <AreaChart data={scan.history || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-glass-border)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 10, fontFamily: 'var(--font-mono)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 10, fontFamily: 'var(--font-mono)' }} axisLine={false} tickLine={false} domain={['auto', 'auto']} />
                  <Tooltip 
                    cursor={{stroke: 'rgba(255,255,255,0.1)', strokeWidth: 1}}
                    contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: '1px solid var(--color-glass-border)', borderRadius: '8px', fontFamily: 'var(--font-mono)' }} 
                  />
                  <Area type="monotone" dataKey="score" stroke="var(--color-primary)" strokeWidth={2} fillOpacity={1} fill="url(#colorScore)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Findings List */}
        <div className="bg-[rgba(255,255,255,0.03)] backdrop-blur-[12px] border border-[var(--color-glass-border)] rounded-lg p-6">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
            <Bug className="w-5 h-5 text-red-400" />
            Detailed Vulnerabilities
          </h3>
          
          {sortedFindings.length === 0 ? (
            <div className="text-center p-8 border border-[var(--color-glass-border)] rounded-lg bg-[rgba(0,0,0,0.2)]">
              <ShieldCheck className="w-12 h-12 text-green-500 mx-auto mb-4" />
              <h4 className="text-lg font-medium">No vulnerabilities found!</h4>
              <p className="text-zinc-400">Great job writing secure code.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Code Issues Accordion */}
              <div className="border border-[var(--color-glass-border)] rounded-lg overflow-hidden bg-[rgba(255,255,255,0.03)] backdrop-blur-[12px]">
                <button 
                  className="w-full px-6 py-4 flex items-center justify-between hover:bg-[rgba(255,255,255,0.03)] backdrop-blur-[12px] transition-colors"
                  onClick={() => setIsCodeSectionOpen(!isCodeSectionOpen)}
                >
                  <div className="flex items-center gap-3">
                    <Code className="w-5 h-5 text-blue-400" />
                    <h4 className="text-lg font-semibold">Code Issues</h4>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="bg-red-500/20 text-red-400 font-bold px-3 py-1 rounded-full text-sm">
                      {codeFindings.length}
                    </span>
                    <span className="text-zinc-400 text-sm">{isCodeSectionOpen ? "▲" : "▼"}</span>
                  </div>
                </button>
                {isCodeSectionOpen && (
                  <div className="p-6 border-t border-[var(--color-glass-border)] space-y-4 bg-[rgba(0,0,0,0.2)]">
                    {codeFindings.length === 0 ? (
                      <p className="text-zinc-400 italic text-center py-4">No code vulnerabilities found.</p>
                    ) : (
                      codeFindings.map((finding, idx) => renderFindingCard(finding, idx, false))
                    )}
                  </div>
                )}
              </div>

              {/* Dependency Issues Accordion */}
              <div className="border border-[var(--color-glass-border)] rounded-lg overflow-hidden bg-[rgba(255,255,255,0.03)] backdrop-blur-[12px]">
                <button 
                  className="w-full px-6 py-4 flex items-center justify-between hover:bg-[rgba(255,255,255,0.03)] backdrop-blur-[12px] transition-colors"
                  onClick={() => setIsDepSectionOpen(!isDepSectionOpen)}
                >
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="w-5 h-5 text-orange-400" />
                    <h4 className="text-lg font-semibold">Dependency Issues</h4>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="bg-orange-500/20 text-orange-400 font-bold px-3 py-1 rounded-full text-sm">
                      {dependencyFindings.length}
                    </span>
                    <span className="text-zinc-400 text-sm">{isDepSectionOpen ? "▲" : "▼"}</span>
                  </div>
                </button>
                {isDepSectionOpen && (
                  <div className="p-6 border-t border-[var(--color-glass-border)] space-y-4 bg-[rgba(0,0,0,0.2)]">
                    {dependencyFindings.length === 0 ? (
                      <p className="text-zinc-400 italic text-center py-4">No dependency vulnerabilities found.</p>
                    ) : (
                      dependencyFindings.map((finding, idx) => renderFindingCard(finding, idx + 10000, true))
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}

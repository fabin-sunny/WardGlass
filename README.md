# Wardglass

Wardglass is an open-source, free-forever AI-assisted security scanner that analyzes public or private GitHub repositories against the OWASP Top 10. 

## Core Architecture
- **Frontend**: Next.js 14+ (App Router), Tailwind CSS, shadcn/ui, Monaco Editor, Recharts.
- **Backend**: FastAPI, PostgreSQL, Redis, arq, SQLAlchemy.
- **Pipeline**:
  1. Static Triage (Semgrep, Gitleaks, Trivy).
  2. Context Extraction (tree-sitter).
  3. LLM Explanation (Grok).

## Local Development
1. Run `docker-compose up -d` to start PostgreSQL and Redis.
2. In `apps/api`, run FastAPI server.
3. In `apps/web`, run Next.js server.
4. Or use `pnpm run dev` at the root.

*Currently scaffolded: Frontend UI, Backend core APIs, DB models.*

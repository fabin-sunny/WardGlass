<div align="center">
  <h1>WardGlass</h1>
  <p>An open-source, AI-assisted security scanner that analyzes public or private GitHub repositories against the OWASP Top 10.</p>
</div>

<hr/>

## 🛡️ What is WardGlass?

**WardGlass** is a modern security scanning platform designed to give developers quick and deep insights into their codebase vulnerabilities. It combines the power of static analysis tools with an AI-driven explanation engine to not only find security flaws but also explain them in a beginner-friendly way and offer actionable code fixes.

## ✨ Features

- **Dual-Scan Engine**:
  - **Quick Scan**: Uses `Semgrep` to quickly identify common vulnerabilities and code smells.
  - **Deep Scan**: Runs an intensive suite of tools including `Bandit`, `Gitleaks`, and `Trivy` alongside AI-driven context extraction to find complex logic flaws, hardcoded secrets, and dependency vulnerabilities.
- **AI-Powered Insights**: Get technical explanations, beginner-friendly analogies, and git-diff style code fixes for every vulnerability.
- **Modern Dashboard**: A beautiful, glassmorphism-inspired UI for managing repositories and viewing scan histories.
- **Comprehensive Reporting**: View detailed breakdown of issues mapped directly to the OWASP Top 10.

## 🏗️ Architecture

- **Frontend**: Next.js 16 (App Router), React, Tailwind CSS, shadcn/ui.
- **Backend**: Python, FastAPI, SQLAlchemy, PostgreSQL.
- **Security Pipeline**: Semgrep, Trivy, Bandit, Gitleaks, Groq API.

## 🚀 Getting Started

### Prerequisites

Ensure you have the following installed:
- [Node.js](https://nodejs.org/) & [pnpm](https://pnpm.io/)
- [Python 3.11+](https://www.python.org/)
- [Docker](https://www.docker.com/) (for PostgreSQL and Redis)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/fabin-sunny/WardGlass.git
   cd WardGlass
   ```

2. **Start the Database**
   ```bash
   docker-compose up -d
   ```

3. **Install Dependencies**
   Install frontend and backend dependencies using the pnpm workspace:
   ```bash
   pnpm install
   ```

4. **Environment Variables**
   - Copy `apps/api/.env.example` to `apps/api/.env` and fill in your DB URL and Groq API Key.

5. **Run the Application**
   Start both the frontend and backend servers simultaneously:
   ```bash
   pnpm run dev
   ```

The web dashboard will be available at `http://localhost:3000` and the API documentation at `http://localhost:8000/docs`.

## 📜 License

WardGlass is released under the [MIT License](LICENSE). Feel free to use, modify, and distribute it as you see fit.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request or open an Issue to help improve WardGlass.

import NextAuth, { NextAuthOptions } from "next-auth";
import GithubProvider from "next-auth/providers/github";

export const authOptions: NextAuthOptions = {
  providers: [
    GithubProvider({
      clientId: process.env.GITHUB_ID || "",
      clientSecret: process.env.GITHUB_SECRET || "",
      authorization: { params: { scope: "read:user user:email repo" } },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === "github") {
        try {
          // Sync user to FastAPI backend
          await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/auth/sync`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-backend-secret": process.env.BACKEND_SECRET || "dev_secret",
            },
            body: JSON.stringify({
              github_id: account.providerAccountId,
              username: user.name || (profile as any)?.login || "unknown",
              avatar_url: user.image,
            }),
          });
        } catch (error) {
          console.error("Failed to sync user to backend:", error);
        }
      }
      return true;
    },
    async jwt({ token, account }) {
      // Persist the OAuth access_token to the token right after signin
      if (account) {
        token.accessToken = account.access_token;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        // Expose providerAccountId in session for frontend if needed
        (session.user as any).github_id = token.sub;
        (session as any).accessToken = token.accessToken;
      }
      return session;
    },
  },
  session: {
    strategy: "jwt",
  },
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };

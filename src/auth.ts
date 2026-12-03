import NextAuth from 'next-auth';
import GitHub from 'next-auth/providers/github';

export const githubOwner = 'XIAOZHUXUEJAVA';
const githubOwnerId = '81864199';

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [GitHub],
  trustHost: true,
  pages: { signIn: '/admin', error: '/admin' },
  session: { strategy: 'jwt', maxAge: 60 * 60 * 12 },
  callbacks: {
    signIn: ({ account }) => account?.provider === 'github' && account.providerAccountId === githubOwnerId,
    jwt({ token, account }) {
      if (account?.provider === 'github') token.githubAccountId = account.providerAccountId;
      return token;
    },
    session({ session, token }) {
      return { ...session, isBlogOwner: token.githubAccountId === githubOwnerId };
    },
  },
});

export async function isBlogAdmin() {
  if (!process.env.AUTH_SECRET || !process.env.AUTH_GITHUB_ID || !process.env.AUTH_GITHUB_SECRET) return false;
  const session = await auth();
  return session !== null && 'isBlogOwner' in session && session.isBlogOwner === true;
}

import { connection } from 'next/server';
import { EnvHttpProxyAgent, fetch as fetchWithDispatcher } from 'undici';
import { githubUsername, type GitHubActivityData } from '@/data/github-activity';

const dispatcher = new EnvHttpProxyAgent();

const query = `
  query($login: String!) {
    user(login: $login) {
      repositories(privacy: PUBLIC, ownerAffiliations: OWNER) {
        totalCount
      }
      contributionsCollection {
        contributionCalendar {
          weeks {
            contributionDays {
              date
              contributionCount
              weekday
            }
          }
        }
      }
    }
  }
`;

type CalendarDay = { date: string; contributionCount: number; weekday: number };

type GraphQLResponse = {
  data?: {
    user: {
      repositories: { totalCount: number };
      contributionsCollection: {
        contributionCalendar: { weeks: { contributionDays: CalendarDay[] }[] };
      };
    } | null;
  };
  errors?: unknown[];
};

const dateInShanghai = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function currentStreak(days: CalendarDay[], today: string) {
  const counts = new Map(days.map(({ date, contributionCount }) => [date, contributionCount]));
  const date = new Date(`${today}T00:00:00Z`);
  if (!counts.get(today)) date.setUTCDate(date.getUTCDate() - 1);

  let streak = 0;
  while (counts.get(date.toISOString().slice(0, 10))) {
    streak += 1;
    date.setUTCDate(date.getUTCDate() - 1);
  }
  return streak;
}

function unavailable() {
  return Response.json({ message: 'GitHub activity unavailable' }, {
    status: 503,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export async function GET() {
  await connection();
  const token = process.env.GITHUB_ACTIVITY_TOKEN;
  if (!token) return unavailable();

  try {
    const response = await fetchWithDispatcher('https://api.github.com/graphql', {
      dispatcher,
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, variables: { login: githubUsername } }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return unavailable();

    const result: GraphQLResponse = await response.json();
    const user = result.data?.user;
    if (!user || result.errors?.length) return unavailable();

    const { weeks } = user.contributionsCollection.contributionCalendar;
    const today = dateInShanghai.format(new Date());
    const calendar = weeks
      .map(({ contributionDays }) => contributionDays.filter(({ date }) => date <= today))
      .filter((days) => days.length > 0);
    if (!calendar.length) return unavailable();

    const recentWeeks = calendar.slice(-46);
    const recentDays = recentWeeks.flat();
    const nonZeroCounts = recentDays.map((day) => day.contributionCount)
      .filter((count) => count > 0)
      .sort((a, b) => a - b);
    const quartiles = [0.25, 0.5, 0.75].map((p) => nonZeroCounts[Math.ceil(nonZeroCounts.length * p) - 1]);

    const activity: GitHubActivityData = {
      weeks: recentWeeks.map((week) => week.map(({ date, contributionCount, weekday }) => ({
        date,
        count: contributionCount,
        weekday,
        level: contributionCount ? 1 + quartiles.filter((cutoff) => contributionCount > cutoff).length : 0,
      }))),
      total: recentDays.reduce((total, day) => total + day.contributionCount, 0),
      streak: currentStreak(calendar.flat(), today),
      publicRepos: user.repositories.totalCount,
    };

    return Response.json(activity, {
      headers: {
        'Cache-Control': 'public, max-age=0, must-revalidate',
        'Netlify-CDN-Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  } catch {
    return unavailable();
  }
}

import siteMetadata from './siteMetadata';

export const githubUsername = new URL(siteMetadata.github).pathname.split('/')[1];
export const githubActivityWeeks = 46;

export type GitHubActivityDay = {
  date: string;
  count: number;
  weekday: number;
  level: number;
};

export type GitHubActivityData = {
  weeks: GitHubActivityDay[][];
  total: number;
  streak: number;
  publicRepos: number;
};

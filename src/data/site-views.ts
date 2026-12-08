import projectsData from './projectsData';

export const siteViewPages = [
  '/', '/archive', '/projects', '/career', '/about',
  ...projectsData.map(({ slug }) => `/projects/${slug}`),
];

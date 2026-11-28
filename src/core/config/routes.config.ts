export const ROUTES = {
  schedule: '/schedule',
  draft: '/draft',
  compare: '/compare',
  requests: '/requests',
  history: '/history',
  completed: '/completed',
  fund: '/fund',
  fundHistory: '/fund-history',
  estimate: '/estimate',
  actual: '/actual',
  enter: '/enter',
  account: '/account',
  members: '/members',
  location: '/location',
  reset: '/reset',
  notifications: '/notifications',
  guide: '/guide',
} as const;

export type RouteKey = keyof typeof ROUTES;

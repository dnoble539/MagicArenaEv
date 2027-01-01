import type { RouterHistory } from 'vue-router'
import { createRouter } from 'vue-router'
import CreateEventPage from '@/pages/CreateEventPage.vue'
import EventDetailPage from '@/pages/EventDetailPage.vue'
import NotFoundPage from '@/pages/NotFoundPage.vue'
import OverviewPage from '@/pages/OverviewPage.vue'

export const createAppRouter = (history: RouterHistory) =>
  createRouter({
    history,
    // Der angekündigte Ersatz ist noch experimentell.
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    scrollBehavior: (_to, _from, savedPosition) => savedPosition ?? { top: 0 },
    routes: [
      { path: '/', name: 'overview', component: OverviewPage },
      { path: '/events/new', name: 'create', component: CreateEventPage },
      {
        path: '/events/:id(\\d+)',
        name: 'detail',
        component: EventDetailPage,
        props: (route) => ({ eventId: Number(route.params['id']) }),
      },
      { path: '/:path(.*)*', name: 'notFound', component: NotFoundPage },
    ],
  })

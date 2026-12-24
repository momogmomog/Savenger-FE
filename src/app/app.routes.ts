import { Routes } from '@angular/router';
import { AppRoutingPath } from './app-routing.path';
import { TabsPage } from './ui/tabs/tabs/tabs.page';
import { ListBudgetsComponent } from './ui/budget/list-budgets/list-budgets.component';
import { ListTransactionsComponent } from './ui/transaction/list-transactions/list-transactions.component';
import { ListAnalyticsComponent } from './ui/analytics/list-analytics/list-analytics.component';
import { ListRevisionsComponent } from './ui/revision/list-revisions/list-revisions.component';

const tab1Routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./ui/tabs/tab1/tab1.page').then((m) => m.Tab1Page),
    children: [
      {
        path: '',
        component: ListRevisionsComponent,
        children: [],
      },
    ],
  },
];

const tab2Routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./ui/tabs/tab2/tab2.page').then((m) => m.Tab2Page),
    children: [
      {
        path: '',
        component: ListAnalyticsComponent,
        children: [],
      },
    ],
  },
];

const tab3Routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./ui/tabs/tab3/tab3.page').then((m) => m.Tab3Page),
    children: [
      {
        path: '',
        component: ListTransactionsComponent,
        children: [],
      },
    ],
  },
];

const tab4Routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./ui/tabs/tab4/tab4.page').then((m) => m.Tab4Page),
    children: [
      {
        path: '',
        component: ListBudgetsComponent,
        children: [],
      },
    ],
  },
];

const tab5Routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./ui/tabs/tab5/tab5.page').then((m) => m.Tab5Page),
  },
];

export const routes: Routes = [
  {
    path: AppRoutingPath.TABS.path,
    component: TabsPage,
    children: [
      {
        path: AppRoutingPath.TAB_1_REVISIONS.path,
        title: 'Revisions',
        children: tab1Routes,
      },
      {
        path: AppRoutingPath.TAB_2_ANALYTICS.path,
        title: 'Analytics',
        children: tab2Routes,
      },
      {
        path: AppRoutingPath.TAB_3_TRANSACTIONS.path,
        title: 'Transactions',
        children: tab3Routes,
      },
      {
        path: AppRoutingPath.TAB_4_BUDGETS.path,
        title: 'Budgets',
        children: tab4Routes,
      },
      {
        path: AppRoutingPath.TAB_5_PROFILE.path,
        title: 'Profile',
        children: tab5Routes,
      },
      {
        path: '',
        redirectTo: AppRoutingPath.TAB_1_REVISIONS.absolutePath,
        pathMatch: 'full',
      },
    ],
  },
  {
    path: '',
    redirectTo: AppRoutingPath.TAB_1_REVISIONS.absolutePath,
    pathMatch: 'full',
  },
  {
    path: AppRoutingPath.LOGIN.path,
    loadChildren: () =>
      import('./ui/login/login.component').then((m) => m.LOGIN_ROUTES),
  },
  {
    path: AppRoutingPath.REGISTER.path,
    loadChildren: () =>
      import('./ui/register/register.component').then((m) => m.REGISTER_ROUTES),
  },
  {
    path: '**',
    title: 'Page Not Found',
    loadChildren: () =>
      import('./ui/not-found/not-found.component').then(
        (m) => m.NOT_FOUND_ROUTES,
      ),
  },
];

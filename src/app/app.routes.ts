import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Pokédex',
    loadComponent: () => import('./features/list/list').then((m) => m.ListPage),
  },
  {
    path: 'pokemon/:id',
    title: 'Detalhes do Pokémon',
    loadComponent: () => import('./features/detail/detail').then((m) => m.DetailPage),
  },
  {
    path: 'comparar',
    title: 'Comparar Pokémon',
    loadComponent: () => import('./features/compare/compare').then((m) => m.ComparePage),
  },
  {
    path: 'equipe',
    title: 'Minha equipe',
    loadComponent: () => import('./features/team/team').then((m) => m.TeamPage),
  },
  { path: '**', redirectTo: '' },
];

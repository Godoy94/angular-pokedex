import { Injectable, computed, signal } from '@angular/core';

export const TEAM_KEY = 'pokedex-team';
export const FAVORITES_KEY = 'pokedex-favorites';
export const MAX_TEAM = 6;

const loadIds = (key: string): number[] => {
  try {
    const raw = localStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((n): n is number => Number.isInteger(n) && n > 0) : [];
  } catch {
    return [];
  }
};

const saveIds = (key: string, ids: number[]) => {
  try {
    localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    /* armazenamento indisponível */
  }
};

export type TeamResult = 'added' | 'removed' | 'full';

@Injectable({ providedIn: 'root' })
export class TeamService {
  readonly team = signal<number[]>(loadIds(TEAM_KEY).slice(0, MAX_TEAM));
  readonly favorites = signal<number[]>(loadIds(FAVORITES_KEY));
  readonly teamCount = computed(() => this.team().length);
  readonly isTeamFull = computed(() => this.team().length >= MAX_TEAM);

  isInTeam(id: number) {
    return this.team().includes(id);
  }

  isFavorite(id: number) {
    return this.favorites().includes(id);
  }

  /** Adiciona/remove da equipe; retorna o resultado para feedback na UI. */
  toggleTeam(id: number): TeamResult {
    const current = this.team();
    let result: TeamResult;
    let next: number[];
    if (current.includes(id)) {
      next = current.filter((x) => x !== id);
      result = 'removed';
    } else if (current.length >= MAX_TEAM) {
      return 'full';
    } else {
      next = [...current, id];
      result = 'added';
    }
    this.team.set(next);
    saveIds(TEAM_KEY, next);
    return result;
  }

  toggleFavorite(id: number) {
    const current = this.favorites();
    const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
    this.favorites.set(next);
    saveIds(FAVORITES_KEY, next);
  }

  clearTeam() {
    this.team.set([]);
    saveIds(TEAM_KEY, []);
  }
}

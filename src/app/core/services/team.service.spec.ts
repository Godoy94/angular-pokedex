import { TestBed } from '@angular/core/testing';
import { FAVORITES_KEY, MAX_TEAM, TEAM_KEY, TeamService } from './team.service';
import { THEME_KEY, ThemeService } from './theme.service';

describe('TeamService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  const create = () => {
    TestBed.resetTestingModule();
    return TestBed.inject(TeamService);
  };

  it('começa vazio', () => {
    const s = create();
    expect(s.team()).toEqual([]);
    expect(s.favorites()).toEqual([]);
  });

  it('adiciona e remove da equipe', () => {
    const s = create();
    expect(s.toggleTeam(25)).toBe('added');
    expect(s.isInTeam(25)).toBe(true);
    expect(s.toggleTeam(25)).toBe('removed');
    expect(s.isInTeam(25)).toBe(false);
  });

  it('limita a equipe a 6 Pokémon', () => {
    const s = create();
    for (let i = 1; i <= MAX_TEAM; i++) expect(s.toggleTeam(i)).toBe('added');
    expect(s.isTeamFull()).toBe(true);
    expect(s.toggleTeam(7)).toBe('full');
    expect(s.teamCount()).toBe(6);
    expect(s.toggleTeam(3)).toBe('removed');
    expect(s.toggleTeam(7)).toBe('added');
  });

  it('persiste equipe e favoritos no localStorage e recarrega', () => {
    const s = create();
    s.toggleTeam(1);
    s.toggleTeam(4);
    s.toggleFavorite(25);
    expect(JSON.parse(localStorage.getItem(TEAM_KEY)!)).toEqual([1, 4]);
    expect(JSON.parse(localStorage.getItem(FAVORITES_KEY)!)).toEqual([25]);

    const again = create();
    expect(again.team()).toEqual([1, 4]);
    expect(again.favorites()).toEqual([25]);
  });

  it('alterna favoritos sem limite', () => {
    const s = create();
    for (let i = 1; i <= 10; i++) s.toggleFavorite(i);
    expect(s.favorites()).toHaveLength(10);
    s.toggleFavorite(5);
    expect(s.favorites()).toHaveLength(9);
  });

  it('limpa a equipe', () => {
    const s = create();
    s.toggleTeam(1);
    s.clearTeam();
    expect(s.team()).toEqual([]);
    expect(JSON.parse(localStorage.getItem(TEAM_KEY)!)).toEqual([]);
  });

  it('ignora dados corrompidos no localStorage', () => {
    localStorage.setItem(TEAM_KEY, '{nao é json');
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(['a', -3, 2.5, 7]));
    const s = create();
    expect(s.team()).toEqual([]);
    expect(s.favorites()).toEqual([7]);
  });

  it('corta equipe salva com mais de 6 itens', () => {
    localStorage.setItem(TEAM_KEY, JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8]));
    expect(create().team()).toHaveLength(6);
  });
});

describe('ThemeService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('restaura o tema salvo', () => {
    localStorage.setItem(THEME_KEY, 'dark');
    const t = TestBed.inject(ThemeService);
    TestBed.tick();
    expect(t.theme()).toBe('dark');
    expect(document.documentElement.dataset['theme']).toBe('dark');
  });

  it('alterna e persiste', () => {
    localStorage.setItem(THEME_KEY, 'light');
    const t = TestBed.inject(ThemeService);
    t.toggle();
    TestBed.tick();
    expect(t.theme()).toBe('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
    t.toggle();
    TestBed.tick();
    expect(t.theme()).toBe('light');
  });
});

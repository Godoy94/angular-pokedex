import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { FAVORITES_KEY, TEAM_KEY, TeamService } from '../../core/services/team.service';
import { pokemonFixture } from '../../testing/fixtures';
import { TeamPage } from './team';

describe('TeamPage', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  const flushCards = () => {
    for (const req of http.match((r) => /\/pokemon\/\d+$/.test(r.url))) {
      const id = Number(req.request.url.split('/').pop());
      req.flush(pokemonFixture(id, `mon${id}`, ['water']));
    }
  };

  it('mostra 6 espaços vazios e nenhum favorito', async () => {
    const fixture = TestBed.createComponent(TeamPage);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.team-slot')).toHaveLength(6);
    expect(el.textContent).toContain('Espaço vazio');
    expect(el.textContent).toContain('Nenhum favorito ainda');
    expect(el.textContent).toContain('Equipe (0/6)');
  });

  it('exibe equipe e favoritos salvos no localStorage', async () => {
    localStorage.setItem(TEAM_KEY, JSON.stringify([1, 4, 7]));
    localStorage.setItem(FAVORITES_KEY, JSON.stringify([25, 150]));
    const fixture = TestBed.createComponent(TeamPage);
    await fixture.whenStable();
    flushCards();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.team-slot app-pokemon-card')).toHaveLength(3);
    expect(el.textContent).toContain('Equipe (3/6)');
    expect(el.textContent).toContain('Favoritos (2)');
    expect(el.textContent).toContain('Mon25');
  });

  it('limpa a equipe', async () => {
    localStorage.setItem(TEAM_KEY, JSON.stringify([1, 4]));
    const fixture = TestBed.createComponent(TeamPage);
    await fixture.whenStable();
    flushCards();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.includes('Limpar equipe'))!.click();
    await fixture.whenStable();
    expect(TestBed.inject(TeamService).team()).toEqual([]);
    expect(el.textContent).toContain('Equipe (0/6)');
  });
});

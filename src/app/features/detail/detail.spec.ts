import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { API_BASE } from '../../core/services/poke-api.service';
import { TeamService } from '../../core/services/team.service';
import { BULBASAUR_CHAIN, pokemonFixture, speciesFixture, typeFixture } from '../../testing/fixtures';
import { DetailPage } from './detail';

describe('DetailPage', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'pokemon/:id', component: DetailPage }], withComponentInputBinding()),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  const root = () => harness.routeNativeElement as HTMLElement;

  const loadBulbasaur = async () => {
    await harness.navigateByUrl('/pokemon/1', DetailPage);
    http.expectOne(`${API_BASE}/pokemon/1`).flush(pokemonFixture(1, 'bulbasaur', ['grass', 'poison']));
    http.expectOne(`${API_BASE}/pokemon-species/1/`).flush(speciesFixture(1, 'bulbasaur'));
    http.expectOne(`${API_BASE}/evolution-chain/1/`).flush(BULBASAUR_CHAIN);
    await harness.fixture.whenStable();
    http.expectOne(`${API_BASE}/type/grass`).flush(
      typeFixture('grass', { double: ['fire', 'ice', 'poison', 'flying', 'bug'], half: ['water', 'electric', 'grass', 'ground'] }),
    );
    http.expectOne(`${API_BASE}/type/poison`).flush(
      typeFixture('poison', { double: ['ground', 'psychic'], half: ['grass', 'fighting', 'poison', 'bug', 'fairy'] }),
    );
    await harness.fixture.whenStable();
  };

  it('mostra skeleton enquanto carrega', async () => {
    await harness.navigateByUrl('/pokemon/1', DetailPage);
    expect(root().querySelector('[aria-busy="true"]')).toBeTruthy();
    http.expectOne(`${API_BASE}/pokemon/1`);
  });

  it('exibe nome, número, tipos, descrição pt-BR, altura e peso', async () => {
    await loadBulbasaur();
    const text = root().textContent ?? '';
    expect(root().querySelector('h1')?.textContent).toContain('Bulbasaur');
    expect(text).toContain('#0001');
    expect(text).toContain('Planta');
    expect(text).toContain('Veneno');
    expect(text).toContain('Pokémon Semente');
    expect(root().querySelector('.flavor')?.textContent).toContain('Texto em português');
    expect(text).toContain('0,7 m');
    expect(text).toContain('6,9 kg');
    expect(root().querySelector<HTMLImageElement>('.art-wrap img')?.src).toBe('https://img.test/1.png');
  });

  it('exibe barras de status com total e habilidades', async () => {
    await loadBulbasaur();
    const meters = root().querySelectorAll('[role="meter"]');
    expect(meters).toHaveLength(6);
    expect(root().querySelector('.stat-total')?.textContent).toContain('318');
    expect(root().querySelector('.abilities')?.textContent).toContain('Overgrow');
    expect(root().querySelector('.abilities')?.textContent).toContain('oculta');
  });

  it('calcula fraquezas e resistências combinando os dois tipos', async () => {
    await loadBulbasaur();
    const groups = [...root().querySelectorAll('.matchup-group')].map((g) => g.textContent ?? '');
    expect(groups[0]).toContain('Psíquico');
    expect(groups[0]).toContain('Fogo');
    expect(groups[0]).not.toContain('Inseto');
    expect(groups[1]).toContain('Planta');
    expect(groups[1]).toContain('0,25×');
  });

  it('mostra a cadeia de evolução com as condições', async () => {
    await loadBulbasaur();
    const steps = [...root().querySelectorAll('.evo-step')].map((s) => s.textContent?.trim());
    expect(steps.join(' ')).toContain('Ivysaur');
    expect(steps.join(' ')).toContain('Venusaur');
    expect(root().querySelector('.evo-paths')?.textContent).toContain('Nível 16');
  });

  it('favorita e adiciona à equipe', async () => {
    await loadBulbasaur();
    const team = TestBed.inject(TeamService);
    const buttons = [...root().querySelectorAll<HTMLButtonElement>('.detail-actions button')];
    buttons[0].click();
    buttons[1].click();
    await harness.fixture.whenStable();
    expect(team.favorites()).toEqual([1]);
    expect(team.team()).toEqual([1]);
    expect(root().textContent).toContain('entrou para a sua equipe (1/6)');
  });

  it('mostra "não encontrado" para 404', async () => {
    await harness.navigateByUrl('/pokemon/99999', DetailPage);
    http.expectOne(`${API_BASE}/pokemon/99999`).flush({}, { status: 404, statusText: 'Not Found' });
    await harness.fixture.whenStable();
    expect(root().querySelector('[role="alert"]')?.textContent).toContain('Pokémon não encontrado');
  });

  it('mostra erro genérico para falha de rede', async () => {
    await harness.navigateByUrl('/pokemon/1', DetailPage);
    http.expectOne(`${API_BASE}/pokemon/1`).flush({}, { status: 500, statusText: 'Server Error' });
    await harness.fixture.whenStable();
    expect(root().querySelector('[role="alert"]')?.textContent).toContain('Não foi possível carregar este Pokémon');
  });
});

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { API_BASE } from '../../core/services/poke-api.service';
import { listFixture, pokemonFixture, typeFixture } from '../../testing/fixtures';
import { IntersectionObserverStub, installIntersectionObserverStub } from '../../testing/intersection-observer';
import { ListPage } from './list';

const ALL: [number, string][] = Array.from({ length: 60 }, (_, i) => [i + 1, `mon${i + 1}`]);
ALL[24] = [25, 'pikachu'];
ALL[5] = [6, 'charizard'];

describe('ListPage', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    localStorage.clear();
    installIntersectionObserverStub();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '', component: ListPage }]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  const flushList = () => http.expectOne(`${API_BASE}/pokemon?limit=2000`).flush(listFixture(ALL));

  /** Responde às requisições de detalhe feitas pelos cards. */
  const flushCards = () => {
    for (const req of http.match((r) => /\/pokemon\/\d+$/.test(r.url))) {
      const id = Number(req.request.url.split('/').pop());
      req.flush(pokemonFixture(id, ALL.find(([i]) => i === id)?.[1] ?? `mon${id}`, ['normal']));
    }
  };

  const root = () => harness.routeNativeElement as HTMLElement;
  const cards = () => root().querySelectorAll('app-pokemon-card');
  const count = () => root().querySelector('[data-testid="result-count"]')?.textContent?.trim() ?? '';

  it('mostra skeletons enquanto carrega e depois a primeira página', async () => {
    await harness.navigateByUrl('/', ListPage);
    expect(root().querySelectorAll('.sk-card').length).toBeGreaterThan(0);
    flushList();
    await harness.fixture.whenStable();
    flushCards();
    await harness.fixture.whenStable();
    expect(cards()).toHaveLength(24);
    expect(count()).toContain('60 Pokémon encontrados');
  });

  it('carrega mais com o botão e pela rolagem infinita', async () => {
    await harness.navigateByUrl('/', ListPage);
    flushList();
    await harness.fixture.whenStable();
    flushCards();
    const btn = [...root().querySelectorAll('button')].find((b) => b.textContent?.includes('Carregar mais'))!;
    btn.click();
    await harness.fixture.whenStable();
    flushCards();
    await harness.fixture.whenStable();
    expect(cards()).toHaveLength(48);

    IntersectionObserverStub.instances.at(-1)!.trigger(true);
    await harness.fixture.whenStable();
    flushCards();
    await harness.fixture.whenStable();
    expect(cards()).toHaveLength(60);
    expect(root().textContent).not.toContain('Carregar mais');
  });

  it('busca por nome', async () => {
    await harness.navigateByUrl('/?q=pika', ListPage);
    flushList();
    await harness.fixture.whenStable();
    flushCards();
    await harness.fixture.whenStable();
    expect(cards()).toHaveLength(1);
    expect(root().textContent).toContain('Pikachu');
  });

  it('busca por número', async () => {
    await harness.navigateByUrl('/?q=25', ListPage);
    flushList();
    await harness.fixture.whenStable();
    flushCards();
    await harness.fixture.whenStable();
    expect(cards()).toHaveLength(1);
    expect(root().textContent).toContain('Pikachu');
  });

  it('mostra estado vazio quando nada corresponde', async () => {
    await harness.navigateByUrl('/?q=zzzz', ListPage);
    flushList();
    await harness.fixture.whenStable();
    expect(root().textContent).toContain('Nenhum Pokémon encontrado');
  });

  it('filtra por tipo', async () => {
    await harness.navigateByUrl('/?tipo=fire', ListPage);
    flushList();
    http.expectOne(`${API_BASE}/type/fire`).flush(typeFixture('fire', {}, [6, 25]));
    await harness.fixture.whenStable();
    flushCards();
    await harness.fixture.whenStable();
    expect(count()).toContain('2 Pokémon encontrados');
  });

  it('filtra por geração combinada com a busca', async () => {
    await harness.navigateByUrl('/?geracao=1&q=char', ListPage);
    flushList();
    http.expectOne(`${API_BASE}/generation/1`).flush({
      id: 1,
      name: 'generation-i',
      pokemon_species: [4, 5, 6].map((id) => ({ name: `s${id}`, url: `${API_BASE}/pokemon-species/${id}/` })),
    });
    await harness.fixture.whenStable();
    flushCards();
    await harness.fixture.whenStable();
    expect(count()).toContain('1 Pokémon encontrado');
  });

  it('mostra erro e permite tentar novamente', async () => {
    await harness.navigateByUrl('/', ListPage);
    http.expectOne(`${API_BASE}/pokemon?limit=2000`).flush({}, { status: 500, statusText: 'Server Error' });
    await harness.fixture.whenStable();
    expect(root().querySelector('[role="alert"]')?.textContent).toContain('Não foi possível carregar a Pokédex');

    const retry = [...root().querySelectorAll('button')].find((b) => b.textContent?.includes('Tentar novamente'))!;
    retry.click();
    await harness.fixture.whenStable();
    flushList();
    await harness.fixture.whenStable();
    flushCards();
    await harness.fixture.whenStable();
    expect(cards()).toHaveLength(24);
  });

});

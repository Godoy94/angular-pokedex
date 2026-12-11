import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { API_BASE } from '../../core/services/poke-api.service';
import { listFixture, pokemonFixture } from '../../testing/fixtures';
import { ComparePage } from './compare';

describe('ComparePage', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'comparar', component: ComparePage }]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  const root = () => harness.routeNativeElement as HTMLElement;

  it('pede para selecionar dois Pokémon quando não há parâmetros', async () => {
    await harness.navigateByUrl('/comparar', ComparePage);
    expect(root().textContent).toContain('Selecione dois Pokémon');
    http.expectOne(`${API_BASE}/pokemon?limit=2000`).flush(listFixture([]));
  });

  it('compara dois Pokémon lado a lado e destaca o maior status', async () => {
    await harness.navigateByUrl('/comparar?a=6&b=9', ComparePage);
    http.expectOne(`${API_BASE}/pokemon/6`).flush(pokemonFixture(6, 'charizard', ['fire', 'flying'], [78, 84, 78, 109, 85, 100]));
    http.expectOne(`${API_BASE}/pokemon/9`).flush(pokemonFixture(9, 'blastoise', ['water'], [79, 83, 100, 85, 105, 78]));
    await harness.fixture.whenStable();
    const heads = root().querySelectorAll('.compare-head h2');
    expect([...heads].map((h) => h.textContent?.trim())).toEqual(['Charizard', 'Blastoise']);
    expect(root().querySelector('[data-testid="total-a"]')?.textContent?.trim()).toBe('534');
    expect(root().querySelector('[data-testid="total-b"]')?.textContent?.trim()).toBe('530');
    expect(root().querySelector('[data-testid="total-a"]')?.classList.contains('win')).toBe(true);
    expect(root().querySelector('[data-testid="total-b"]')?.classList.contains('win')).toBe(false);
    expect(root().textContent).toContain('0,7 m');
  });

  it('ignora Pokémon inexistente sem quebrar', async () => {
    await harness.navigateByUrl('/comparar?a=6&b=99999', ComparePage);
    http.expectOne(`${API_BASE}/pokemon/6`).flush(pokemonFixture(6, 'charizard', ['fire']));
    http.expectOne(`${API_BASE}/pokemon/99999`).flush({}, { status: 404, statusText: 'Not Found' });
    await harness.fixture.whenStable();
    expect(root().textContent).toContain('Selecione dois Pokémon');
  });

  it('o seletor sugere Pokémon e atualiza a URL', async () => {
    await harness.navigateByUrl('/comparar', ComparePage);
    const input = root().querySelector<HTMLInputElement>('input[role="combobox"]')!;
    input.value = 'char';
    input.dispatchEvent(new Event('input'));
    http.expectOne(`${API_BASE}/pokemon?limit=2000`).flush(
      listFixture([
        [6, 'charizard'],
        [5, 'charmeleon'],
        [25, 'pikachu'],
      ]),
    );
    await new Promise((r) => setTimeout(r, 320));
    await harness.fixture.whenStable();
    const options = [...root().querySelectorAll('.picker-option')];
    expect(options.map((o) => o.textContent?.trim())).toEqual(['#0006 Charizard', '#0005 Charmeleon']);
    (options[0] as HTMLButtonElement).click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toContain('a=6');
  });
});


import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE, PokeApiService, pickLocalized, romanToInt, toPokemon } from './poke-api.service';
import {
  BULBASAUR_CHAIN,
  listFixture,
  pokemonFixture,
  speciesFixture,
  typeFixture,
} from '../../testing/fixtures';

describe('PokeApiService', () => {
  let service: PokeApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PokeApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('converte a resposta bruta em modelo da aplicação', () => {
    const p = toPokemon(pokemonFixture(6, 'charizard', ['fire', 'flying'], [78, 84, 78, 109, 85, 100]));
    expect(p.types).toEqual(['fire', 'flying']);
    expect(p.stats.map((s) => s.value)).toEqual([78, 84, 78, 109, 85, 100]);
    expect(p.abilities[1]).toEqual({ name: 'chlorophyll', hidden: true });
    expect(p.artwork).toBe('https://img.test/6.png');
  });

  it('prefere pt-BR e cai para inglês quando não há', () => {
    const entries = [
      { language: { name: 'en' }, text: 'english' },
      { language: { name: 'pt-br' }, text: 'português' },
    ];
    expect(pickLocalized(entries)?.text).toBe('português');
    expect(pickLocalized([entries[0]])?.text).toBe('english');
    expect(pickLocalized([])).toBeUndefined();
  });

  it('converte numerais romanos', () => {
    expect(romanToInt('i')).toBe(1);
    expect(romanToInt('IX')).toBe(9);
    expect(romanToInt('x')).toBe(0);
  });

  it('carrega a lista completa e remove formas alternativas', () => {
    let result: { id: number; name: string }[] = [];
    service.getAllPokemon().subscribe((r) => (result = r));
    http.expectOne(`${API_BASE}/pokemon?limit=2000`).flush(
      listFixture([
        [1, 'bulbasaur'],
        [25, 'pikachu'],
        [10001, 'deoxys-attack'],
      ]),
    );
    expect(result.map((p) => p.name)).toEqual(['bulbasaur', 'pikachu']);
  });

  it('usa cache: a mesma URL só faz uma requisição HTTP', () => {
    service.getPokemon(25).subscribe();
    service.getPokemon(25).subscribe();
    service.getPokemon('25').subscribe();
    http.expectOne(`${API_BASE}/pokemon/25`).flush(pokemonFixture(25, 'pikachu', ['electric']));
    expect(service.cacheSize).toBe(1);
  });

  it('remove do cache quando a requisição falha, permitindo nova tentativa', () => {
    let error = false;
    service.getPokemon(999).subscribe({ error: () => (error = true) });
    http.expectOne(`${API_BASE}/pokemon/999`).flush({}, { status: 404, statusText: 'Not Found' });
    expect(error).toBe(true);
    expect(service.cacheSize).toBe(0);

    let ok = false;
    service.getPokemon(999).subscribe(() => (ok = true));
    http.expectOne(`${API_BASE}/pokemon/999`).flush(pokemonFixture(999, 'x', ['normal']));
    expect(ok).toBe(true);
  });

  it('monta o detalhe com espécie, texto pt-BR e cadeia de evolução', () => {
    let detailName = '';
    let flavor = '';
    let lang = '';
    let genus = '';
    let gen = 0;
    let evo: string[] = [];
    service.getPokemonDetail(1).subscribe((d) => {
      detailName = d.name;
      flavor = d.flavorText;
      lang = d.flavorLanguage;
      genus = d.genus;
      gen = d.generationId;
      evo = d.evolution[0].map((s) => s.name);
    });
    http.expectOne(`${API_BASE}/pokemon/1`).flush(pokemonFixture(1, 'bulbasaur', ['grass', 'poison']));
    http.expectOne(`${API_BASE}/pokemon-species/1/`).flush(speciesFixture(1, 'bulbasaur'));
    http.expectOne(`${API_BASE}/evolution-chain/1/`).flush(BULBASAUR_CHAIN);
    expect(detailName).toBe('bulbasaur');
    expect(flavor).toBe('Texto em português');
    expect(lang).toBe('pt-br');
    expect(genus).toBe('Pokémon Semente');
    expect(gen).toBe(1);
    expect(evo).toEqual(['bulbasaur', 'ivysaur', 'venusaur']);
  });

  it('continua exibindo o detalhe se a cadeia de evolução falhar', () => {
    let evoCount = -1;
    service.getPokemonDetail(1).subscribe((d) => (evoCount = d.evolution.length));
    http.expectOne(`${API_BASE}/pokemon/1`).flush(pokemonFixture(1, 'bulbasaur', ['grass']));
    http.expectOne(`${API_BASE}/pokemon-species/1/`).flush(speciesFixture(1, 'bulbasaur'));
    http.expectOne(`${API_BASE}/evolution-chain/1/`).flush({}, { status: 500, statusText: 'Server Error' });
    expect(evoCount).toBe(0);
  });

  it('retorna ids por tipo e por geração', () => {
    let typeIds: number[] = [];
    service.getTypeIds('fire').subscribe((s) => (typeIds = [...s]));
    http.expectOne(`${API_BASE}/type/fire`).flush(typeFixture('fire', {}, [4, 5, 6]));
    expect(typeIds).toEqual([4, 5, 6]);

    let genIds: number[] = [];
    service.getGenerationIds(1).subscribe((s) => (genIds = [...s]));
    http.expectOne(`${API_BASE}/generation/1`).flush({
      id: 1,
      name: 'generation-i',
      pokemon_species: [
        { name: 'bulbasaur', url: `${API_BASE}/pokemon-species/1/` },
        { name: 'mew', url: `${API_BASE}/pokemon-species/151/` },
      ],
    });
    expect(genIds).toEqual([1, 151]);
  });

  it('busca vários tipos de uma vez', () => {
    let names: string[] = [];
    service.getTypes(['grass', 'poison']).subscribe((t) => (names = t.map((x) => x.name)));
    http.expectOne(`${API_BASE}/type/grass`).flush(typeFixture('grass'));
    http.expectOne(`${API_BASE}/type/poison`).flush(typeFixture('poison'));
    expect(names).toEqual(['grass', 'poison']);

    let empty = -1;
    service.getTypes([]).subscribe((t) => (empty = t.length));
    expect(empty).toBe(0);
  });
});

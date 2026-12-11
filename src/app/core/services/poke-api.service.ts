import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, shareReplay, switchMap, throwError } from 'rxjs';
import {
  EvolutionChainResponse,
  GenerationResponse,
  Pokemon,
  PokemonDetail,
  PokemonListResponse,
  PokemonResponse,
  PokemonSummary,
  SpeciesResponse,
  TypeResponse,
} from '../models/models';
import { artworkUrl, cleanFlavorText, idFromUrl } from '../utils/format';
import { flattenEvolution } from '../utils/evolution';

export const API_BASE = 'https://pokeapi.co/api/v2';

/** Idiomas preferidos para textos, em ordem (pt-BR e depois inglês). */
const PREFERRED_LANGUAGES = ['pt-br', 'pt', 'en'];

export const pickLocalized = <T extends { language: { name: string } }>(entries: T[]): T | undefined => {
  for (const lang of PREFERRED_LANGUAGES) {
    const found = entries.filter((e) => e.language.name === lang);
    if (found.length) return found[found.length - 1]; // versões mais recentes ficam no fim
  }
  return undefined;
};

export const toPokemon = (raw: PokemonResponse): Pokemon => ({
  id: raw.id,
  name: raw.name,
  heightDm: raw.height,
  weightHg: raw.weight,
  types: [...raw.types].sort((a, b) => a.slot - b.slot).map((t) => t.type.name),
  abilities: raw.abilities.map((a) => ({ name: a.ability.name, hidden: a.is_hidden })),
  stats: raw.stats.map((s) => ({ name: s.stat.name, value: s.base_stat })),
  artwork:
    raw.sprites.other?.['official-artwork']?.front_default ??
    raw.sprites.other?.home?.front_default ??
    raw.sprites.front_default ??
    artworkUrl(raw.id),
  speciesUrl: raw.species.url,
});

@Injectable({ providedIn: 'root' })
export class PokeApiService {
  private readonly http = inject(HttpClient);
  /** Cache por URL: cada requisição é compartilhada (shareReplay) e reaproveitada. */
  private readonly cache = new Map<string, Observable<unknown>>();

  private get<T>(url: string): Observable<T> {
    const cached = this.cache.get(url);
    if (cached) return cached as Observable<T>;
    const request = this.http.get<T>(url).pipe(
      catchError((err) => {
        this.cache.delete(url); // permite tentar de novo após falha
        return throwError(() => err);
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    this.cache.set(url, request);
    return request;
  }

  get cacheSize() {
    return this.cache.size;
  }

  /** Lista completa (id + nome) usada para busca e paginação no cliente. */
  getAllPokemon(): Observable<PokemonSummary[]> {
    return this.get<PokemonListResponse>(`${API_BASE}/pokemon?limit=2000`).pipe(
      map((res) =>
        res.results
          .map((r) => ({ id: idFromUrl(r.url), name: r.name }))
          .filter((p) => p.id > 0 && p.id < 10000), // ignora formas alternativas (ids 10000+)
      ),
    );
  }

  getPokemon(idOrName: string | number): Observable<Pokemon> {
    return this.get<PokemonResponse>(`${API_BASE}/pokemon/${idOrName}`).pipe(map(toPokemon));
  }

  getSpecies(idOrName: string | number): Observable<SpeciesResponse> {
    return this.get<SpeciesResponse>(`${API_BASE}/pokemon-species/${idOrName}`);
  }

  getType(name: string): Observable<TypeResponse> {
    return this.get<TypeResponse>(`${API_BASE}/type/${name}`);
  }

  getGeneration(id: number): Observable<GenerationResponse> {
    return this.get<GenerationResponse>(`${API_BASE}/generation/${id}`);
  }

  /** Ids das espécies de uma geração. */
  getGenerationIds(id: number): Observable<Set<number>> {
    return this.getGeneration(id).pipe(
      map((g) => new Set(g.pokemon_species.map((s) => idFromUrl(s.url)).filter((n) => n > 0 && n < 10000))),
    );
  }

  /** Ids dos Pokémon (forma padrão) de um tipo. */
  getTypeIds(name: string): Observable<Set<number>> {
    return this.getType(name).pipe(
      map((t) => new Set(t.pokemon.map((p) => idFromUrl(p.pokemon.url)).filter((n) => n > 0 && n < 10000))),
    );
  }

  getEvolutionChain(url: string): Observable<EvolutionChainResponse> {
    return this.get<EvolutionChainResponse>(url);
  }

  /** Detalhes completos: Pokémon + espécie (descrição/gênero/geração) + cadeia de evolução. */
  getPokemonDetail(idOrName: string | number): Observable<PokemonDetail> {
    return this.getPokemon(idOrName).pipe(
      switchMap((pokemon) =>
        this.get<SpeciesResponse>(pokemon.speciesUrl).pipe(
          switchMap((species) => {
            const chain$ = species.evolution_chain
              ? this.getEvolutionChain(species.evolution_chain.url).pipe(catchError(() => of(null)))
              : of(null);
            return chain$.pipe(map((chain) => this.buildDetail(pokemon, species, chain)));
          }),
        ),
      ),
    );
  }

  private buildDetail(
    pokemon: Pokemon,
    species: SpeciesResponse,
    chain: EvolutionChainResponse | null,
  ): PokemonDetail {
    const flavor = pickLocalized(species.flavor_text_entries);
    const genus = pickLocalized(species.genera);
    return {
      ...pokemon,
      genus: genus?.genus ?? '',
      flavorText: flavor ? cleanFlavorText(flavor.flavor_text) : '',
      flavorLanguage: flavor?.language.name ?? '',
      generationId: romanToInt(species.generation.name.replace('generation-', '')),
      evolution: chain ? flattenEvolution(chain.chain) : [],
    };
  }

  /** Tipos completos (com relações de dano) dos tipos informados. */
  getTypes(names: string[]): Observable<TypeResponse[]> {
    return names.length ? forkJoin(names.map((n) => this.getType(n))) : of([]);
  }
}

const ROMAN: Record<string, number> = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9 };
export const romanToInt = (roman: string) => ROMAN[roman.toLowerCase()] ?? 0;

import { EvolutionChainResponse, PokemonResponse, SpeciesResponse, TypeResponse } from '../core/models/models';

const res = (name: string, id: number | string, kind = 'pokemon') => ({
  name,
  url: `https://pokeapi.co/api/v2/${kind}/${id}/`,
});

export const pokemonFixture = (
  id: number,
  name: string,
  types: string[],
  stats = [45, 49, 49, 65, 65, 45],
): PokemonResponse => ({
  id,
  name,
  height: 7,
  weight: 69,
  base_experience: 64,
  types: types.map((t, i) => ({ slot: i + 1, type: res(t, t, 'type') })),
  abilities: [
    { ability: res('overgrow', 65, 'ability'), is_hidden: false, slot: 1 },
    { ability: res('chlorophyll', 34, 'ability'), is_hidden: true, slot: 3 },
  ],
  stats: ['hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed'].map((s, i) => ({
    base_stat: stats[i],
    effort: 0,
    stat: res(s, s, 'stat'),
  })),
  sprites: {
    front_default: null,
    other: { 'official-artwork': { front_default: `https://img.test/${id}.png` } },
  },
  species: res(name, id, 'pokemon-species'),
});

export const speciesFixture = (id: number, name: string, chainId = 1, generation = 'generation-i'): SpeciesResponse => ({
  id,
  name,
  generation: res(generation, 1, 'generation'),
  evolution_chain: { url: `https://pokeapi.co/api/v2/evolution-chain/${chainId}/` },
  flavor_text_entries: [
    { flavor_text: 'Texto\nem inglês', language: res('en', 9, 'language'), version: res('red', 1, 'version') },
    { flavor_text: 'Texto em\nportuguês', language: res('pt-br', 78, 'language'), version: res('red', 1, 'version') },
  ],
  genera: [
    { genus: 'Seed Pokémon', language: res('en', 9, 'language') },
    { genus: 'Pokémon Semente', language: res('pt-br', 78, 'language') },
  ],
  names: [],
});

const detail = (over: Partial<EvolutionChainResponse['chain']['evolution_details'][number]> = {}) => ({
  trigger: res('level-up', 1, 'evolution-trigger'),
  min_level: null,
  item: null,
  ...over,
});

export const BULBASAUR_CHAIN: EvolutionChainResponse = {
  id: 1,
  chain: {
    species: res('bulbasaur', 1, 'pokemon-species'),
    evolution_details: [],
    evolves_to: [
      {
        species: res('ivysaur', 2, 'pokemon-species'),
        evolution_details: [detail({ min_level: 16 })],
        evolves_to: [
          {
            species: res('venusaur', 3, 'pokemon-species'),
            evolution_details: [detail({ min_level: 32 })],
            evolves_to: [],
          },
        ],
      },
    ],
  },
};

export const EEVEE_CHAIN: EvolutionChainResponse = {
  id: 67,
  chain: {
    species: res('eevee', 133, 'pokemon-species'),
    evolution_details: [],
    evolves_to: [
      { species: res('vaporeon', 134, 'pokemon-species'), evolution_details: [detail({ item: res('water-stone', 1, 'item'), trigger: res('use-item', 3, 'evolution-trigger') })], evolves_to: [] },
      { species: res('jolteon', 135, 'pokemon-species'), evolution_details: [detail({ item: res('thunder-stone', 1, 'item'), trigger: res('use-item', 3, 'evolution-trigger') })], evolves_to: [] },
    ],
  },
};

export const typeFixture = (
  name: string,
  from: { double?: string[]; half?: string[]; none?: string[] } = {},
  pokemonIds: number[] = [],
): TypeResponse => ({
  id: 1,
  name,
  damage_relations: {
    double_damage_from: (from.double ?? []).map((t) => res(t, t, 'type')),
    half_damage_from: (from.half ?? []).map((t) => res(t, t, 'type')),
    no_damage_from: (from.none ?? []).map((t) => res(t, t, 'type')),
    double_damage_to: [],
    half_damage_to: [],
    no_damage_to: [],
  },
  pokemon: pokemonIds.map((id, i) => ({ slot: 1, pokemon: res(`p${i}`, id) })),
});

export const listFixture = (items: [number, string][]) => ({
  count: items.length,
  results: items.map(([id, name]) => res(name, id)),
});

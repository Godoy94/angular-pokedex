export interface NamedApiResource {
  name: string;
  url: string;
}

// ----- respostas brutas da PokeAPI -----
export interface PokemonListResponse {
  count: number;
  results: NamedApiResource[];
}

export interface PokemonResponse {
  id: number;
  name: string;
  height: number;
  weight: number;
  base_experience: number | null;
  types: { slot: number; type: NamedApiResource }[];
  abilities: { ability: NamedApiResource; is_hidden: boolean; slot: number }[];
  stats: { base_stat: number; effort: number; stat: NamedApiResource }[];
  sprites: {
    front_default: string | null;
    other?: {
      'official-artwork'?: { front_default: string | null; front_shiny?: string | null };
      home?: { front_default: string | null };
    };
  };
  species: NamedApiResource;
}

export interface SpeciesResponse {
  id: number;
  name: string;
  generation: NamedApiResource;
  evolution_chain: { url: string } | null;
  flavor_text_entries: { flavor_text: string; language: NamedApiResource; version: NamedApiResource }[];
  genera: { genus: string; language: NamedApiResource }[];
  names: { name: string; language: NamedApiResource }[];
  is_legendary?: boolean;
  is_mythical?: boolean;
}

export interface EvolutionDetail {
  trigger: NamedApiResource;
  min_level: number | null;
  item: NamedApiResource | null;
  held_item?: NamedApiResource | null;
  min_happiness?: number | null;
  time_of_day?: string;
  known_move_type?: NamedApiResource | null;
}

export interface EvolutionNode {
  species: NamedApiResource;
  evolution_details: EvolutionDetail[];
  evolves_to: EvolutionNode[];
}

export interface EvolutionChainResponse {
  id: number;
  chain: EvolutionNode;
}

export interface TypeResponse {
  id: number;
  name: string;
  damage_relations: {
    double_damage_from: NamedApiResource[];
    half_damage_from: NamedApiResource[];
    no_damage_from: NamedApiResource[];
    double_damage_to: NamedApiResource[];
    half_damage_to: NamedApiResource[];
    no_damage_to: NamedApiResource[];
  };
  pokemon: { slot: number; pokemon: NamedApiResource }[];
}

export interface GenerationResponse {
  id: number;
  name: string;
  pokemon_species: NamedApiResource[];
}

// ----- modelos da aplicação -----
export interface PokemonSummary {
  id: number;
  name: string;
}

export interface PokemonStat {
  name: string;
  value: number;
}

export interface Pokemon {
  id: number;
  name: string;
  heightDm: number;
  weightHg: number;
  types: string[];
  abilities: { name: string; hidden: boolean }[];
  stats: PokemonStat[];
  artwork: string;
  speciesUrl: string;
}

export interface EvolutionStep {
  id: number;
  name: string;
  condition: string;
}

/** Uma cadeia linear (um "caminho" da raiz até uma folha). */
export type EvolutionPath = EvolutionStep[];

export interface PokemonDetail extends Pokemon {
  genus: string;
  flavorText: string;
  flavorLanguage: string;
  generationId: number;
  evolution: EvolutionPath[];
}

export type Theme = 'light' | 'dark';

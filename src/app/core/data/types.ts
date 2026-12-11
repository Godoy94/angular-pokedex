export interface TypeInfo {
  name: string;
  label: string;
  color: string;
}

/** 18 tipos com nome em pt-BR e cor característica. */
export const TYPES: TypeInfo[] = [
  { name: 'normal', label: 'Normal', color: '#9099a1' },
  { name: 'fire', label: 'Fogo', color: '#ff9d55' },
  { name: 'water', label: 'Água', color: '#4d90d5' },
  { name: 'electric', label: 'Elétrico', color: '#f4d23c' },
  { name: 'grass', label: 'Planta', color: '#63bb5b' },
  { name: 'ice', label: 'Gelo', color: '#73cec0' },
  { name: 'fighting', label: 'Lutador', color: '#ce416b' },
  { name: 'poison', label: 'Veneno', color: '#aa6bc8' },
  { name: 'ground', label: 'Terra', color: '#d97845' },
  { name: 'flying', label: 'Voador', color: '#8fa9de' },
  { name: 'psychic', label: 'Psíquico', color: '#fa7179' },
  { name: 'bug', label: 'Inseto', color: '#91c12f' },
  { name: 'rock', label: 'Pedra', color: '#c5b78c' },
  { name: 'ghost', label: 'Fantasma', color: '#5269ad' },
  { name: 'dragon', label: 'Dragão', color: '#0b6dc3' },
  { name: 'dark', label: 'Sombrio', color: '#5a5465' },
  { name: 'steel', label: 'Aço', color: '#5a8ea2' },
  { name: 'fairy', label: 'Fada', color: '#ec8fe6' },
];

const TYPE_MAP = new Map(TYPES.map((t) => [t.name, t]));

export const typeInfo = (name: string): TypeInfo =>
  TYPE_MAP.get(name) ?? { name, label: name, color: '#94a3b8' };

export const GENERATIONS = [
  { id: 1, label: 'Geração I', region: 'Kanto' },
  { id: 2, label: 'Geração II', region: 'Johto' },
  { id: 3, label: 'Geração III', region: 'Hoenn' },
  { id: 4, label: 'Geração IV', region: 'Sinnoh' },
  { id: 5, label: 'Geração V', region: 'Unova' },
  { id: 6, label: 'Geração VI', region: 'Kalos' },
  { id: 7, label: 'Geração VII', region: 'Alola' },
  { id: 8, label: 'Geração VIII', region: 'Galar' },
  { id: 9, label: 'Geração IX', region: 'Paldea' },
];

export const STAT_LABELS: Record<string, string> = {
  hp: 'PS',
  attack: 'Ataque',
  defense: 'Defesa',
  'special-attack': 'At. Esp.',
  'special-defense': 'Def. Esp.',
  speed: 'Velocidade',
};

export const STAT_COLORS: Record<string, string> = {
  hp: '#ff5959',
  attack: '#f5ac78',
  defense: '#fae078',
  'special-attack': '#9db7f5',
  'special-defense': '#a7db8d',
  speed: '#fa92b2',
};

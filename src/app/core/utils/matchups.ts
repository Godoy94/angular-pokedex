import { TypeResponse } from '../models/models';

export interface Matchup {
  type: string;
  multiplier: number;
}

/**
 * Calcula o multiplicador de dano recebido de cada tipo de ataque,
 * combinando os tipos do Pokémon (produto dos multiplicadores).
 */
export const computeMatchups = (defenderTypes: TypeResponse[]): Matchup[] => {
  const factors = new Map<string, number>();
  const apply = (list: { name: string }[], factor: number) => {
    for (const t of list) factors.set(t.name, (factors.get(t.name) ?? 1) * factor);
  };
  for (const def of defenderTypes) {
    const r = def.damage_relations;
    apply(r.double_damage_from, 2);
    apply(r.half_damage_from, 0.5);
    apply(r.no_damage_from, 0);
  }
  return [...factors.entries()]
    .map(([type, multiplier]) => ({ type, multiplier }))
    .filter((m) => m.multiplier !== 1)
    .sort((a, b) => b.multiplier - a.multiplier || a.type.localeCompare(b.type));
};

export interface MatchupGroups {
  weak: Matchup[];
  resistant: Matchup[];
  immune: Matchup[];
}

export const groupMatchups = (matchups: Matchup[]): MatchupGroups => ({
  weak: matchups.filter((m) => m.multiplier > 1),
  resistant: matchups.filter((m) => m.multiplier > 0 && m.multiplier < 1),
  immune: matchups.filter((m) => m.multiplier === 0),
});

export const formatMultiplier = (m: number) => `${String(m).replace('.', ',')}×`;

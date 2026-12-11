import { describeEvolution, flattenEvolution } from './evolution';
import { capitalize, cleanFlavorText, formatHeight, formatWeight, idFromUrl, normalize, padId } from './format';
import { computeMatchups, formatMultiplier, groupMatchups } from './matchups';
import { BULBASAUR_CHAIN, EEVEE_CHAIN, typeFixture } from '../../testing/fixtures';

describe('format', () => {
  it('formata número com zeros', () => {
    expect(padId(1)).toBe('#0001');
    expect(padId(25)).toBe('#0025');
    expect(padId(1008)).toBe('#1008');
  });

  it('capitaliza nomes e separa hífens', () => {
    expect(capitalize('pikachu')).toBe('Pikachu');
    expect(capitalize('mr-mime')).toBe('Mr Mime');
  });

  it('converte altura e peso para m e kg com vírgula', () => {
    expect(formatHeight(7)).toBe('0,7 m');
    expect(formatWeight(69)).toBe('6,9 kg');
    expect(formatWeight(905)).toBe('90,5 kg');
  });

  it('normaliza acentos e maiúsculas', () => {
    expect(normalize('PokéMON  ')).toBe('pokemon');
    expect(normalize('Éléctrico')).toBe('electrico');
  });

  it('extrai id da URL', () => {
    expect(idFromUrl('https://pokeapi.co/api/v2/pokemon/25/')).toBe(25);
    expect(idFromUrl('invalida')).toBe(0);
  });

  it('limpa texto de descrição', () => {
    expect(cleanFlavorText('Um\ntexto\fcom­  espaços')).toBe('Um texto com espaços');
  });
});

describe('evolution', () => {
  it('descreve condições em pt-BR', () => {
    const level = { trigger: { name: 'level-up', url: '' }, min_level: 16, item: null };
    expect(describeEvolution([level])).toBe('Nível 16');
    expect(describeEvolution([])).toBe('');
    const trade = { trigger: { name: 'trade', url: '' }, min_level: null, item: null };
    expect(describeEvolution([trade])).toBe('Troca');
    const stone = { trigger: { name: 'use-item', url: '' }, min_level: null, item: { name: 'water-stone', url: '' } };
    expect(describeEvolution([stone])).toBe('Usar Water Stone');
    const plain = { trigger: { name: 'level-up', url: '' }, min_level: null, item: null };
    expect(describeEvolution([plain])).toBe('Subir de nível');
  });

  it('achata cadeia linear', () => {
    const paths = flattenEvolution(BULBASAUR_CHAIN.chain);
    expect(paths).toHaveLength(1);
    expect(paths[0].map((s) => s.name)).toEqual(['bulbasaur', 'ivysaur', 'venusaur']);
    expect(paths[0][1].condition).toBe('Nível 16');
    expect(paths[0][2].id).toBe(3);
  });

  it('achata cadeia ramificada em um caminho por folha', () => {
    const paths = flattenEvolution(EEVEE_CHAIN.chain);
    expect(paths).toHaveLength(2);
    expect(paths.map((p) => p.map((s) => s.name))).toEqual([
      ['eevee', 'vaporeon'],
      ['eevee', 'jolteon'],
    ]);
    expect(paths[0][1].condition).toBe('Usar Water Stone');
  });
});

describe('matchups', () => {
  it('calcula fraquezas, resistências e imunidades de um tipo', () => {
    const fire = typeFixture('fire', { double: ['water', 'ground', 'rock'], half: ['fire', 'grass', 'ice'] });
    const groups = groupMatchups(computeMatchups([fire]));
    expect(groups.weak.map((m) => m.type).sort()).toEqual(['ground', 'rock', 'water']);
    expect(groups.resistant.map((m) => m.type).sort()).toEqual(['fire', 'grass', 'ice']);
    expect(groups.immune).toEqual([]);
  });

  it('combina dois tipos multiplicando os fatores', () => {
    // grama/veneno: psíquico 2x de veneno e 2x? não; grama é fraca a fogo 2x; veneno fraco a psíquico 2x
    const grass = typeFixture('grass', { double: ['fire', 'ice', 'poison', 'flying', 'bug'], half: ['water', 'electric', 'grass', 'ground'] });
    const poison = typeFixture('poison', { double: ['ground', 'psychic'], half: ['grass', 'fighting', 'poison', 'bug', 'fairy'] });
    const all = computeMatchups([grass, poison]);
    const byType = Object.fromEntries(all.map((m) => [m.type, m.multiplier]));
    expect(byType['psychic']).toBe(2);
    expect(byType['fire']).toBe(2);
    expect(byType['grass']).toBe(0.25); // 0,5 * 0,5
    expect(byType['bug']).toBeUndefined(); // 2 * 0,5 = 1 (neutro) => removido
  });

  it('identifica imunidade', () => {
    const ghost = typeFixture('ghost', { none: ['normal', 'fighting'], double: ['ghost', 'dark'] });
    const groups = groupMatchups(computeMatchups([ghost]));
    expect(groups.immune.map((m) => m.type).sort()).toEqual(['fighting', 'normal']);
  });

  it('formata multiplicador com vírgula', () => {
    expect(formatMultiplier(2)).toBe('2×');
    expect(formatMultiplier(0.5)).toBe('0,5×');
    expect(formatMultiplier(0.25)).toBe('0,25×');
  });
});

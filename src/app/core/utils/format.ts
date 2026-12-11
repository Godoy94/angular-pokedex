export const padId = (id: number) => `#${String(id).padStart(4, '0')}`;

export const capitalize = (name: string) =>
  name
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

export const artworkUrl = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;

export const spriteUrl = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;

/** Extrai o id numérico de uma URL da PokeAPI (…/pokemon-species/6/). */
export const idFromUrl = (url: string): number => {
  const match = url.match(/\/(\d+)\/?$/);
  return match ? Number(match[1]) : 0;
};

export const normalize = (text: string) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** A PokeAPI devolve altura em decímetros e peso em hectogramas. */
export const formatHeight = (dm: number) => `${(dm / 10).toFixed(1).replace('.', ',')} m`;
export const formatWeight = (hg: number) => `${(hg / 10).toFixed(1).replace('.', ',')} kg`;

/** Limpa o texto de descrição da PokeAPI (quebras de linha, form feed, hífen suave). */
export const cleanFlavorText = (text: string) =>
  text
    .replace(/\u00ad\n|\u00ad/g, '')
    .replace(/[\n\f\r]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();

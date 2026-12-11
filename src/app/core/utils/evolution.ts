import { EvolutionDetail, EvolutionNode, EvolutionPath, EvolutionStep } from '../models/models';
import { capitalize, idFromUrl } from './format';

const TIME_LABELS: Record<string, string> = { day: 'de dia', night: 'à noite', dusk: 'ao anoitecer' };

/** Descreve em pt-BR a condição para evoluir. */
export const describeEvolution = (details: EvolutionDetail[]): string => {
  const d = details[0];
  if (!d) return '';
  const parts: string[] = [];
  const trigger = d.trigger?.name;
  if (trigger === 'trade') parts.push('Troca');
  if (d.min_level) parts.push(`Nível ${d.min_level}`);
  if (d.item) parts.push(`Usar ${capitalize(d.item.name)}`);
  if (d.held_item) parts.push(`Segurando ${capitalize(d.held_item.name)}`);
  if (d.min_happiness) parts.push('Alta amizade');
  if (d.time_of_day && TIME_LABELS[d.time_of_day]) parts.push(TIME_LABELS[d.time_of_day]);
  if (parts.length === 0) {
    if (trigger && trigger !== 'level-up') parts.push(capitalize(trigger));
    else parts.push('Subir de nível');
  }
  return parts.join(' · ');
};

const toStep = (node: EvolutionNode): EvolutionStep => ({
  id: idFromUrl(node.species.url),
  name: node.species.name,
  condition: describeEvolution(node.evolution_details),
});

/** Converte a árvore de evolução em caminhos lineares (um por folha). */
export const flattenEvolution = (root: EvolutionNode): EvolutionPath[] => {
  const paths: EvolutionPath[] = [];
  const walk = (node: EvolutionNode, acc: EvolutionPath) => {
    const path = [...acc, toStep(node)];
    if (node.evolves_to.length === 0) paths.push(path);
    else node.evolves_to.forEach((child) => walk(child, path));
  };
  walk(root, []);
  return paths;
};

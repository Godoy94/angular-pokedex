import { Component, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { typeInfo } from '../../core/data/types';
import { Pokemon, PokemonSummary } from '../../core/models/models';
import { PokeApiService } from '../../core/services/poke-api.service';
import { TeamService } from '../../core/services/team.service';
import { artworkUrl, capitalize, padId, spriteUrl } from '../../core/utils/format';

@Component({
  selector: 'app-pokemon-card',
  imports: [RouterLink],
  template: `
    <article class="poke-card" [style.--t1]="colors()[0]" [style.--t2]="colors()[1]">
      <span class="num">{{ padId(summary().id) }}</span>
      <div class="card-actions">
        <button
          type="button"
          (click)="toggleFavorite()"
          [attr.aria-pressed]="team.isFavorite(summary().id)"
          [attr.aria-label]="(team.isFavorite(summary().id) ? 'Remover ' : 'Adicionar ') + displayName() + ' dos favoritos'"
          title="Favorito"
        >{{ team.isFavorite(summary().id) ? '❤️' : '🤍' }}</button>
        <button
          type="button"
          (click)="toggleTeam()"
          [attr.aria-pressed]="team.isInTeam(summary().id)"
          [attr.aria-label]="(team.isInTeam(summary().id) ? 'Remover ' : 'Adicionar ') + displayName() + ' da minha equipe'"
          title="Minha equipe"
        >{{ team.isInTeam(summary().id) ? '🔴' : '⚪' }}</button>
      </div>
      <a [routerLink]="['/pokemon', summary().id]" class="card-link" [attr.aria-label]="'Ver detalhes de ' + displayName()">
        <img
          [src]="imgSrc()"
          [alt]="'Arte oficial de ' + displayName()"
          loading="lazy"
          decoding="async"
          width="120"
          height="120"
          (error)="onImgError()"
        />
        <span class="name">{{ displayName() }}</span>
      </a>
      <div class="types">
        @if (pokemon(); as p) {
          @for (t of p.types; track t) {
            <span class="type-badge" [style.--tc]="typeInfo(t).color">{{ typeInfo(t).label }}</span>
          }
        } @else {
          <span class="skeleton sk-line" style="width: 70px"></span>
        }
      </div>
    </article>
  `,
  styles: `
    :host { display: block; min-width: 0; }
    .card-link { display: flex; flex-direction: column; align-items: center; gap: 6px; text-decoration: none; position: relative; }
    .poke-card { height: 100%; }
  `,
})
export class PokemonCard {
  readonly summary = input.required<PokemonSummary>();
  readonly teamMessage = output<string>();

  private readonly api = inject(PokeApiService);
  protected readonly team = inject(TeamService);
  protected readonly pokemon = signal<Pokemon | null>(null);
  private readonly useSprite = signal(false);
  protected readonly padId = padId;
  protected readonly typeInfo = typeInfo;

  protected readonly displayName = computed(() => capitalize(this.pokemon()?.name ?? this.summary().name));
  protected readonly colors = computed(() => {
    const types = this.pokemon()?.types ?? [];
    return [types.length ? typeInfo(types[0]).color : '#cbd5e1', types[1] ? typeInfo(types[1]).color : undefined];
  });
  protected readonly imgSrc = computed(() =>
    this.useSprite() ? spriteUrl(this.summary().id) : (this.pokemon()?.artwork ?? artworkUrl(this.summary().id)),
  );

  constructor() {
    // carrega tipos/arte quando o card é criado
    queueMicrotask(() =>
      this.api.getPokemon(this.summary().id).subscribe({
        next: (p) => this.pokemon.set(p),
        error: () => undefined,
      }),
    );
  }

  onImgError() {
    if (!this.useSprite()) this.useSprite.set(true);
  }

  toggleFavorite() {
    this.team.toggleFavorite(this.summary().id);
  }

  toggleTeam() {
    const result = this.team.toggleTeam(this.summary().id);
    if (result === 'full') this.teamMessage.emit('Sua equipe já tem 6 Pokémon. Remova um para adicionar outro.');
  }
}

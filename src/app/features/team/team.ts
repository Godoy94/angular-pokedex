import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MAX_TEAM, TeamService } from '../../core/services/team.service';
import { PokemonCard } from '../../shared/components/pokemon-card';

@Component({
  selector: 'app-team',
  imports: [PokemonCard, RouterLink],
  template: `
    <div class="team-head">
      <div>
        <h1 style="font-size:1.5rem;margin:0">Minha equipe</h1>
        <p class="muted" style="margin:4px 0 0">Monte uma equipe com até {{ MAX_TEAM }} Pokémon. Tudo fica salvo no seu navegador.</p>
      </div>
      @if (team.teamCount() > 0) {
        <button type="button" class="btn btn-ghost" (click)="team.clearTeam()">Limpar equipe</button>
      }
    </div>

    <section class="card" aria-labelledby="team-title">
      <h2 id="team-title">Equipe ({{ team.teamCount() }}/{{ MAX_TEAM }})</h2>
      <div class="team-grid">
        @for (slot of slots(); track $index) {
          <div class="team-slot">
            @if (slot !== null) {
              <app-pokemon-card [summary]="{ id: slot, name: '' }" />
            } @else {
              <span>Espaço vazio</span>
            }
          </div>
        }
      </div>
    </section>

    <section class="card" aria-labelledby="fav-title">
      <h2 id="fav-title">Favoritos ({{ team.favorites().length }})</h2>
      @if (team.favorites().length > 0) {
        <div class="grid">
          @for (id of team.favorites(); track id) {
            <app-pokemon-card [summary]="{ id, name: '' }" />
          }
        </div>
      } @else {
        <div class="state">
          <span class="emoji" aria-hidden="true">🤍</span>
          <p class="muted">Nenhum favorito ainda. Toque no coração de um Pokémon para salvá-lo aqui.</p>
          <a routerLink="/" class="btn btn-primary">Explorar Pokédex</a>
        </div>
      }
    </section>
  `,
  styles: `
    .team-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
  `,
})
export class TeamPage {
  protected readonly team = inject(TeamService);
  protected readonly MAX_TEAM = MAX_TEAM;
  protected readonly slots = computed<(number | null)[]>(() => {
    const ids = this.team.team();
    return Array.from({ length: MAX_TEAM }, (_, i) => ids[i] ?? null);
  });
}

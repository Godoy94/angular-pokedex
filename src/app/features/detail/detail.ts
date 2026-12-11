import { Component, computed, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';
import { GENERATIONS, STAT_COLORS, STAT_LABELS, typeInfo } from '../../core/data/types';
import { PokemonDetail } from '../../core/models/models';
import { PokeApiService } from '../../core/services/poke-api.service';
import { TeamService } from '../../core/services/team.service';
import { artworkUrl, capitalize, formatHeight, formatWeight, padId } from '../../core/utils/format';
import { computeMatchups, groupMatchups } from '../../core/utils/matchups';
import { TypeBadge } from '../../shared/components/type-badge';

type DetailState =
  | { status: 'loading' }
  | { status: 'error'; notFound: boolean }
  | { status: 'ok'; detail: PokemonDetail };

const MAX_STAT = 255;

@Component({
  selector: 'app-detail',
  imports: [RouterLink, TypeBadge],
  template: `
    <a routerLink="/" class="btn btn-ghost btn-sm" style="justify-self:start">← Voltar à Pokédex</a>

    @switch (state().status) {
      @case ('loading') {
        <div class="card" aria-busy="true" aria-label="Carregando Pokémon">
          <div class="detail-hero">
            <div class="skeleton sk-block"></div>
            <div style="display:grid;gap:12px;align-content:start">
              <div class="skeleton sk-line" style="width:60%;height:36px"></div>
              <div class="skeleton sk-line" style="width:40%"></div>
              <div class="skeleton sk-line" style="width:90%"></div>
              <div class="skeleton sk-line" style="width:80%"></div>
            </div>
          </div>
        </div>
      }
      @case ('error') {
        <div class="card state" role="alert">
          <span class="emoji" aria-hidden="true">😵</span>
          <h2>{{ errorNotFound() ? 'Pokémon não encontrado' : 'Não foi possível carregar este Pokémon' }}</h2>
          <p class="muted">{{ errorNotFound() ? 'Confira o nome ou número na URL.' : 'Verifique sua conexão e tente novamente.' }}</p>
          <a routerLink="/" class="btn btn-primary">Ir para a Pokédex</a>
        </div>
      }
      @case ('ok') {
        @if (detail(); as d) {
          <section class="card detail-hero" [style.--t1]="colors()[0]" [style.--t2]="colors()[1]">
            <div class="art-wrap">
              <img [src]="d.artwork" [alt]="'Arte oficial de ' + capitalize(d.name)" width="320" height="320" />
            </div>
            <div class="detail-info">
              <div class="detail-title">
                <span class="num">{{ padId(d.id) }}</span>
                <h1>{{ capitalize(d.name) }}</h1>
              </div>
              @if (d.genus) { <p class="genus">{{ d.genus }}</p> }
              <div class="types" style="justify-content:flex-start">
                @for (t of d.types; track t) { <app-type-badge [type]="t" /> }
              </div>
              @if (d.flavorText) {
                <p class="flavor">{{ d.flavorText }}</p>
              }
              <dl class="phys">
                <div><dt>Altura</dt><dd>{{ formatHeight(d.heightDm) }}</dd></div>
                <div><dt>Peso</dt><dd>{{ formatWeight(d.weightHg) }}</dd></div>
                <div><dt>Geração</dt><dd>{{ generationLabel() }}</dd></div>
              </dl>
              <div class="detail-actions">
                <button type="button" class="btn btn-ghost" (click)="toggleFavorite()" [attr.aria-pressed]="team.isFavorite(d.id)">
                  {{ team.isFavorite(d.id) ? '❤️ Favorito' : '🤍 Favoritar' }}
                </button>
                <button type="button" class="btn btn-ghost" (click)="toggleTeam()" [attr.aria-pressed]="team.isInTeam(d.id)">
                  {{ team.isInTeam(d.id) ? '🔴 Na minha equipe' : '⚪ Adicionar à equipe' }}
                </button>
                <a class="btn btn-ghost" [routerLink]="['/comparar']" [queryParams]="{ a: d.id }">⚖️ Comparar</a>
              </div>
              @if (message()) { <p class="muted" role="status">{{ message() }}</p> }
              <div class="pager">
                @if (d.id > 1) {
                  <a class="btn btn-ghost btn-sm" [routerLink]="['/pokemon', d.id - 1]">‹ {{ padId(d.id - 1) }}</a>
                }
                <a class="btn btn-ghost btn-sm" [routerLink]="['/pokemon', d.id + 1]">{{ padId(d.id + 1) }} ›</a>
              </div>
            </div>
          </section>

          <div class="detail-grid">
            <section class="card" aria-labelledby="stats-title">
              <h2 id="stats-title">Status base</h2>
              <div class="stats">
                @for (s of d.stats; track s.name) {
                  <div class="stat-row">
                    <span class="stat-name">{{ statLabel(s.name) }}</span>
                    <span class="stat-value">{{ s.value }}</span>
                    <div class="stat-bar" role="meter" [attr.aria-label]="statLabel(s.name)" [attr.aria-valuenow]="s.value" aria-valuemin="0" [attr.aria-valuemax]="MAX_STAT">
                      <span [style.width.%]="(s.value / MAX_STAT) * 100" [style.--sc]="statColor(s.name)"></span>
                    </div>
                  </div>
                }
                <div class="stat-total"><span>Total</span><span>{{ totalStats() }}</span></div>
              </div>
            </section>

            <section class="card" aria-labelledby="abilities-title">
              <h2 id="abilities-title">Habilidades</h2>
              <ul class="abilities">
                @for (a of d.abilities; track a.name) {
                  <li>{{ capitalize(a.name) }} @if (a.hidden) { <small>(oculta)</small> }</li>
                }
              </ul>

              <h2 id="matchups-title" style="margin-top:20px">Fraquezas e resistências</h2>
              @if (matchupsLoading()) {
                <div class="skeleton sk-line" style="width:80%"></div>
              } @else {
                <div class="matchups">
                  <div class="matchup-group">
                    <h3>Fraco contra</h3>
                    <div class="types">
                      @for (m of groups().weak; track m.type) { <app-type-badge [type]="m.type" [multiplier]="m.multiplier" /> }
                      @if (!groups().weak.length) { <span class="muted">Nenhuma</span> }
                    </div>
                  </div>
                  <div class="matchup-group">
                    <h3>Resistente a</h3>
                    <div class="types">
                      @for (m of groups().resistant; track m.type) { <app-type-badge [type]="m.type" [multiplier]="m.multiplier" /> }
                      @if (!groups().resistant.length) { <span class="muted">Nenhuma</span> }
                    </div>
                  </div>
                  <div class="matchup-group">
                    <h3>Imune a</h3>
                    <div class="types">
                      @for (m of groups().immune; track m.type) { <app-type-badge [type]="m.type" [multiplier]="m.multiplier" /> }
                      @if (!groups().immune.length) { <span class="muted">Nenhuma</span> }
                    </div>
                  </div>
                </div>
              }
            </section>
          </div>

          <section class="card" aria-labelledby="evo-title">
            <h2 id="evo-title">Cadeia de evolução</h2>
            @if (d.evolution.length === 0) {
              <p class="muted">Cadeia de evolução indisponível.</p>
            } @else if (d.evolution.length === 1 && d.evolution[0].length === 1) {
              <p class="muted">{{ capitalize(d.name) }} não evolui.</p>
            } @else {
              <div class="evo-paths">
                @for (path of d.evolution; track $index) {
                  <div class="evo-path">
                    @for (step of path; track step.id; let first = $first) {
                      @if (!first) {
                        <div class="evo-arrow"><span class="arrow" aria-hidden="true">→</span><span>{{ step.condition }}</span></div>
                      }
                      <a class="evo-step" [class.current]="step.id === d.id" [routerLink]="['/pokemon', step.id]">
                        <img [src]="artworkUrl(step.id)" [alt]="capitalize(step.name)" loading="lazy" width="96" height="96" />
                        <strong>{{ capitalize(step.name) }}</strong>
                        <small class="muted">{{ padId(step.id) }}</small>
                      </a>
                    }
                  </div>
                }
              </div>
            }
          </section>
        }
      }
    }
  `,
  styles: `
    .pager { display: flex; gap: 8px; }
  `,
})
export class DetailPage {
  /** Parâmetro de rota (id ou nome), via withComponentInputBinding. */
  readonly id = input.required<string>();

  private readonly api = inject(PokeApiService);
  protected readonly team = inject(TeamService);
  protected readonly message = signal('');
  protected readonly MAX_STAT = MAX_STAT;
  protected readonly capitalize = capitalize;
  protected readonly padId = padId;
  protected readonly artworkUrl = artworkUrl;
  protected readonly formatHeight = formatHeight;
  protected readonly formatWeight = formatWeight;

  protected readonly state = toSignal(
    toObservable(this.id).pipe(
      switchMap((id) =>
        this.api.getPokemonDetail(id.toLowerCase()).pipe(
          map((detail): DetailState => ({ status: 'ok', detail })),
          catchError((err: { status?: number }) =>
            of<DetailState>({ status: 'error', notFound: err?.status === 404 }),
          ),
        ),
      ),
    ),
    { initialValue: { status: 'loading' } as DetailState },
  );

  protected readonly detail = computed(() => {
    const s = this.state();
    return s.status === 'ok' ? s.detail : null;
  });
  protected readonly errorNotFound = computed(() => {
    const s = this.state();
    return s.status === 'error' && s.notFound;
  });

  private readonly defenderTypes = toSignal(
    toObservable(this.detail).pipe(
      switchMap((d) => (d ? this.api.getTypes(d.types).pipe(catchError(() => of([]))) : of([]))),
    ),
    { initialValue: [] },
  );
  protected readonly matchupsLoading = computed(() => !!this.detail() && this.defenderTypes().length === 0);
  protected readonly groups = computed(() => groupMatchups(computeMatchups(this.defenderTypes())));

  protected readonly colors = computed(() => {
    const t = this.detail()?.types ?? [];
    return [t.length ? typeInfo(t[0]).color : '#cbd5e1', t[1] ? typeInfo(t[1]).color : undefined];
  });
  protected readonly totalStats = computed(() => (this.detail()?.stats ?? []).reduce((s, x) => s + x.value, 0));
  protected readonly generationLabel = computed(() => {
    const g = GENERATIONS.find((x) => x.id === this.detail()?.generationId);
    return g ? `${g.label} (${g.region})` : '—';
  });

  statLabel(name: string) {
    return STAT_LABELS[name] ?? name;
  }
  statColor(name: string) {
    return STAT_COLORS[name] ?? '#94a3b8';
  }

  toggleFavorite() {
    const d = this.detail();
    if (d) this.team.toggleFavorite(d.id);
  }
  toggleTeam() {
    const d = this.detail();
    if (!d) return;
    const result = this.team.toggleTeam(d.id);
    this.message.set(
      result === 'full'
        ? 'Sua equipe já tem 6 Pokémon. Remova um para adicionar outro.'
        : result === 'added'
          ? `${capitalize(d.name)} entrou para a sua equipe (${this.team.teamCount()}/6).`
          : `${capitalize(d.name)} saiu da sua equipe.`,
    );
  }
}

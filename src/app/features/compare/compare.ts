import { Component, computed, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, of, switchMap } from 'rxjs';
import { STAT_COLORS, STAT_LABELS } from '../../core/data/types';
import { PokeApiService } from '../../core/services/poke-api.service';
import { capitalize, formatHeight, formatWeight, padId } from '../../core/utils/format';
import { PokemonPicker } from '../../shared/components/pokemon-picker';
import { TypeBadge } from '../../shared/components/type-badge';

const MAX_STAT = 255;

@Component({
  selector: 'app-compare',
  imports: [PokemonPicker, TypeBadge],
  template: `
    <div>
      <h1 style="font-size:1.5rem">Comparar Pokémon</h1>
      <p class="muted">Escolha dois Pokémon para comparar status, altura, peso e tipos lado a lado.</p>
    </div>

    <section class="card">
      <div class="compare-pick">
        <app-pokemon-picker label="Pokémon 1" (selected)="pick('a', $event)" />
        <span class="vs" aria-hidden="true">VS</span>
        <app-pokemon-picker label="Pokémon 2" (selected)="pick('b', $event)" />
      </div>
    </section>

    @if (a() && b()) {
      <section class="card">
        <div class="compare-heads">
          @for (p of [a()!, b()!]; track p.id) {
            <div class="compare-head">
              <img [src]="p.artwork" [alt]="'Arte oficial de ' + capitalize(p.name)" width="160" height="160" />
              <span class="muted">{{ padId(p.id) }}</span>
              <h2 style="margin:0">{{ capitalize(p.name) }}</h2>
              <div class="types">
                @for (t of p.types; track t) { <app-type-badge [type]="t" /> }
              </div>
            </div>
          }
        </div>
      </section>

      <section class="card" aria-labelledby="cmp-stats">
        <h2 id="cmp-stats">Status base</h2>
        <div class="compare-stats">
          @for (row of rows(); track row.name) {
            <div class="cmp-row">
              <div class="cmp-values">
                <span [class.win]="row.a > row.b">{{ row.a }}</span>
                <span class="label">{{ row.label }}</span>
                <span class="right" [class.win]="row.b > row.a">{{ row.b }}</span>
              </div>
              <div class="cmp-bars" aria-hidden="true">
                <div class="bar left"><span [style.width.%]="(row.a / MAX_STAT) * 100" [style.background]="row.color"></span></div>
                <div class="bar"><span [style.width.%]="(row.b / MAX_STAT) * 100" [style.background]="row.color"></span></div>
              </div>
            </div>
          }
          <div class="cmp-row stat-total" style="border-top:1px solid var(--border);padding-top:8px">
            <div class="cmp-values">
              <span [class.win]="totalA() > totalB()" data-testid="total-a">{{ totalA() }}</span>
              <span class="label">Total</span>
              <span class="right" [class.win]="totalB() > totalA()" data-testid="total-b">{{ totalB() }}</span>
            </div>
          </div>
        </div>
      </section>

      <div class="cmp-meta">
        <section class="card"><p class="muted">Altura</p><strong>{{ formatHeight(a()!.heightDm) }}</strong> · <strong>{{ formatHeight(b()!.heightDm) }}</strong></section>
        <section class="card"><p class="muted">Peso</p><strong>{{ formatWeight(a()!.weightHg) }}</strong> · <strong>{{ formatWeight(b()!.weightHg) }}</strong></section>
      </div>
    } @else {
      <div class="card state">
        <span class="emoji" aria-hidden="true">⚖️</span>
        <h2>Selecione dois Pokémon</h2>
        <p class="muted">Use os campos acima para buscar por nome ou número.</p>
      </div>
    }
  `,
})
export class ComparePage {
  /** Query params ?a=&b= */
  private readonly api = inject(PokeApiService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.queryParamMap, { initialValue: this.route.snapshot.queryParamMap });
  private readonly aId = computed(() => this.params().get('a') ?? undefined);
  private readonly bId = computed(() => this.params().get('b') ?? undefined);
  protected readonly MAX_STAT = MAX_STAT;
  protected readonly capitalize = capitalize;
  protected readonly padId = padId;
  protected readonly formatHeight = formatHeight;
  protected readonly formatWeight = formatWeight;

  private load(id: string | undefined) {
    if (!id) return of(null);
    return this.api.getPokemon(id.toLowerCase()).pipe(catchError(() => of(null)));
  }

  protected readonly a = toSignal(toObservable(this.aId).pipe(switchMap((id) => this.load(id))), { initialValue: null });
  protected readonly b = toSignal(toObservable(this.bId).pipe(switchMap((id) => this.load(id))), { initialValue: null });


  protected readonly rows = computed(() => {
    const a = this.a();
    const b = this.b();
    if (!a || !b) return [];
    return a.stats.map((s) => ({
      name: s.name,
      label: STAT_LABELS[s.name] ?? s.name,
      color: STAT_COLORS[s.name] ?? '#94a3b8',
      a: s.value,
      b: b.stats.find((x) => x.name === s.name)?.value ?? 0,
    }));
  });
  protected readonly totalA = computed(() => (this.a()?.stats ?? []).reduce((s, x) => s + x.value, 0));
  protected readonly totalB = computed(() => (this.b()?.stats ?? []).reduce((s, x) => s + x.value, 0));

  pick(slot: 'a' | 'b', id: number) {
    void this.router.navigate([], { queryParams: { [slot]: id }, queryParamsHandling: 'merge' });
  }
}

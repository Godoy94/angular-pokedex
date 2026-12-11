import { Component, DestroyRef, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';
import { GENERATIONS, TYPES } from '../../core/data/types';
import { PokemonSummary } from '../../core/models/models';
import { PokeApiService } from '../../core/services/poke-api.service';
import { normalize } from '../../core/utils/format';
import { PokemonCard } from '../../shared/components/pokemon-card';

const PAGE_SIZE = 24;

@Component({
  selector: 'app-list',
  imports: [PokemonCard],
  template: `
    <section class="card" aria-label="Filtros">
      <div class="toolbar">
        <label class="field search-box">
          <span>Buscar por nome ou número</span>
          <span class="icon" aria-hidden="true">🔍</span>
          <input
            type="search"
            placeholder="Ex.: pikachu ou 25"
            autocomplete="off"
            [value]="searchInput()"
            (input)="onSearch($event)"
          />
        </label>
        <label class="field">
          <span>Tipo</span>
          <select [value]="type()" (change)="onType($event)">
            <option value="">Todos os tipos</option>
            @for (t of types; track t.name) {
              <option [value]="t.name">{{ t.label }}</option>
            }
          </select>
        </label>
        <label class="field">
          <span>Geração</span>
          <select [value]="generation()" (change)="onGeneration($event)">
            <option value="">Todas as gerações</option>
            @for (g of generations; track g.id) {
              <option [value]="g.id">{{ g.label }} · {{ g.region }}</option>
            }
          </select>
        </label>
        <button type="button" class="btn btn-ghost" [disabled]="!hasFilters()" (click)="clearFilters()">Limpar</button>
      </div>
    </section>

    <div class="result-info" aria-live="polite">
      <span data-testid="result-count">
        @if (listLoading()) { Carregando Pokédex… }
        @else { {{ filtered().length }} {{ filtered().length === 1 ? 'Pokémon encontrado' : 'Pokémon encontrados' }} }
      </span>
      @if (filterLoading()) { <span>Aplicando filtro…</span> }
    </div>

    @if (listError()) {
      <div class="card state" role="alert">
        <span class="emoji" aria-hidden="true">😵</span>
        <h2>Não foi possível carregar a Pokédex</h2>
        <p class="muted">Verifique sua conexão e tente novamente.</p>
        <button type="button" class="btn btn-primary" (click)="retry()">Tentar novamente</button>
      </div>
    } @else if (listLoading()) {
      <div class="grid" aria-hidden="true">
        @for (i of skeletonItems; track i) { <div class="skeleton sk-card"></div> }
      </div>
    } @else if (filtered().length === 0) {
      <div class="card state">
        <span class="emoji" aria-hidden="true">🔎</span>
        <h2>Nenhum Pokémon encontrado</h2>
        <p class="muted">Tente outro nome, número ou combinação de filtros.</p>
      </div>
    } @else {
      <section class="grid" aria-label="Lista de Pokémon">
        @for (p of visible(); track p.id) {
          <app-pokemon-card [summary]="p" (teamMessage)="showToast($event)" />
        }
        @if (visible().length < filtered().length) {
          @for (i of skeletonRow; track i) { <div class="skeleton sk-card"></div> }
        }
      </section>
      <div #sentinel class="sentinel" aria-hidden="true"></div>
      @if (visible().length < filtered().length) {
        <div class="load-more">
          <button type="button" class="btn btn-ghost" (click)="loadMore()">Carregar mais</button>
        </div>
      }
    }
  `,
})
export class ListPage {
  private readonly api = inject(PokeApiService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly types = TYPES;
  protected readonly generations = GENERATIONS;
  protected readonly skeletonItems = Array.from({ length: 12 }, (_, i) => i);
  protected readonly skeletonRow = Array.from({ length: 4 }, (_, i) => i);

  private readonly params = toSignal(this.route.queryParamMap, { initialValue: this.route.snapshot.queryParamMap });
  protected readonly search = computed(() => this.params().get('q') ?? '');
  protected readonly type = computed(() => this.params().get('tipo') ?? '');
  protected readonly generation = computed(() => this.params().get('geracao') ?? '');
  protected readonly searchInput = signal(this.route.snapshot.queryParamMap.get('q') ?? '');

  private readonly retryKey = signal(0);
  private readonly all = signal<PokemonSummary[] | null>(null);
  protected readonly listLoading = computed(() => this.all() === null && !this.listError());
  protected readonly listError = signal(false);

  private readonly typeIds = signal<Set<number> | null>(null);
  private readonly generationIds = signal<Set<number> | null>(null);
  protected readonly filterLoading = signal(false);

  protected readonly visibleCount = signal(PAGE_SIZE);

  protected readonly hasFilters = computed(() => !!(this.search() || this.type() || this.generation()));

  protected readonly filtered = computed(() => {
    const all = this.all() ?? [];
    const term = normalize(this.search()).replace(/^#/, '');
    const typeIds = this.type() ? this.typeIds() : null;
    const genIds = this.generation() ? this.generationIds() : null;
    if ((this.type() && !typeIds) || (this.generation() && !genIds)) return [];
    return all.filter((p) => {
      if (typeIds && !typeIds.has(p.id)) return false;
      if (genIds && !genIds.has(p.id)) return false;
      if (!term) return true;
      if (/^\d+$/.test(term)) return String(p.id).includes(term);
      return normalize(p.name).includes(term);
    });
  });

  protected readonly visible = computed(() => this.filtered().slice(0, this.visibleCount()));

  private readonly sentinel = viewChild<ElementRef<HTMLElement>>('sentinel');

  constructor() {
    // lista completa
    toObservable(this.retryKey)
      .pipe(
        switchMap(() => {
          this.listError.set(false);
          return this.api.getAllPokemon().pipe(
            catchError(() => {
              this.listError.set(true);
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((list) => {
        if (list) this.all.set(list);
      });

    // filtro por tipo
    toObservable(this.type)
      .pipe(distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((type) => {
        this.typeIds.set(null);
        if (!type) return;
        this.filterLoading.set(true);
        this.api
          .getTypeIds(type)
          .pipe(catchError(() => of(new Set<number>())))
          .subscribe((ids) => {
            if (this.type() === type) {
              this.typeIds.set(ids);
              this.filterLoading.set(false);
            }
          });
      });

    // filtro por geração
    toObservable(this.generation)
      .pipe(distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((gen) => {
        this.generationIds.set(null);
        const id = Number(gen);
        if (!gen || !Number.isInteger(id)) return;
        this.filterLoading.set(true);
        this.api
          .getGenerationIds(id)
          .pipe(catchError(() => of(new Set<number>())))
          .subscribe((ids) => {
            if (this.generation() === gen) {
              this.generationIds.set(ids);
              this.filterLoading.set(false);
            }
          });
      });

    // busca com debounce -> query param
    toObservable(this.searchInput)
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        if (value !== this.search()) this.updateParams({ q: value || null });
      });

    // volta ao início da lista quando os filtros mudam
    effect(() => {
      this.search();
      this.type();
      this.generation();
      this.visibleCount.set(PAGE_SIZE);
    });

    // rolagem infinita
    effect((onCleanup) => {
      const el = this.sentinel()?.nativeElement;
      if (!el || typeof IntersectionObserver === 'undefined') return;
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) this.loadMore();
        },
        { rootMargin: '400px' },
      );
      observer.observe(el);
      onCleanup(() => observer.disconnect());
    });
  }

  loadMore() {
    if (this.visibleCount() < this.filtered().length) this.visibleCount.update((n) => n + PAGE_SIZE);
  }

  retry() {
    this.all.set(null);
    this.retryKey.update((k) => k + 1);
  }

  onSearch(event: Event) {
    this.searchInput.set((event.target as HTMLInputElement).value);
  }
  onType(event: Event) {
    this.updateParams({ tipo: (event.target as HTMLSelectElement).value || null });
  }
  onGeneration(event: Event) {
    this.updateParams({ geracao: (event.target as HTMLSelectElement).value || null });
  }
  clearFilters() {
    this.searchInput.set('');
    this.updateParams({ q: null, tipo: null, geracao: null });
  }

  showToast(message: string) {
    window.dispatchEvent(new CustomEvent('pokedex-toast', { detail: message }));
  }

  private updateParams(queryParams: Record<string, string | null>) {
    void this.router.navigate([], { relativeTo: this.route, queryParams, queryParamsHandling: 'merge', replaceUrl: true });
  }
}

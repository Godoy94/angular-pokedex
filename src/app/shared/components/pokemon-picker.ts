import { Component, computed, inject, input, output, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, of } from 'rxjs';
import { PokeApiService } from '../../core/services/poke-api.service';
import { capitalize, normalize, padId } from '../../core/utils/format';

/** Campo de busca com sugestões (autocomplete) para escolher um Pokémon. */
@Component({
  selector: 'app-pokemon-picker',
  template: `
    <div class="picker" (focusout)="onFocusOut($event)">
      <label class="field">
        <span>{{ label() }}</span>
        <input
          type="text"
          role="combobox"
          [attr.aria-expanded]="open() && suggestions().length > 0"
          aria-autocomplete="list"
          aria-controls="picker-listbox"
          autocomplete="off"
          [placeholder]="placeholder()"
          [value]="text()"
          (input)="onInput($event)"
          (focus)="open.set(true)"
          (keydown)="onKey($event)"
        />
      </label>
      @if (open() && suggestions().length > 0) {
        <ul id="picker-listbox" class="picker-list" role="listbox">
          @for (s of suggestions(); track s.id; let i = $index) {
            <li role="option" [attr.aria-selected]="i === highlight()">
              <button
                type="button"
                class="picker-option"
                [class.active]="i === highlight()"
                (mousedown)="$event.preventDefault()"
                (click)="choose(s.id)"
              >
                <span class="muted">{{ padId(s.id) }}</span> {{ capitalize(s.name) }}
              </button>
            </li>
          }
        </ul>
      }
    </div>
  `,
  styles: `
    .picker { position: relative; }
    .picker-list {
      position: absolute; z-index: 25; top: calc(100% + 4px); left: 0; right: 0; margin: 0; padding: 6px; list-style: none;
      background: var(--surface); border: 1px solid var(--border); border-radius: 12px; box-shadow: var(--shadow); max-height: 280px; overflow: auto;
    }
    .picker-list button { width: 100%; border: 0; background: none; color: inherit; font: inherit; text-align: left; padding: 8px 10px; border-radius: 8px; cursor: pointer; display: flex; gap: 8px; }
    .picker-list button.active, .picker-list button:hover { background: var(--hover); }
  `,
})
export class PokemonPicker {
  readonly label = input('Pokémon');
  readonly placeholder = input('Digite nome ou número…');
  readonly selected = output<number>();

  private readonly api = inject(PokeApiService);
  protected readonly text = signal('');
  protected readonly open = signal(false);
  protected readonly highlight = signal(0);
  protected readonly capitalize = capitalize;
  protected readonly padId = padId;

  private readonly all = toSignal(this.api.getAllPokemon().pipe(catchError(() => of([]))), { initialValue: [] });
  private readonly debounced = toSignal(
    toObservable(this.text).pipe(debounceTime(250), distinctUntilChanged()),
    { initialValue: '' },
  );

  protected readonly suggestions = computed(() => {
    const term = normalize(this.debounced()).replace(/^#/, '');
    if (!term) return [];
    const list = this.all();
    const numeric = /^\d+$/.test(term);
    const starts = list.filter((p) => (numeric ? String(p.id).startsWith(term) : normalize(p.name).startsWith(term)));
    const contains = list.filter((p) => !starts.includes(p) && !numeric && normalize(p.name).includes(term));
    return [...starts, ...contains].slice(0, 8);
  });

  onInput(event: Event) {
    this.text.set((event.target as HTMLInputElement).value);
    this.open.set(true);
    this.highlight.set(0);
  }

  onKey(event: KeyboardEvent) {
    const list = this.suggestions();
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.highlight.update((h) => Math.min(h + 1, list.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.highlight.update((h) => Math.max(h - 1, 0));
    } else if (event.key === 'Enter') {
      const pick = list[this.highlight()];
      if (pick) {
        event.preventDefault();
        this.choose(pick.id);
      }
    } else if (event.key === 'Escape') {
      this.open.set(false);
    }
  }

  onFocusOut(event: FocusEvent) {
    if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node)) this.open.set(false);
  }

  choose(id: number) {
    const found = this.all().find((p) => p.id === id);
    this.text.set(found ? capitalize(found.name) : String(id));
    this.open.set(false);
    this.selected.emit(id);
  }
}

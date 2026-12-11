import { Component, computed, input } from '@angular/core';
import { typeInfo } from '../../core/data/types';
import { formatMultiplier } from '../../core/utils/matchups';

@Component({
  selector: 'app-type-badge',
  template: `
    <span class="type-badge" [class.mult]="multiplier() !== null" [style.--tc]="info().color">
      {{ info().label }}
      @if (multiplier() !== null) {
        <span class="m">{{ formatMultiplier(multiplier()!) }}</span>
      }
    </span>
  `,
  styles: `:host { display: inline-flex; }`,
})
export class TypeBadge {
  readonly type = input.required<string>();
  readonly multiplier = input<number | null>(null);
  protected readonly info = computed(() => typeInfo(this.type()));
  protected readonly formatMultiplier = formatMultiplier;
}

import { Component, OnDestroy, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TeamService } from './core/services/team.service';
import { ThemeService } from './core/services/theme.service';

@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App implements OnDestroy {
  protected readonly theme = inject(ThemeService);
  protected readonly team = inject(TeamService);
  protected readonly toast = signal<string | null>(null);
  private timer: ReturnType<typeof setTimeout> | null = null;

  private readonly onToast = (event: Event) => {
    this.showToast((event as CustomEvent<string>).detail);
  };

  constructor() {
    window.addEventListener('pokedex-toast', this.onToast);
  }

  showToast(message: string) {
    this.toast.set(message);
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.toast.set(null), 3000);
  }

  ngOnDestroy() {
    window.removeEventListener('pokedex-toast', this.onToast);
    if (this.timer) clearTimeout(this.timer);
  }
}

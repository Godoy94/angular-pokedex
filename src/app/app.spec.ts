import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('cria o app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renderiza a marca e a navegação em pt-BR', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.brand')?.textContent).toContain('Pokédex');
    const links = [...el.querySelectorAll('.nav a')].map((a) => a.textContent?.trim());
    expect(links).toEqual(['Pokédex', 'Comparar', 'Minha equipe (0/6)']);
  });

  it('alterna o tema claro/escuro', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const before = document.documentElement.dataset['theme'];
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.topbar button')!.click();
    await fixture.whenStable();
    expect(document.documentElement.dataset['theme']).not.toBe(before);
  });

  it('exibe toast disparado por evento global', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    window.dispatchEvent(new CustomEvent('pokedex-toast', { detail: 'Sua equipe já tem 6 Pokémon.' }));
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('.toast')?.textContent).toContain('6 Pokémon');
  });
});

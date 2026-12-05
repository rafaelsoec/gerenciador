import { Component, computed, forwardRef, inject, input, OnInit, signal } from '@angular/core';

import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';

import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { CadastrosFiscaisService } from '../../services/cadastros-fiscais.service';
import { MunicipioDTO } from '../../dtos/MunicipioDTO';
import { SelectAutocompleteComponent } from '../../shared/auto-select/auto-select';

@Component({
  selector: 'app-municipio',
  standalone: true,
  imports: [FormsModule, MatFormFieldModule, MatInputModule, SelectAutocompleteComponent],
  templateUrl: './municipio.component.html',
  styleUrl: './municipio.component.css',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CampoMunicipioComponent),
      multi: true,
    },
  ],
})
export class CampoMunicipioComponent implements ControlValueAccessor, OnInit {
  private readonly cadastrosFiscaisService = inject(CadastrosFiscaisService);

  label = input('Município');
  placeholder = input('Selecione um município');
  required = input(false);
  uf = input('');
  disabled = input(false);

  readonly municipios = signal<MunicipioDTO[]>([]);
  readonly carregandoMunicipios = signal(false);
  readonly municipioSelecionado = signal<number | null>(null);

  private disabledCva = signal(false);

  get isDisabled(): boolean {
    return this.disabled() || this.disabledCva();
  }

  private onChange: (value: number | null) => void = () => {};
  protected onTouched: () => void = () => {};

  readonly municipiosFiltrados = computed(() =>
    this.municipios()
      .filter((mun) => !this.uf() || this.uf() === mun.uf)
      .map((mun) => ({
        label: mun.nome,
        value: mun.nome,
      })),
  );

  ngOnInit(): void {
    this.buscarMunicipios();
  }

  private buscarMunicipios(): void {
    this.carregandoMunicipios.set(true);

    this.cadastrosFiscaisService.buscarMunicipios().subscribe({
      next: (municipios) => {
        this.municipios.set(municipios);
        this.carregandoMunicipios.set(false);
      },
      error: () => {
        this.carregandoMunicipios.set(false);
      },
    });
  }

  writeValue(value: number | null): void {
    this.municipioSelecionado.set(value);
  }

  registerOnChange(fn: (value: number | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabledCva.set(disabled);
  }

  selecionarMunicipio(codigoIbge: number | null): void {
    this.municipioSelecionado.set(codigoIbge);
    this.onChange(codigoIbge);
    this.onTouched();
  }
}

import { Component, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup, ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { FormaPagamentoEnum } from '../../enums/FormaPagamentoEnum';
import { MatIcon } from '@angular/material/icon';
import { MatError, MatFormField, MatLabel } from '@angular/material/input';
import { MoedaPipe } from '../../pipes/moeda-pipe';
import { MatProgressSpinner } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-cadastro-assinatura',
  templateUrl: './cadastro-assinatura.html',
  styleUrl: './cadastro-assinatura.scss',
  imports: [
    MatIcon,
    MatError,
    MatLabel,
    MatFormField,
    ReactiveFormsModule,
    MoedaPipe,
    MatProgressSpinner,
  ],
})
export class CadastroAssinaturaComponent {
  mostrarSenha = signal(false);
  carregando = signal(false);
  erro = signal<string | null>(null);

  formaPagamento = signal<FormaPagamentoEnum>(FormaPagamentoEnum.CARTAO_CREDITO);

  public form: FormGroup;

  valorMensal = 49.9;

  constructor(private formBuilder: FormBuilder) {
    this.form = formBuilder.group(
      {
        nome: ['', Validators.required],
        email: ['', [Validators.required, Validators.email]],
        senha: ['', [Validators.required, Validators.minLength(8)]],
        confirmarSenha: ['', Validators.required],
      },
      {
        validators: this.validarSenhas,
      },
    );
  }

  toggleSenha(): void {
    this.mostrarSenha.update((valor) => !valor);
  }

  selecionarPagamento(forma: FormaPagamentoEnum): void {
    this.formaPagamento.set(forma);
  }

  isFormPix(valor: FormaPagamentoEnum) {
    return (
      valor === FormaPagamentoEnum.PIX
    );
  }

  isFormCartao(valor: FormaPagamentoEnum) {
    return (
      valor === FormaPagamentoEnum.CARTAO_CREDITO || valor === FormaPagamentoEnum.CARTAO_DEBITO
    );
  }

  private validarSenhas(control: AbstractControl): ValidationErrors | null {
    const senha = control.get('senha')?.value;
    const confirmar = control.get('confirmarSenha')?.value;

    if (!senha || !confirmar) {
      return null;
    }

    return senha === confirmar ? null : { senhasDiferentes: true };
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    // Aqui entra a integração com o Mercado Pago.
    // CARTAO: obter token pelo CardForm.
    // PIX: solicitar criação da cobrança ao backend.
  }

  protected readonly FormaPagamentoEnum = FormaPagamentoEnum;
}

import { inject, Injectable } from '@angular/core';

import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({
  providedIn: 'root',
})
export class AlertaService {
  private readonly snackBar = inject(MatSnackBar);
  private readonly titulo = '';

  constructor() {}

  sucesso(mensagem: string): void {
    this.snackBar.open(mensagem, this.titulo, {
      duration: 3000,
      horizontalPosition: 'end',
      verticalPosition: 'top',
      panelClass: ['alerta-sucesso'],
    });
  }

  erro(erro: any): void {
    let mensagem: string = this.recuperarErro(erro);
    this.snackBar.open(mensagem, this.titulo, {
      duration: 3000,
      horizontalPosition: 'end',
      verticalPosition: 'top',
      panelClass: ['alerta-erro'],
    });
  }

  aviso(mensagem: string): void {
    this.snackBar.open(mensagem, this.titulo, {
      duration: 3000,
      horizontalPosition: 'end',
      verticalPosition: 'top',
      panelClass: ['alerta-aviso'],
    });
  }

  recuperarErro(erro: any): string {
    let mensagem: string = 'Houve um erro inesperado. Tente novamente.';

    if (erro){
      Object.keys(erro).forEach((key) => {
        if (typeof erro[key] !== 'string') {
          mensagem = this.recuperarErro(erro[key]);
        } else if (key === 'mensagem' || key === 'message') {
          mensagem = erro[key];
        }
      });
    }

    return mensagem;
  }
}

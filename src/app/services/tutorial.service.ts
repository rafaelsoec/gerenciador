import { Injectable, signal, computed } from '@angular/core';
import { Router } from '@angular/router';

export interface TutorialPasso {
  /** seletor CSS do elemento a destacar — null para overlay centralizado */
  alvo: string | null;
  titulo: string;
  texto: string;
  /** rota para navegar antes de exibir este passo */
  rota?: string;
  /** posição preferencial do tooltip em relação ao alvo */
  posicao?: 'top' | 'bottom' | 'left' | 'right';
}

export interface Tutorial {
  id: string;
  nome: string;
  passos: TutorialPasso[];
}

export const TUTORIAIS: Tutorial[] = [
  {
    id: 'produto',
    nome: 'Cadastrar Produto',
    passos: [
      {
        alvo: null,
        titulo: 'Bem-vindo ao Tutorial de Produtos 📦',
        texto: 'Vamos aprender a cadastrar um novo produto no sistema. São apenas 3 passos simples.',
      },
      {
        alvo: '[data-tutorial="menu-produtos"]',
        titulo: 'Passo 1 · Menu Produtos',
        texto: 'Clique em <strong>Produtos</strong> no menu lateral para acessar a listagem de produtos.',
        rota: '/produtos',
        posicao: 'right',
      },
      {
        alvo: '[data-tutorial="btn-novo-produto"]',
        titulo: 'Passo 2 · Novo Produto',
        texto: 'Clique no botão <strong>"Cadastrar Novo Produto"</strong> para abrir o formulário de cadastro.',
        posicao: 'bottom',
      },
      {
        alvo: null,
        titulo: 'Passo 3 · Preencha o Formulário',
        texto:
          'No formulário preencha: <br><br>' +
          '• <strong>Nome</strong> — nome do produto<br>' +
          '• <strong>NCM</strong> — código fiscal (ex: 8471.30.19)<br>' +
          '• <strong>Preço (R$)</strong> — valor de venda<br>' +
          '• <strong>Estoque</strong> — quantidade disponível<br><br>' +
          'Clique em <strong>Salvar</strong> para concluir.',
      },
      {
        alvo: null,
        titulo: 'Produto Cadastrado! ✅',
        texto:
          'O produto aparecerá na tabela e poderá ser editado diretamente clicando em qualquer célula. Agora você já pode usá-lo em pedidos e notas fiscais.',
      },
    ],
  },
  {
    id: 'nota-fiscal',
    nome: 'Emitir Nota Fiscal',
    passos: [
      {
        alvo: null,
        titulo: 'Bem-vindo ao Tutorial de Notas Fiscais 🧾',
        texto:
          'Vamos emitir uma nota fiscal. Você precisará ter um <strong>produto</strong>, um <strong>cliente</strong> e um <strong>pedido</strong> cadastrados antes de começar.',
      },
      {
        alvo: '[data-tutorial="menu-pedidos"]',
        titulo: 'Passo 1 · Acesse Pedidos',
        texto:
          'Primeiro, certifique-se que existe um pedido com status <strong>Pendente</strong>. Clique em <strong>Pedidos</strong> no menu.',
        rota: '/pedidos',
        posicao: 'right',
      },
      {
        alvo: '[data-tutorial="menu-notas-fiscais"]',
        titulo: 'Passo 2 · Acesse Notas Fiscais',
        texto: 'Clique em <strong>Notas Fiscais</strong> no menu lateral para ver as notas existentes.',
        rota: '/notas-fiscais',
        posicao: 'right',
      },
      {
        alvo: '[data-tutorial="btn-nova-nf"]',
        titulo: 'Passo 3 · Nova Nota Fiscal',
        texto: 'Clique no botão <strong>"Nova Nota Fiscal"</strong> para iniciar a emissão.',
        posicao: 'bottom',
      },
      {
        alvo: null,
        titulo: 'Passo 4 · Preencha a Nota',
        texto:
          'No formulário:<br><br>' +
          '1. Selecione a <strong>empresa emitente</strong><br>' +
          '2. Busque e selecione o <strong>pedido</strong> — os dados do destinatário e os itens preenchem automaticamente<br>' +
          '3. Informe <strong>Tipo</strong>, <strong>Natureza da Operação</strong> e <strong>Série</strong><br>' +
          '4. Revise os <strong>itens</strong>: NCM, CFOP e alíquotas (ICMS, IPI, PIS, COFINS)<br>' +
          '5. Clique em <strong>Salvar Nota Fiscal</strong>',
      },
      {
        alvo: null,
        titulo: 'Nota Fiscal Emitida! ✅',
        texto:
          'A nota será salva e ficará disponível na listagem. Você poderá editá-la ou visualizá-la a qualquer momento pelo menu Notas Fiscais.',
      },
    ],
  },
];

@Injectable({ providedIn: 'root' })
export class TutorialService {
  private _router!: Router;

  readonly ativo = signal(false);
  readonly tutorialAtual = signal<Tutorial | null>(null);
  readonly passoAtual = signal(0);

  readonly passo = computed(() => {
    const t = this.tutorialAtual();
    const i = this.passoAtual();
    return t ? t.passos[i] ?? null : null;
  });

  readonly totalPassos = computed(() => this.tutorialAtual()?.passos.length ?? 0);
  readonly ehUltimoPasso = computed(() => this.passoAtual() === this.totalPassos() - 1);
  readonly ehPrimeiroPasso = computed(() => this.passoAtual() === 0);

  iniciar(tutorialId: string, router: Router): void {
    debugger;
    const tutorial = TUTORIAIS.find((t) => t.id === tutorialId);
    if (!tutorial) return;
    this._router = router;
    this.tutorialAtual.set(tutorial);
    this.passoAtual.set(0);
    this.ativo.set(true);
    this._navegarSeNecessario(tutorial.passos[0]);
  }

  proximo(): void {
    const proximo = this.passoAtual() + 1;
    if (proximo >= this.totalPassos()) {
      this.encerrar();
      return;
    }
    this.passoAtual.set(proximo);
    const passo = this.tutorialAtual()?.passos[proximo];
    if (passo) this._navegarSeNecessario(passo);
  }

  anterior(): void {
    const anterior = this.passoAtual() - 1;
    if (anterior < 0) return;
    this.passoAtual.set(anterior);
    const passo = this.tutorialAtual()?.passos[anterior];
    if (passo) this._navegarSeNecessario(passo);
  }

  encerrar(): void {
    this.ativo.set(false);
    this.tutorialAtual.set(null);
    this.passoAtual.set(0);
  }

  private _navegarSeNecessario(passo: TutorialPasso): void {
    if (passo.rota && this._router) {
      this._router.navigateByUrl(passo.rota);
    }
  }
}

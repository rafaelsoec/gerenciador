import {
  ChangeDetectorRef,
  Component,
  inject,
  OnInit,
  signal,
  WritableSignal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { NgxMaskDirective } from 'ngx-mask';
import { catchError, forkJoin, tap, throwError } from 'rxjs';

import { PedidoService } from '../../../services/pedido.service';
import { NotaFiscalService } from '../../../services/nota-fiscal.service';
import { EmpresaService } from '../../../services/empresa.service';
import { AlertaService } from '../../../services/alerta.service';
import { PedidoDTO } from '../../../dtos/pedido/PedidoDTO';
import { EmpresaDTO } from '../../../dtos/empresa/EmpresaDTO';
import { NotaFiscalDTO } from '../../../dtos/nota-fiscal/NotaFiscalDTO';
import { TipoNotaFiscalEnum, TipoNotaFiscalLabel } from '../../../enums/TipoNotaFiscalEnum';
import { NaturezaOperacaoEnum, NaturezaOperacaoLabel } from '../../../enums/NaturezaOperacaoEnum';
import { FormaPagamentoEnum } from '../../../enums/FormaPagamentoEnum';
import { MoedaPipe } from '../../../pipes/moeda-pipe';
import { FormaPagamentoPipe } from '../../../pipes/forma-pagamento-pipe';
import { ClienteService } from '../../../services/cliente.service';
import { ClienteDTO } from '../../../dtos/cliente/ClienteDTO';
import { NumberUtils } from '../../../utils/NumberUtils';
import { CampoDataComponent } from '../../../components/data/data.component';
import { DateUtils } from '../../../utils/DateUtils';
import { CampoMoedaComponent } from '../../../components/moeda/moeda.component';
import { ScrollComponent } from '../../../components/scroll/scroll.component';
import { FooterComponent } from '../../../components/footer/footer.component';
import { HeaderPaginaComponent } from '../../../shared/header-pagina/header-pagina';
import { StatusNotaFiscalEnum } from '../../../enums/StatusNotaFiscalEnum';
import { SelectAutocompleteComponent } from '../../../shared/auto-select/auto-select';
import { TransportadoraService } from '../../../services/transportadora.service';
import { OpcaoCampo } from '../../../shared/form-cadastro/form-cadastro';
import { EmissaoNFForm, ItemNFForm } from '../emissao-nf/emissao-nf';
import { ItemPedidoDTO } from '../../../dtos/pedido/ItemPedidoDTO';

@Component({
  selector: 'app-emissao-nf',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule,
    MatDividerModule,
    NgxMaskDirective,
    MoedaPipe,
    FormaPagamentoPipe,
    CampoDataComponent,
    CampoMoedaComponent,
    ScrollComponent,
    FooterComponent,
    HeaderPaginaComponent,
    SelectAutocompleteComponent,
  ],
  templateUrl: './nova-emissao-nf.html',
  styleUrl: './nova-emissao-nf.css',
})
export class NovaEmissaoNFComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly pedidoService = inject(PedidoService);
  private readonly nfService = inject(NotaFiscalService);
  private readonly empresaService = inject(EmpresaService);
  private readonly transportadoraService = inject(TransportadoraService);
  private readonly clienteService = inject(ClienteService);
  private readonly alertaService = inject(AlertaService);
  private readonly cdr = inject(ChangeDetectorRef);
  pedidoId!: number;
  pedidos: PedidoDTO[] = [];
  pedido: PedidoDTO | null = null;
  empresas: EmpresaDTO[] = [];
  empresa: EmpresaDTO | null = null;
  cliente: ClienteDTO = new ClienteDTO();
  rota: string = '/notas-fiscais';

  readonly salvando = signal(false);
  readonly carregando = signal(true);
  readonly transportadorasDisponiveis: WritableSignal<OpcaoCampo[]> = signal([]);
  readonly pedidosDisponiveis: WritableSignal<OpcaoCampo[]> = signal([]);

  readonly tiposNF = Object.values(TipoNotaFiscalEnum).map((v) => ({
    value: v,
    label: TipoNotaFiscalLabel[v],
  }));

  readonly naturezas = Object.values(NaturezaOperacaoEnum).map((v) => ({
    value: v,
    label: NaturezaOperacaoLabel[v],
  }));

  readonly formasPagamento = Object.values(FormaPagamentoEnum);

  form: EmissaoNFForm = this._formVazio();
  itens: ItemNFForm[] = [];

  // totais calculados
  get valorProdutos(): number {
    return this.itens.reduce(
      (s, i) => NumberUtils.toNumber(s) + NumberUtils.toNumber(i.subtotal),
      0,
    );
  }

  get valorDesconto(): number {
    return this.itens.reduce(
      (s, i) => NumberUtils.toNumber(s) + NumberUtils.toNumber(i.desconto),
      0,
    );
  }

  get valorIcms(): number {
    return this.itens.reduce(
      (s, i) =>
        NumberUtils.toNumber(s) +
        (NumberUtils.toNumber(i.subtotal) * NumberUtils.toNumber(i.icms)) / 100,
      0,
    );
  }

  get valorIr(): number {
    return this.itens.reduce(
      (s, i) =>
        NumberUtils.toNumber(s) +
        (NumberUtils.toNumber(i.subtotal) * NumberUtils.toNumber(i.ir)) / 100,
      0,
    );
  }

  get valorIpi(): number {
    return this.itens.reduce(
      (s, i) =>
        NumberUtils.toNumber(s) +
        (NumberUtils.toNumber(i.subtotal) * NumberUtils.toNumber(i.ipi)) / 100,
      0,
    );
  }

  get valorInss(): number {
    return this.itens.reduce(
      (s, i) =>
        NumberUtils.toNumber(s) +
        (NumberUtils.toNumber(i.subtotal) * NumberUtils.toNumber(i.inss)) / 100,
      0,
    );
  }

  get valorPis(): number {
    return this.itens.reduce(
      (s, i) =>
        NumberUtils.toNumber(s) +
        (NumberUtils.toNumber(i.subtotal) * NumberUtils.toNumber(i.pis)) / 100,
      0,
    );
  }

  get valorIss(): number {
    return this.itens.reduce(
      (s, i) =>
        NumberUtils.toNumber(s) +
        (NumberUtils.toNumber(i.subtotal) * NumberUtils.toNumber(i.issqn)) / 100,
      0,
    );
  }

  get valorCofins(): number {
    return this.itens.reduce(
      (s, i) =>
        NumberUtils.toNumber(s) +
        (NumberUtils.toNumber(i.subtotal) * NumberUtils.toNumber(i.cofins)) / 100,
      0,
    );
  }

  get valorTotal(): number {
    return (
      NumberUtils.toNumber(this.valorProdutos) -
      NumberUtils.toNumber(this.valorDesconto) +
      NumberUtils.toNumber(this.form.valorFrete || 0) +
      NumberUtils.toNumber(this.form.valorSeguro || 0) +
      NumberUtils.toNumber(this.form.valorOutros || 0)
    );
  }

  get invalido(): boolean {
    return (
      !this.form.tipo ||
      !this.form.naturezaOperacao ||
      !this.form.serie ||
      !this.form.dataEmissao ||
      !this.form.destinatarioNome ||
      !this.form.destinatarioIdentificador ||
      this.itens.length === 0
    );
  }

  ngOnInit(): void {
    this.rota = this.route.snapshot.queryParamMap.get('rota') ?? '/notas-fiscais';
    this.carregarNotaPorPedido();
  }

  private carregarNotaPorPedido() {
    // Busca pedido + primeira empresa em paralelo
    forkJoin({
      pedidos: this.pedidoService.listarPendentes(),
      empresas: this.empresaService.listar({ page: 0, size: 1000 }),
      transportadoras: this.transportadoraService.listar({ page: 0, size: 1000 }),
    }).subscribe({
      next: ({ pedidos, empresas, transportadoras }) => {
        var empresaDTOS = empresas.conteudo;
        this.transportadorasDisponiveis.set(
          transportadoras.conteudo.map((t) => ({
            label: t.nome,
            value: t.id,
          })),
        );

        this.pedidosDisponiveis.set(
          pedidos.map((t) => ({
            label: `${t.id} - ${t.clienteNome} -  ${new MoedaPipe().transform(t.valorTotal)}  - ${this.montarNomesItens(t.itens, 30)} `,
            value: t,
          })),
        );

        this.pedido = new PedidoDTO();
        this.empresas = empresaDTOS;
        this.empresa = empresaDTOS[0] ?? null;
        this.preencherForm(this.pedido, new NotaFiscalDTO());
        this.carregando.set(false);
        this.cdr.detectChanges();
      },
      error: (erro) => {
        this.alertaService.erro(erro.error ?? 'Erro ao carregar dados do pedido.');
        this.carregando.set(false);
        this.router.navigate(['/notas-fiscais']);
      },
    });
  }

  public atualizarDestinatario(dados: any) {
    this.preencherForm((dados as OpcaoCampo).value as PedidoDTO, new NotaFiscalDTO());
  }

  private preencherForm(pedido: PedidoDTO, notaFiscal: NotaFiscalDTO): void {
    const hoje = DateUtils.formatar(new Date(), 'DD/MM/YYYY');
    const cliente = pedido.cliente ?? new ClienteDTO();
    this.form = {
      tipo: TipoNotaFiscalEnum.NFE,
      naturezaOperacao: NaturezaOperacaoEnum.NONE,
      serie: '1',
      status: StatusNotaFiscalEnum.RASCUNHO,
      dataEmissao: hoje,
      dataEntradaSaida: hoje,
      destinatarioNome: cliente.nome,
      destinatarioIdentificador: cliente.identificador,
      destinatarioEmail: cliente.email,
      destinatarioLogradouro: cliente.logradouro,
      destinatarioNumero: cliente.numero,
      destinatarioBairro: cliente.bairro,
      destinatarioMunicipio: cliente.municipio,
      destinatarioUf: cliente.uf,
      destinatarioCep: cliente.cep,
      transportadoraId: notaFiscal?.transportadoraId,
      valorFrete: pedido.frete ?? 0,
      valorSeguro: 0,
      valorOutros: 0,
      formaPagamento: pedido.formaPagamento ?? '',
      informacoesAdicionais: pedido.observacao ?? '',
    };

    this.itens = pedido.itens.map((item) => ({
      produtoId: item.produtoId,
      produtoNome: item.produtoNome,
      quantidade: item.quantidade,
      descricao: item.descricao,
      precoUnitario: NumberUtils.toNumber(item.precoUnitario),
      desconto: NumberUtils.toNumber(item.desconto),
      icms: NumberUtils.toNumber(item.icms),
      issqn: NumberUtils.toNumber(item.issqn),
      ipi: NumberUtils.toNumber(item.ipi),
      pis: NumberUtils.toNumber(item.pis),
      ir: NumberUtils.toNumber(item.ir),
      inss: NumberUtils.toNumber(item.inss),
      cofins: NumberUtils.toNumber(item.cofins),
      ncm: item.ncm,
      cfop: item.cfop,
      subtotal: NumberUtils.toNumber(item.subtotal),
    }));
  }

  recalcularSubtotal(item: ItemNFForm): void {
    item.subtotal =
      NumberUtils.toNumber(item.quantidade) * NumberUtils.toNumber(item.precoUnitario) -
      NumberUtils.toNumber(item.desconto);
  }

  onSalvar(): void {
    if (this.invalido || !this.empresa) return;

    this.salvando.set(true);

    const payload: Omit<NotaFiscalDTO, 'id'> = {
      pedidoId: this.pedidoId ?? this.pedido?.id,
      empresaId: this.empresa.id,
      tipo: this.form.tipo as TipoNotaFiscalEnum,
      status: this.form.status ?? StatusNotaFiscalEnum.RASCUNHO,
      naturezaOperacao: this.form.naturezaOperacao as NaturezaOperacaoEnum,
      serie: this.form.serie,
      dataEmissao: this.form.dataEmissao,
      dataEntradaSaida: this.form.dataEntradaSaida || undefined,
      destinatarioNome: this.form.destinatarioNome,
      destinatarioIdentificador: this.form.destinatarioIdentificador,
      destinatarioEmail: this.form.destinatarioEmail || undefined,
      destinatarioLogradouro: this.form.destinatarioLogradouro || undefined,
      destinatarioNumero: this.form.destinatarioNumero || undefined,
      destinatarioBairro: this.form.destinatarioBairro || undefined,
      destinatarioMunicipio: this.form.destinatarioMunicipio || undefined,
      destinatarioUf: this.form.destinatarioUf || undefined,
      destinatarioCep: this.form.destinatarioCep || undefined,
      valorProdutos: this.valorProdutos,
      valorDesconto: this.valorDesconto,
      valorFrete: this.form.valorFrete || 0,
      valorSeguro: this.form.valorSeguro || 0,
      valorOutros: this.form.valorOutros || 0,
      valorIcms: this.valorIcms,
      valorIpi: this.valorIpi,
      valorPis: this.valorPis,
      valorCofins: this.valorCofins,
      valorInss: this.valorInss,
      valorIr: this.valorIr,
      valorIssqn: this.valorIss,
      valorTotal: this.valorTotal,
      formaPagamento: this.form.formaPagamento,
      transportadoraId: this.form.transportadoraId,
      valorPago: this.valorTotal,
      informacoesAdicionais: this.form.informacoesAdicionais || undefined,
      itens: this.itens,
    };

    this.nfService
      .emitir(payload)
      .pipe(
        tap((nf) => {
          this.alertaService.sucesso('Nota fiscal gerada com sucesso.');
          this.router.navigate([this.rota]);
        }),
        catchError((erro) => {
          this.salvando.set(false);
          this.alertaService.erro(erro.error ?? 'Erro ao emitir nota fiscal.');
          return throwError(() => erro);
        }),
      )
      .subscribe();
  }

  onCancelar(): void {
    this.router.navigate([this.rota]);
  }

  private _formVazio(): EmissaoNFForm {
    return {
      tipo: '',
      naturezaOperacao: '',
      serie: '1',
      status: StatusNotaFiscalEnum.RASCUNHO,
      dataEmissao: '',
      dataEntradaSaida: '',
      destinatarioNome: '',
      destinatarioIdentificador: '',
      destinatarioEmail: '',
      destinatarioLogradouro: '',
      destinatarioNumero: '',
      destinatarioBairro: '',
      destinatarioMunicipio: '',
      transportadoraId: null,
      destinatarioUf: '',
      destinatarioCep: '',
      valorFrete: 0,
      valorSeguro: 0,
      valorOutros: 0,
      formaPagamento: '',
      informacoesAdicionais: '',
    };
  }

  getSubTitulo(): string {
    return this.pedido ? `Pedido #${this.pedido?.id} --- ${this.pedido?.clienteNome}` : ``;
  }

  public recuperarDadosCliente(cliente: ClienteDTO) {
    this.form.destinatarioNome = cliente.nome;
    this.form.destinatarioIdentificador = cliente.identificador;
    this.form.destinatarioEmail = cliente.email;
    this.form.destinatarioLogradouro = cliente.logradouro;
    this.form.destinatarioNumero = cliente.numero;
    this.form.destinatarioBairro = cliente.bairro;
    this.form.destinatarioMunicipio = cliente.municipio;
    this.form.destinatarioUf = cliente.uf;
    this.form.destinatarioCep = cliente.cep;
    this.cdr.detectChanges();
  }

  montarNomesItens(itens: ItemPedidoDTO[], limiteCaracteres: number): string {
    if (!itens?.length || limiteCaracteres <= 0) {
      return '';
    }

    var texto = itens.map((item) => item.produtoNome.trim()).join(', ');

    return texto
      .substring(0, Math.min(texto.length, limiteCaracteres))
      .concat(limiteCaracteres > texto.length ? '' : '...');
  }

  isNotaServico() {
    return this.form.tipo == TipoNotaFiscalEnum.NFSE;
  }
}

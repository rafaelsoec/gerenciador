export enum NaturezaOperacaoEnum {
  NONE = '',
  VENDA = 'VENDA',
  DEVOLUCAO = 'DEVOLUCAO',
  TRANSFERENCIA = 'TRANSFERENCIA',
  REMESSA = 'REMESSA',
  PRESTACAO_SERVICO = 'PRESTACAO_SERVICO',
}

export const NaturezaOperacaoLabel: Record<NaturezaOperacaoEnum, string> = {
  [NaturezaOperacaoEnum.NONE]: 'Selecione uma natureza de operação',
  [NaturezaOperacaoEnum.VENDA]: 'Venda de Mercadoria',
  [NaturezaOperacaoEnum.DEVOLUCAO]: 'Devolucao de Mercadoria',
  [NaturezaOperacaoEnum.TRANSFERENCIA]: 'Transferencia',
  [NaturezaOperacaoEnum.REMESSA]: 'Remessa',
  [NaturezaOperacaoEnum.PRESTACAO_SERVICO]: 'Prestacao de Servico',
};

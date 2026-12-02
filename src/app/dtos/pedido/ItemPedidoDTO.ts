export interface ItemPedidoDTO {
  id: number;
  produtoId: number;
  produtoNome: string;
  quantidade: number;
  descricao: string;
  precoUnitario: number;
  desconto: number;
  subtotal: number;
  icms: number;
  issqn: number;
  ipi: number;
  pis: number;
  ir: number;
  inss: number;
  cofins: number;
  ncm: string;
  cfop: string;
}

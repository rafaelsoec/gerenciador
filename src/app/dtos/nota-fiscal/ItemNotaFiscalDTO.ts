export interface ItemNotaFiscalDTO {
  id?: number;
  produtoId: number;
  produtoNome: string;
  quantidade: number;
  precoUnitario: number;
  desconto: number;
  icms: number;
  ipi: number;
  pis: number;
  issqn: number;
  inss: number;
  ir: number;
  cofins: number;
  ncm: string;
  cfop: string;
  subtotal: number;
}

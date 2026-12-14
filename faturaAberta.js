// Tira da resposta do clique (Pix / codigo de barras) as faturas que ja constam
// como pagas: no Sonar (base cruzada, que inclui os pagos manuais) ou no portal
// da TIM (fatura que sumiu da lista de abertas). Na duvida, a fatura fica.

const soDigitos = s => String(s || '').replace(/\D/g, '');

// Nome do PDF: NOME_CPF_CUSTCODE_MM-AAAA.pdf (envios antigos nao tem custcode)
function chavesDoArquivo(arquivo) {
  const s = String(arquivo || '');
  return {
    custcode: soDigitos((s.match(/_(\d\.\d{6,})_/) || [])[1]),
    cpf: soDigitos((s.match(/_(\d{3}\.\d{3}\.\d{3}-\d{2}|\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})_/) || [])[1]),
  };
}

function faturasEmAberto(envios, base, portal) {
  return envios.filter(e => {
    if (!e.vencimento) return true;
    const { custcode, cpf } = chavesDoArquivo(e.arquivo);
    const clientes = custcode
      ? base.filter(c => soDigitos(c.custcode) === custcode)
      : cpf ? base.filter(c => soDigitos(c.cpf) === cpf) : [];
    // Sem custcode e com mais de um contrato no CPF, nao da para saber qual e
    if (clientes.length > 1 && !custcode) return true;

    const pagaNaBase = clientes.some(c => (c.faturas || [])
      .some(f => f.dataVencimento === e.vencimento && f.status === 'ADIMPLENTE'));
    const chave = custcode || soDigitos(clientes[0]?.custcode);
    const pagaNoPortal = !!portal[chave]?.faturas?.[e.vencimento]?.pagoEm;
    return !pagaNaBase && !pagaNoPortal;
  });
}

module.exports = { faturasEmAberto };

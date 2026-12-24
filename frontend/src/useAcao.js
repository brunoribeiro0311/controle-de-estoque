import { useState } from 'react';

// Executa ações da API numa página que mostra uma lista: guarda a mensagem e recarrega a lista.
// "busca" é o que o useBusca devolveu para essa lista.
export function useAcao(busca, avisoInicial = null) {
  const [aviso, setAviso] = useState(avisoInicial);
  const [executando, setExecutando] = useState(false);

  async function executar(acao) {
    setExecutando(true);
    try {
      const { mensagem } = await acao();
      setAviso({ tipo: 'sucesso', texto: mensagem });
    } catch (erro) {
      setAviso({ tipo: 'erro', texto: erro.message });
    }
    setExecutando(false);
    // Também quando falha: outra janela pode já ter mudado a lista.
    busca.recarregar();
  }

  // Com a API fora do ar, a ação e a lista falham juntas: basta um aviso.
  return { aviso: aviso?.texto === busca.erro ? null : aviso, executando, executar };
}

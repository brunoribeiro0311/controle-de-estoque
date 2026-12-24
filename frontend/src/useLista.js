import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { excluir } from './api.js';
import { useBusca } from './useBusca.js';

// O que as listas de produtos e de fornecedores têm em comum.
// "lista" é o caminho da API e também o endereço da página, como "/produtos".
export function useLista(lista) {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { dados: itens, erro, recarregar } = useBusca(lista);
  const [aviso, setAviso] = useState(state?.aviso ? { tipo: 'sucesso', texto: state.aviso } : null);

  // O formulário manda a mensagem de sucesso pelo histórico do navegador.
  // Depois de lida, ela sai de lá, para não voltar quando a página for recarregada.
  useEffect(() => {
    if (state?.aviso) navigate('.', { replace: true, state: null });
  }, [state, navigate]);

  async function aoExcluir(item, pergunta) {
    if (!window.confirm(pergunta)) return;
    try {
      const { mensagem } = await excluir(`${lista}/${item.id}`);
      setAviso({ tipo: 'sucesso', texto: mensagem });
    } catch (falha) {
      setAviso({ tipo: 'erro', texto: falha.message });
    }
    // Também quando falha: outra janela pode já ter excluído o item.
    recarregar();
  }

  // Com a API fora do ar, a exclusão e a lista falham juntas: basta um aviso.
  return { itens, erro, aviso: aviso?.texto === erro ? null : aviso, aoExcluir };
}

import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { excluir } from './api.js';
import { useAcao } from './useAcao.js';
import { useBusca } from './useBusca.js';

// O que as listas de produtos e de fornecedores têm em comum.
// "lista" é o caminho da API e também o endereço da página, como "/produtos".
export function useLista(lista) {
  const { state } = useLocation();
  const navigate = useNavigate();
  const busca = useBusca(lista);
  const { aviso, executar } = useAcao(busca, state?.aviso && { tipo: 'sucesso', texto: state.aviso });

  // O formulário manda a mensagem de sucesso pelo histórico do navegador.
  // Depois de lida, ela sai de lá, para não voltar quando a página for recarregada.
  useEffect(() => {
    if (state?.aviso) navigate('.', { replace: true, state: null });
  }, [state, navigate]);

  function aoExcluir(item, pergunta) {
    if (window.confirm(pergunta)) executar(() => excluir(`${lista}/${item.id}`));
  }

  return { itens: busca.dados, erro: busca.erro, aviso, aoExcluir };
}

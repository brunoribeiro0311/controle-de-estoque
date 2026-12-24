import { useEffect, useState } from 'react';
import { buscar } from './api.js';

// Busca um caminho da API quando a página abre e sempre que ele muda.
export function useBusca(caminho) {
  const [resposta, setResposta] = useState({});
  const [vezes, setVezes] = useState(0);

  useEffect(() => {
    if (!caminho) return undefined;
    let esperando = true;
    const guardar = (resultado) => {
      if (esperando) setResposta({ caminho, ...resultado });
    };
    buscar(caminho).then((dados) => guardar({ dados }), (erro) => guardar({ erro: erro.message }));
    // Se a página mudar antes de a resposta chegar, ela não interessa mais.
    return () => { esperando = false; };
  }, [caminho, vezes]);

  // A resposta de outro caminho não pode aparecer no lugar da que ainda vai chegar.
  const { dados = null, erro = '' } = resposta.caminho === caminho ? resposta : {};
  return { dados, erro, recarregar: () => setVezes((atual) => atual + 1) };
}

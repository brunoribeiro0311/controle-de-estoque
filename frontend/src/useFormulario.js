import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { cadastrar, editar } from './api.js';
import { useBusca } from './useBusca.js';

// O que os formulários de produto e de fornecedor têm em comum: carregar o cadastro
// a editar, guardar o que é digitado, enviar e mostrar os erros que a API devolve.
// "lista" é o caminho da API e também o endereço da página, como "/produtos".
export function useFormulario({ lista, vazio, paraTela, paraApi }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const busca = useBusca(id && `${lista}/${id}`);
  const [digitado, setDigitado] = useState({});
  const [erros, setErros] = useState({});
  const [falha, setFalha] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [recusas, setRecusas] = useState(0);

  const inicial = id ? busca.dados && paraTela(busca.dados) : vazio;
  const campos = inicial && { ...inicial, ...digitado };

  // A cada envio recusado, leva o cursor ao primeiro campo com erro.
  useEffect(() => {
    if (recusas > 0) document.querySelector('[aria-invalid="true"]')?.focus();
  }, [recusas]);

  function mudar(nome, valor) {
    setDigitado((atual) => ({ ...atual, [nome]: valor }));
    setErros((atual) => ({ ...atual, [nome]: undefined }));
  }

  function campo(nome) {
    return { name: nome, value: campos[nome], erro: erros[nome], aoMudar: (valor) => mudar(nome, valor) };
  }

  async function aoEnviar(evento) {
    evento.preventDefault();
    const dados = paraApi(campos, evento.currentTarget);
    setFalha('');
    setEnviando(true);
    try {
      const { mensagem } = await (id ? editar(`${lista}/${id}`, dados) : cadastrar(lista, dados));
      navigate(lista, { state: { aviso: mensagem } });
    } catch (erro) {
      setErros(erro.erros);
      setFalha(erro.message);
      setEnviando(false);
      setRecusas((atual) => atual + 1);
    }
  }

  return { editando: Boolean(id), campos, erros, falha: falha || busca.erro, enviando, campo, mudar, aoEnviar };
}

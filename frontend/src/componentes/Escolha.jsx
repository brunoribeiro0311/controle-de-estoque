import { Link } from 'react-router';
import { Campo } from './Campo.jsx';
import { Mensagem } from './Mensagem.jsx';

// Lista de escolha com os produtos ou fornecedores cadastrados. Sem nenhum, oferece o cadastro.
// "busca" é o que o useBusca devolveu para "lista"; "descrever" devolve o texto de cada opção.
export function Escolha({ rotulo, lista, busca, descrever, ...resto }) {
  const nome = rotulo.toLowerCase();
  if (busca.erro) return <Mensagem tipo="erro">{busca.erro}</Mensagem>;
  if (!busca.dados) return <p>Carregando...</p>;
  if (busca.dados.length === 0) {
    return <p className="vazio">Nenhum {nome} cadastrado. <Link to={`${lista}/novo`}>Cadastrar {nome}</Link></p>;
  }

  return (
    <Campo rotulo={rotulo} controle="select" {...resto}>
      <option value="">Selecione um {nome}</option>
      {busca.dados.map((item) => <option key={item.id} value={item.id}>{descrever(item)}</option>)}
    </Campo>
  );
}

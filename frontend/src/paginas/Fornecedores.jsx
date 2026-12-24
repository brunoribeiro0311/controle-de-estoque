import { Link } from 'react-router';
import { Cabecalho } from '../componentes/Cabecalho.jsx';
import { Mensagem } from '../componentes/Mensagem.jsx';
import { Tabela } from '../componentes/Tabela.jsx';
import { formatarCnpj, formatarTelefone } from '../formatos.js';
import { useLista } from '../useLista.js';

function perguntaAoExcluir(nome) {
  return `Excluir o fornecedor "${nome}"?\nAs associações dele com produtos também serão apagadas.`;
}

export function Fornecedores() {
  const { itens, erro, aviso, aoExcluir } = useLista('/fornecedores');

  return (
    <>
      <Cabecalho titulo="Fornecedores">
        <Link className="botao" to="/fornecedores/novo">Cadastrar fornecedor</Link>
      </Cabecalho>
      <Mensagem tipo={aviso?.tipo}>{aviso?.texto}</Mensagem>
      <Tabela
        itens={itens}
        erro={erro}
        vazio="Nenhum fornecedor cadastrado."
        colunas={['Nome', 'CNPJ', 'Telefone', 'E-mail', 'Contato', 'Ações']}
        linha={(fornecedor) => (
          <>
            <th scope="row">{fornecedor.nome}</th>
            <td>{formatarCnpj(fornecedor.cnpj)}</td>
            <td>{formatarTelefone(fornecedor.telefone)}</td>
            <td className="texto email">{fornecedor.email}</td>
            <td className="texto">{fornecedor.contato}</td>
            <td className="acoes">
              <Link to={`/associacao/fornecedor/${fornecedor.id}`} aria-label={`Produtos de ${fornecedor.nome}`}>Produtos</Link>
              <Link to={`/fornecedores/${fornecedor.id}`} aria-label={`Editar ${fornecedor.nome}`}>Editar</Link>
              <button
                type="button"
                className="perigo"
                aria-label={`Excluir ${fornecedor.nome}`}
                onClick={() => aoExcluir(fornecedor, perguntaAoExcluir(fornecedor.nome))}
              >
                Excluir
              </button>
            </td>
          </>
        )}
      />
    </>
  );
}

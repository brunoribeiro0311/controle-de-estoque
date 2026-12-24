import { Link } from 'react-router';
import { enderecoDaImagem } from '../api.js';
import { Cabecalho } from '../componentes/Cabecalho.jsx';
import { Mensagem } from '../componentes/Mensagem.jsx';
import { Tabela } from '../componentes/Tabela.jsx';
import { formatarData, formatarPreco } from '../formatos.js';
import { useLista } from '../useLista.js';

function perguntaAoExcluir(nome) {
  return `Excluir o produto "${nome}"?\nAs associações dele com fornecedores também serão apagadas.`;
}

export function Produtos() {
  const { itens, erro, aviso, aoExcluir } = useLista('/produtos');

  return (
    <>
      <Cabecalho titulo="Produtos">
        <Link className="botao" to="/produtos/novo">Cadastrar produto</Link>
      </Cabecalho>
      <Mensagem tipo={aviso?.tipo}>{aviso?.texto}</Mensagem>
      <Tabela
        itens={itens}
        erro={erro}
        vazio="Nenhum produto cadastrado."
        colunas={['Imagem', 'Nome', 'Código de Barras', 'Categoria', 'Quantidade', 'Preço', 'Validade', 'Ações']}
        linha={(produto) => (
          <>
            <td>
              {produto.imagem
                ? <img className="miniatura" src={enderecoDaImagem(produto.imagem)} alt="" />
                : <span className="miniatura" />}
            </td>
            <th scope="row">{produto.nome}</th>
            <td>{produto.codigoBarras}</td>
            <td className="texto">{produto.categoria}</td>
            <td>{produto.quantidade}</td>
            <td>{formatarPreco(produto.preco)}</td>
            <td>{formatarData(produto.dataValidade)}</td>
            <td className="acoes">
              <Link to={`/associacao/produto/${produto.id}`} aria-label={`Fornecedores de ${produto.nome}`}>Fornecedores</Link>
              <Link to={`/produtos/${produto.id}`} aria-label={`Editar ${produto.nome}`}>Editar</Link>
              <button
                type="button"
                className="perigo"
                aria-label={`Excluir ${produto.nome}`}
                onClick={() => aoExcluir(produto, perguntaAoExcluir(produto.nome))}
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

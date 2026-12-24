import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { cadastrar, enderecoDaImagem, excluir } from '../api.js';
import { AbasDaAssociacao } from '../componentes/AbasDaAssociacao.jsx';
import { Cabecalho } from '../componentes/Cabecalho.jsx';
import { Detalhes } from '../componentes/Detalhes.jsx';
import { Escolha } from '../componentes/Escolha.jsx';
import { Mensagem } from '../componentes/Mensagem.jsx';
import { Tabela } from '../componentes/Tabela.jsx';
import { formatarCnpj } from '../formatos.js';
import { useAcao } from '../useAcao.js';
import { useBusca } from '../useBusca.js';

function FornecedoresDoProduto({ produtoId }) {
  const caminho = `/produtos/${produtoId}/fornecedores`;
  const fornecedores = useBusca('/fornecedores');
  const associados = useBusca(caminho);
  const { aviso, executando, executar } = useAcao(associados);
  const [escolhido, setEscolhido] = useState('');

  function aoAssociar(evento) {
    evento.preventDefault();
    executar(async () => {
      const resposta = await cadastrar(caminho, { fornecedorId: escolhido });
      setEscolhido('');
      return resposta;
    });
  }

  return (
    <>
      <form className="em-linha" onSubmit={aoAssociar}>
        <Escolha
          rotulo="Fornecedor"
          lista="/fornecedores"
          busca={fornecedores}
          descrever={(fornecedor) => `${fornecedor.nome} (${formatarCnpj(fornecedor.cnpj)})`}
          value={escolhido}
          aoMudar={setEscolhido}
        />
        {fornecedores.dados?.length > 0 && (
          <button type="submit" disabled={!escolhido || executando}>Associar Fornecedor</button>
        )}
      </form>
      <Mensagem tipo={aviso?.tipo}>{aviso?.texto}</Mensagem>
      <h2>Fornecedores Associados</h2>
      <Tabela
        itens={associados.dados}
        erro={associados.erro}
        vazio="Nenhum fornecedor associado."
        colunas={['Nome do Fornecedor', 'CNPJ', 'Ações']}
        linha={(fornecedor) => (
          <>
            <th scope="row">{fornecedor.nome}</th>
            <td>{formatarCnpj(fornecedor.cnpj)}</td>
            <td className="acoes">
              <button
                type="button"
                className="perigo"
                disabled={executando}
                aria-label={`Desassociar ${fornecedor.nome}`}
                onClick={() => executar(() => excluir(`${caminho}/${fornecedor.id}`))}
              >
                Desassociar
              </button>
            </td>
          </>
        )}
      />
    </>
  );
}

export function AssociacaoPorProduto() {
  const { id } = useParams();
  const navigate = useNavigate();
  const produtos = useBusca('/produtos');
  const { dados: produto, erro } = useBusca(id && `/produtos/${id}`);

  return (
    <>
      <Cabecalho titulo="Associação de Fornecedor a Produto" voltar="/produtos" />
      <AbasDaAssociacao />
      <Escolha
        rotulo="Produto"
        lista="/produtos"
        busca={produtos}
        descrever={({ nome, codigoBarras }) => (codigoBarras ? `${nome} (${codigoBarras})` : nome)}
        value={id ?? ''}
        aoMudar={(escolhido) => navigate(`/associacao/produto/${escolhido}`)}
      />
      {!produtos.erro && <Mensagem tipo="erro">{erro}</Mensagem>}
      {produto && (
        <>
          <Detalhes
            titulo="Detalhes do Produto"
            dados={{
              'Nome do Produto': produto.nome,
              'Código de Barras': produto.codigoBarras,
              Descrição: produto.descricao,
            }}
          >
            {produto.imagem && <img src={enderecoDaImagem(produto.imagem)} alt="Imagem do produto" />}
          </Detalhes>
          <FornecedoresDoProduto key={produto.id} produtoId={produto.id} />
        </>
      )}
    </>
  );
}

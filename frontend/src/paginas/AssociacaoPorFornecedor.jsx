import { Link, useNavigate, useParams } from 'react-router';
import { AbasDaAssociacao } from '../componentes/AbasDaAssociacao.jsx';
import { Cabecalho } from '../componentes/Cabecalho.jsx';
import { Detalhes } from '../componentes/Detalhes.jsx';
import { Escolha } from '../componentes/Escolha.jsx';
import { Mensagem } from '../componentes/Mensagem.jsx';
import { Tabela } from '../componentes/Tabela.jsx';
import { formatarCnpj, formatarTelefone } from '../formatos.js';
import { useBusca } from '../useBusca.js';

export function AssociacaoPorFornecedor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const fornecedores = useBusca('/fornecedores');
  const { dados: fornecedor, erro } = useBusca(id && `/fornecedores/${id}`);
  const produtos = useBusca(id && `/fornecedores/${id}/produtos`);

  return (
    <>
      <Cabecalho titulo="Associação de Fornecedor a Produto" voltar="/fornecedores" />
      <AbasDaAssociacao />
      <Escolha
        rotulo="Fornecedor"
        lista="/fornecedores"
        busca={fornecedores}
        descrever={({ nome, cnpj }) => `${nome} (${formatarCnpj(cnpj)})`}
        value={id ?? ''}
        aoMudar={(escolhido) => navigate(`/associacao/fornecedor/${escolhido}`)}
      />
      {!fornecedores.erro && <Mensagem tipo="erro">{erro}</Mensagem>}
      {fornecedor && (
        <>
          <Detalhes
            titulo="Detalhes do Fornecedor"
            dados={{
              'Nome do Fornecedor': fornecedor.nome,
              CNPJ: formatarCnpj(fornecedor.cnpj),
              Telefone: formatarTelefone(fornecedor.telefone),
              'E-mail': fornecedor.email,
              'Contato Principal': fornecedor.contato,
            }}
          />
          <h2>Produtos Associados</h2>
          <Tabela
            itens={produtos.dados}
            erro={produtos.erro}
            vazio="Nenhum produto associado."
            colunas={['Nome do Produto', 'Código de Barras', 'Ações']}
            linha={(produto) => (
              <>
                <th scope="row">{produto.nome}</th>
                <td>{produto.codigoBarras}</td>
                <td className="acoes">
                  <Link to={`/associacao/produto/${produto.id}`} aria-label={`Fornecedores de ${produto.nome}`}>
                    Fornecedores
                  </Link>
                </td>
              </>
            )}
          />
        </>
      )}
    </>
  );
}

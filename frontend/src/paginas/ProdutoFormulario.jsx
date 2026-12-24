import { enderecoDaImagem } from '../api.js';
import { Cabecalho } from '../componentes/Cabecalho.jsx';
import { Campo } from '../componentes/Campo.jsx';
import { Mensagem } from '../componentes/Mensagem.jsx';
import { numeroParaApi, precoParaTela } from '../formatos.js';
import { useFormulario } from '../useFormulario.js';

const CATEGORIAS = ['Eletrônicos', 'Alimentos', 'Vestuário'];
const OUTRO = 'Outro';

// "outra" indica que a categoria é escrita à mão, por não estar na lista.
const VAZIO = {
  nome: '',
  codigoBarras: '',
  descricao: '',
  quantidade: '',
  preco: '',
  categoria: '',
  outra: false,
  dataValidade: '',
  imagem: null,
  imagemAtual: null,
  removerImagem: false,
};

function paraTela(produto) {
  return {
    ...VAZIO,
    nome: produto.nome,
    codigoBarras: produto.codigoBarras ?? '',
    descricao: produto.descricao,
    quantidade: String(produto.quantidade),
    preco: precoParaTela(produto.preco),
    categoria: produto.categoria,
    outra: !CATEGORIAS.includes(produto.categoria),
    dataValidade: produto.dataValidade ?? '',
    imagemAtual: produto.imagem,
  };
}

function paraApi(campos, formulario) {
  const dados = new FormData();
  for (const nome of ['nome', 'codigoBarras', 'descricao', 'categoria', 'dataValidade', 'removerImagem']) {
    dados.set(nome, campos[nome]);
  }
  for (const nome of ['quantidade', 'preco']) dados.set(nome, numeroParaApi(campos[nome]));
  if (campos.imagem) dados.set('imagem', campos.imagem);
  // O navegador entrega vazia uma data digitada pela metade. Assim, a API a recusa em vez de ignorá-la.
  if (formulario.elements.dataValidade.validity.badInput) dados.set('dataValidade', 'incompleta');
  return dados;
}

export function ProdutoFormulario() {
  const { editando, campos, erros, falha, enviando, campo, mudar, aoEnviar } = useFormulario({
    lista: '/produtos',
    vazio: VAZIO,
    paraTela,
    paraApi,
  });

  function escolherCategoria(opcao) {
    mudar('outra', opcao === OUTRO);
    mudar('categoria', opcao === OUTRO ? '' : opcao);
  }

  return (
    <>
      <Cabecalho titulo={editando ? 'Editar Produto' : 'Cadastro de Produto'} voltar="/produtos" />
      {!campos && (falha ? <Mensagem tipo="erro">{falha}</Mensagem> : <p>Carregando...</p>)}
      {campos && (
        <form onSubmit={aoEnviar} noValidate>
          <p className="ajuda">Os campos com * são obrigatórios.</p>
          <Campo rotulo="Nome do Produto" placeholder="Insira o nome do produto" required {...campo('nome')} />
          <Campo rotulo="Código de Barras" placeholder="Insira o código de barras" {...campo('codigoBarras')} />
          <Campo
            rotulo="Descrição"
            controle="textarea"
            rows={3}
            placeholder="Descreva brevemente o produto"
            required
            {...campo('descricao')}
          />
          <Campo rotulo="Quantidade em Estoque" placeholder="Quantidade disponível" {...campo('quantidade')} />
          <Campo rotulo="Preço" placeholder="0,00" {...campo('preco')} />
          <Campo
            rotulo="Categoria"
            controle="select"
            required
            value={campos.outra ? OUTRO : campos.categoria}
            erro={!campos.outra && erros.categoria}
            aoMudar={escolherCategoria}
          >
            <option value="">Selecione uma categoria</option>
            {[...CATEGORIAS, OUTRO].map((opcao) => <option key={opcao}>{opcao}</option>)}
          </Campo>
          {campos.outra && (
            <Campo rotulo="Qual categoria?" placeholder="Escreva a categoria" required {...campo('categoria')} />
          )}
          <Campo rotulo="Data de Validade" type="date" ajuda="Selecione a data de validade" {...campo('dataValidade')} />
          <Campo
            rotulo="Imagem do Produto"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            ajuda="JPG, PNG ou WebP de até 5 MB"
            erro={erros.imagem}
            onChange={(evento) => mudar('imagem', evento.target.files[0])}
          />
          {campos.imagemAtual && (
            <div className="imagem-atual">
              <img className="miniatura" src={enderecoDaImagem(campos.imagemAtual)} alt="Imagem atual" />
              <label>
                <input
                  type="checkbox"
                  checked={campos.removerImagem}
                  onChange={(evento) => mudar('removerImagem', evento.target.checked)}
                />
                Remover a imagem atual
              </label>
            </div>
          )}
          <button type="submit" disabled={enviando}>{editando ? 'Salvar' : 'Cadastrar'}</button>
          <Mensagem tipo="erro">{falha}</Mensagem>
        </form>
      )}
    </>
  );
}

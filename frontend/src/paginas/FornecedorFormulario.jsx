import { Cabecalho } from '../componentes/Cabecalho.jsx';
import { Campo } from '../componentes/Campo.jsx';
import { CampoFormatado } from '../componentes/CampoFormatado.jsx';
import { Mensagem } from '../componentes/Mensagem.jsx';
import { formatarCnpj, formatarTelefone } from '../formatos.js';
import { useFormulario } from '../useFormulario.js';

const VAZIO = { nome: '', cnpj: '', endereco: '', telefone: '', email: '', contato: '' };

function paraTela(fornecedor) {
  return {
    ...fornecedor,
    cnpj: formatarCnpj(fornecedor.cnpj),
    telefone: formatarTelefone(fornecedor.telefone),
  };
}

export function FornecedorFormulario() {
  const { editando, campos, falha, enviando, campo, aoEnviar } = useFormulario({
    lista: '/fornecedores',
    vazio: VAZIO,
    paraTela,
    paraApi: (digitado) => digitado,
  });

  return (
    <>
      <Cabecalho titulo={editando ? 'Editar Fornecedor' : 'Cadastro de Fornecedor'} voltar="/fornecedores" />
      {campos && (
        <form onSubmit={aoEnviar} noValidate>
          <Campo rotulo="Nome da Empresa" placeholder="Insira o nome da empresa" required {...campo('nome')} />
          <CampoFormatado rotulo="CNPJ" placeholder="00.000.000/0000-00" formatar={formatarCnpj} required {...campo('cnpj')} />
          <Campo rotulo="Endereço" placeholder="Insira o endereço completo da empresa" required {...campo('endereco')} />
          <CampoFormatado rotulo="Telefone" placeholder="(00) 0000-0000" formatar={formatarTelefone} required {...campo('telefone')} />
          <Campo rotulo="E-mail" placeholder="exemplo@fornecedor.com" required {...campo('email')} />
          <Campo rotulo="Contato Principal" placeholder="Nome do contato principal" required {...campo('contato')} />
          <button type="submit" disabled={enviando}>{editando ? 'Salvar' : 'Cadastrar'}</button>
        </form>
      )}
      {!campos && !falha && <p>Carregando...</p>}
      <Mensagem tipo="erro">{falha}</Mensagem>
    </>
  );
}

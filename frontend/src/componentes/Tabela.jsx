import { Mensagem } from './Mensagem.jsx';

// Mostra os itens que vieram da API ou o motivo de eles não aparecerem.
// "linha" recebe um item e devolve as células dele.
export function Tabela({ itens, erro, vazio, colunas, linha }) {
  if (erro) return <Mensagem tipo="erro">{erro}</Mensagem>;
  if (!itens) return <p>Carregando...</p>;
  if (itens.length === 0) return <p className="vazio">{vazio}</p>;

  return (
    <div className="rolagem">
      <table>
        <thead>
          <tr>{colunas.map((coluna) => <th key={coluna} scope="col">{coluna}</th>)}</tr>
        </thead>
        <tbody>
          {itens.map((item) => <tr key={item.id}>{linha(item)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}

import { Link } from 'react-router';

// O título da página, que também aparece na aba do navegador.
export function Cabecalho({ titulo, voltar, children }) {
  return (
    <div className="cabecalho">
      <title>{`${titulo} | Controle de Estoque`}</title>
      {voltar && <Link className="voltar" to={voltar}>Voltar</Link>}
      <h1>{titulo}</h1>
      {children}
    </div>
  );
}

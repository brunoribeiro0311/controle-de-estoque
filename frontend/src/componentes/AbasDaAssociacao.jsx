import { NavLink } from 'react-router';

export function AbasDaAssociacao() {
  return (
    <nav className="abas" aria-label="Ver associações">
      <NavLink to="/associacao/produto">Por produto</NavLink>
      <NavLink to="/associacao/fornecedor">Por fornecedor</NavLink>
    </nav>
  );
}

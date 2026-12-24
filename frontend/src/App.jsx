import { NavLink, Route, Routes, useLocation } from 'react-router';
import { FornecedorFormulario } from './paginas/FornecedorFormulario.jsx';
import { Fornecedores } from './paginas/Fornecedores.jsx';
import { NaoEncontrada } from './paginas/NaoEncontrada.jsx';
import { ProdutoFormulario } from './paginas/ProdutoFormulario.jsx';
import { Produtos } from './paginas/Produtos.jsx';

export default function App() {
  // Usado como key, faz cada formulário começar do zero, sem herdar o que foi digitado em outro.
  const { pathname } = useLocation();

  return (
    <>
      <header className="topo">
        <p className="marca">Controle de Estoque</p>
        <nav>
          <NavLink to="/produtos">Produtos</NavLink>
          <NavLink to="/fornecedores">Fornecedores</NavLink>
          <NavLink to="/associacao">Associação</NavLink>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/produtos" element={<Produtos />} />
          <Route path="/produtos/novo" element={<ProdutoFormulario key={pathname} />} />
          <Route path="/produtos/:id" element={<ProdutoFormulario key={pathname} />} />
          <Route path="/fornecedores" element={<Fornecedores />} />
          <Route path="/fornecedores/novo" element={<FornecedorFormulario key={pathname} />} />
          <Route path="/fornecedores/:id" element={<FornecedorFormulario key={pathname} />} />
          <Route path="*" element={<NaoEncontrada />} />
        </Routes>
      </main>
    </>
  );
}

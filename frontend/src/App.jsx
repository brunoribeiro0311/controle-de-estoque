import { Navigate, NavLink, Route, Routes, useLocation } from 'react-router';
import { AssociacaoPorFornecedor } from './paginas/AssociacaoPorFornecedor.jsx';
import { AssociacaoPorProduto } from './paginas/AssociacaoPorProduto.jsx';
import { FornecedorFormulario } from './paginas/FornecedorFormulario.jsx';
import { Fornecedores } from './paginas/Fornecedores.jsx';
import { NaoEncontrada } from './paginas/NaoEncontrada.jsx';
import { ProdutoFormulario } from './paginas/ProdutoFormulario.jsx';
import { Produtos } from './paginas/Produtos.jsx';

// O segundo clique de um clique duplo pode cair no que tomou o lugar do botão,
// como a linha seguinte de uma lista. Por isso, só o primeiro vale.
function ignorarSegundoClique(evento) {
  if (evento.detail > 1) {
    evento.preventDefault();
    evento.stopPropagation();
  }
}

export default function App() {
  // Usado como key, faz cada formulário começar do zero, sem herdar o que foi digitado em outro.
  const { pathname } = useLocation();

  return (
    <>
      <header className="topo">
        <p className="marca">Controle de Estoque</p>
        <nav aria-label="Menu">
          <NavLink to="/produtos">Produtos</NavLink>
          <NavLink to="/fornecedores">Fornecedores</NavLink>
          <NavLink to="/associacao">Associação</NavLink>
        </nav>
        {import.meta.env.VITE_SAIR && ( // só na versão online, que pede senha
          <form method="post" action={import.meta.env.VITE_SAIR}>
            <button>Sair</button>
          </form>
        )}
      </header>
      <main onClickCapture={ignorarSegundoClique}>
        <Routes>
          <Route path="/" element={<Navigate to="/produtos" replace />} />
          <Route path="/produtos" element={<Produtos />} />
          <Route path="/produtos/novo" element={<ProdutoFormulario key={pathname} />} />
          <Route path="/produtos/:id" element={<ProdutoFormulario key={pathname} />} />
          <Route path="/fornecedores" element={<Fornecedores />} />
          <Route path="/fornecedores/novo" element={<FornecedorFormulario key={pathname} />} />
          <Route path="/fornecedores/:id" element={<FornecedorFormulario key={pathname} />} />
          <Route path="/associacao" element={<Navigate to="/associacao/produto" replace />} />
          <Route path="/associacao/produto/:id?" element={<AssociacaoPorProduto />} />
          <Route path="/associacao/fornecedor/:id?" element={<AssociacaoPorFornecedor />} />
          <Route path="*" element={<NaoEncontrada />} />
        </Routes>
      </main>
    </>
  );
}

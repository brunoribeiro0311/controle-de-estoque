import { Cabecalho } from '../componentes/Cabecalho.jsx';

export function NaoEncontrada() {
  return (
    <>
      <Cabecalho titulo="Página não encontrada" voltar="/produtos" />
      <p>O endereço digitado não existe. Use o menu para continuar.</p>
    </>
  );
}

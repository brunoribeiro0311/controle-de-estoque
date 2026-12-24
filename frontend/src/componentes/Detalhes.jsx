import { useId } from 'react';

// Dados só para leitura. "dados" é um objeto como { CNPJ: '12.345.678/0001-95' }.
export function Detalhes({ titulo, dados, children }) {
  const id = useId();

  return (
    <section className="detalhes" aria-labelledby={id}>
      <h2 id={id}>{titulo}</h2>
      {children}
      <dl>
        {Object.entries(dados).map(([rotulo, valor]) => (
          <div key={rotulo}>
            <dt>{rotulo}</dt>
            <dd>{valor || 'Não informado'}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

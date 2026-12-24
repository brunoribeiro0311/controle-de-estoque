import { useId } from 'react';

// Um campo com rótulo, ajuda e erro, ligados entre si para quem usa leitor de tela.
export function Campo({ rotulo, erro, ajuda, controle: Controle = 'input', aoMudar, ...resto }) {
  const id = useId();
  const descricao = [ajuda && `${id}-ajuda`, erro && `${id}-erro`].filter(Boolean).join(' ');

  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <Controle
        id={id}
        aria-invalid={Boolean(erro)}
        aria-describedby={descricao || undefined}
        onChange={(evento) => aoMudar(evento.target.value)}
        {...resto}
      />
      {ajuda && <p className="ajuda" id={`${id}-ajuda`}>{ajuda}</p>}
      {erro && <p className="erro" id={`${id}-erro`}>{erro}</p>}
    </div>
  );
}

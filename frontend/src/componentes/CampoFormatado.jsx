import { Campo } from './Campo.jsx';

// Põe a pontuação enquanto a pessoa digita. No meio do texto, espera a saída do campo:
// reescrever ali faria o cursor pular para o fim.
export function CampoFormatado({ formatar, value, aoMudar, ...resto }) {
  function aoDigitar({ target }) {
    const noFim = target.selectionStart === target.value.length;
    aoMudar(noFim ? formatar(target.value) : target.value);
  }

  function aoSair() {
    if (formatar(value) !== value) aoMudar(formatar(value));
  }

  return <Campo value={value} onChange={aoDigitar} onBlur={aoSair} {...resto} />;
}

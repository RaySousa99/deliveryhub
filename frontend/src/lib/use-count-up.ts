import { useEffect, useRef, useState } from "react";

/** Anima um número de 0 (ou do valor anterior) até `valor` — sem dependências externas.
 * Usado nos cards de resumo do dashboard para dar sensação de "dado vivo". */
export function useCountUp(valor: number, duracaoMs = 600) {
  const [exibido, setExibido] = useState(0);
  const valorAnterior = useRef(0);
  const frameRef = useRef<number>();

  useEffect(() => {
    const inicio = valorAnterior.current;
    const diferenca = valor - inicio;
    if (diferenca === 0) {
      setExibido(valor);
      return;
    }

    const inicioTempo = performance.now();

    function passo(agora: number) {
      const progresso = Math.min((agora - inicioTempo) / duracaoMs, 1);
      const facilitado = 1 - Math.pow(1 - progresso, 3);
      setExibido(inicio + diferenca * facilitado);
      if (progresso < 1) {
        frameRef.current = requestAnimationFrame(passo);
      } else {
        valorAnterior.current = valor;
      }
    }

    frameRef.current = requestAnimationFrame(passo);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valor]);

  return exibido;
}

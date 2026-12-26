/* O que você marcou como "Gostei" e "Menos como este", e o quanto isso pesa em cada vídeo.
   A prova de que dois vídeos se parecem é a mesma dos fios do mapa (Sentido.laco). Um voto só esconde o que é quase igual;
   para sumir com um assunto inteiro é preciso marcar mais vídeos dele, e cada "Gostei" no assunto segura isso. */
var Gosto = (() => {
  const LIMITE = .95, MAXIMO = 400;
  // positivo = menos disso; negativo = mais disso
  function peso(v, votos, sabe = new Map()) {
    let menos = 0, mais = 0;
    for (const {v: u, n} of votos) {
      if (u.id === v.id) return n < 0 ? 9 : -9;
      let f = sabe.get(u.id); if (f === undefined) { const l = Sentido.laco(v, u); sabe.set(u.id, f = !l ? 0 : l.por === 'Mesmo canal' ? l.f * .4 : l.f); }
      if (n < 0) menos += f; else mais += f;
    }
    return menos - mais;
  }
  const barra = p => p >= LIMITE;
  // entre os parecidos, o que você costuma gostar sobe e o que você não quer desce
  const ajuste = p => -.3 * Math.max(-1, Math.min(1, p));
  return {LIMITE, MAXIMO, peso, barra, ajuste};
})();
if (typeof module !== 'undefined') module.exports = Gosto;

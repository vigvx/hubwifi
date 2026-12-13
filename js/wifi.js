(function () {
  const $ = (id) => document.getElementById(id);

  // Aceita /w/nome-do-local ou ?e=nome-do-local
  function slugAtual() {
    const m = location.pathname.match(/^\/w\/([a-z0-9-]+)\/?$/i);
    if (m) return m[1].toLowerCase();
    return (new URLSearchParams(location.search).get('e') || '').toLowerCase();
  }

  // Caracteres especiais do formato WIFI: precisam de barra invertida
  function esc(t) { return String(t).replace(/([\\;,:"])/g, '\\$1'); }

  // Monta o texto do QR Code: WIFI:T:WPA;S:rede;P:senha;;
  function codigoWifi(r) {
    const tipo = r.senha ? (r.seguranca === 'WEP' ? 'WEP' : 'WPA') : 'nopass';
    let s = 'WIFI:T:' + tipo + ';S:' + esc(r.rede) + ';';
    if (r.senha) s += 'P:' + esc(r.senha) + ';';
    if (r.oculta === true) s += 'H:true;';
    return s + ';';
  }

  function aviso(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(aviso.timer);
    aviso.timer = setTimeout(() => t.classList.remove('on'), 2200);
  }

  async function copiar(texto, msg, botao) {
    try {
      await navigator.clipboard.writeText(texto);
    } catch (e) {
      const a = document.createElement('textarea');
      a.value = texto;
      a.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(a);
      a.select();
      try { document.execCommand('copy'); } catch (_) {}
      a.remove();
    }
    aviso(msg);
    const original = botao.textContent;
    botao.textContent = 'Copiado!';
    botao.classList.add('ok');
    setTimeout(() => { botao.textContent = original; botao.classList.remove('ok'); }, 1800);
  }

  function indisponivel() {
    $('nome').textContent = 'Página indisponível';
    $('indisponivel').hidden = false;
  }

  async function iniciar() {
    const slug = slugAtual();
    if (!slug) return indisponivel();

    let lista;
    try {
      const r = await fetch('/data/wifi.json', { cache: 'no-cache' });
      lista = await r.json();
    } catch (e) { return indisponivel(); }

    const est = lista.find((x) => x.slug === slug && x.ativo === true);
    if (!est) return indisponivel();

    document.title = 'Wi-Fi ' + est.nome;
    $('nome').textContent = est.nome;
    $('rede').textContent = est.rede;
    $('painel').hidden = false;

    if (est.senha) {
      $('senha').textContent = est.senha;
      $('aviso').hidden = false;
      $('btn-senha').addEventListener('click', (ev) =>
        copiar(est.senha, 'Senha copiada', ev.currentTarget));
    } else {
      $('bloco-senha').hidden = true;   // rede aberta, sem senha
    }
    $('btn-rede').addEventListener('click', (ev) =>
      copiar(est.rede, 'Nome da rede copiado', ev.currentTarget));

    const qr = qrcode(0, 'M');
    qr.addData(codigoWifi(est));
    qr.make();
    $('qr').src = qr.createDataURL(8, 2);
  }

  iniciar();
})();

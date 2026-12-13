(function () {
  const $ = (id) => document.getElementById(id);

  // Aceita /p/nome-do-local ou ?e=nome-do-local
  function slugAtual() {
    const m = location.pathname.match(/^\/p\/([a-z0-9-]+)\/?$/i);
    if (m) return m[1].toLowerCase();
    return (new URLSearchParams(location.search).get('e') || '').toLowerCase();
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
      const area = document.createElement('textarea');
      area.value = texto;
      area.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(area);
      area.select();
      try { document.execCommand('copy'); } catch (_) {}
      area.remove();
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
      const r = await fetch('/data/estabelecimentos.json', { cache: 'no-cache' });
      lista = await r.json();
    } catch (e) { return indisponivel(); }

    const est = lista.find((x) => x.slug === slug && x.ativo === true);
    if (!est) return indisponivel();

    document.title = 'Pagar ' + est.nome + ' via Pix';
    $('nome').textContent = est.nome;      // textContent evita injeção de HTML
    $('chave').textContent = est.chave;
    $('painel').hidden = false;

    const codigo = gerarBRCode({ chave: est.chave, nome: est.nome, cidade: est.cidade });

    $('btn-chave').addEventListener('click', (ev) =>
      copiar(est.chave, 'Chave Pix copiada', ev.currentTarget));
    $('btn-codigo').addEventListener('click', (ev) =>
      copiar(codigo, 'Código Pix copiado', ev.currentTarget));

    let gerado = false;
    $('btn-qr').addEventListener('click', (ev) => {
      const area = $('qr-area');
      const abrir = area.hidden;
      if (abrir && !gerado) {
        const qr = qrcode(0, 'M');
        qr.addData(codigo);
        qr.make();
        $('qr').src = qr.createDataURL(8, 2);
        gerado = true;
      }
      area.hidden = !abrir;
      ev.currentTarget.textContent = abrir ? 'Ocultar QR Code' : 'Gerar QR Code';
      ev.currentTarget.setAttribute('aria-expanded', String(abrir));
    });
  }

  iniciar();
})();

/* Funcionamento do site. Para mudar preços, itens, taxa ou horários, use o dados.js. */
(function () {
  'use strict';

  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const raiz = document.documentElement;

  // Se o dados.js tiver um erro de digitação, fica a versão simples, com o cardápio fixo.
  if (typeof LOJA === 'undefined' || typeof CARDAPIO === 'undefined' || typeof MONTAGEM === 'undefined') { raiz.className = ''; return; }
  const EXTRAS = typeof ADICIONAIS === 'undefined' ? {} : ADICIONAIS;

  /* ---------- utilidades ---------- */

  function criar(tag, classe, texto) {
    const el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto != null) el.textContent = texto; // textContent: nunca interpreta HTML
    if (tag === 'button') el.type = 'button';
    return el;
  }
  const centavos = (preco) => Math.round(Number(preco) * 100) || 0;
  function dinheiro(c) {
    const p = (c / 100).toFixed(2).split('.');
    return 'R$ ' + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + p[1];
  }
  const naTela = (c) => dinheiro(c).replace(' ', '\u00a0');
  const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const umaLinha = (t) => t.replace(/\s+/g, ' ').trim();
  function guardar(onde, chave, valor) {
    try { window[onde].setItem(chave, JSON.stringify(valor)); } catch (e) { /* sem armazenamento, segue em memória */ }
  }
  function buscar(onde, chave) {
    try { return JSON.parse(window[onde].getItem(chave)); } catch (e) { return null; }
  }

  const ITENS = new Map(), CATEGORIA = new Map();
  CARDAPIO.forEach((cat) => cat.itens.forEach((item) => { ITENS.set(item.id, item); CATEGORIA.set(item.id, cat); }));
  const extrasDe = (id) => EXTRAS[ITENS.get(id).adicionais || CATEGORIA.get(id).adicionais] || [];

  /* ---------- dados da loja ---------- */

  $$('[data-loja]').forEach((el) => { if (LOJA[el.dataset.loja]) el.textContent = LOJA[el.dataset.loja]; });
  $$('[data-loja-link]').forEach((el) => { if (LOJA[el.dataset.lojaLink]) el.href = LOJA[el.dataset.lojaLink]; });
  if (Array.isArray(LOJA.horarios)) {
    $('#lista-horarios').replaceChildren(...LOJA.horarios.map((h) => {
      const tr = criar('tr'), th = criar('th', '', h.dia);
      th.scope = 'row';
      tr.append(th, criar('td', '', h.hora));
      return tr;
    }));
  }

  /* ---------- fotos ----------
     .jpg = foto real, preenche o quadro. .webp ou .png = lanche recortado, sem fundo.
     Se a foto não existir, aparece a inicial do lanche no lugar. */

  const ehFotoReal = (arq) => /\.jpe?g($|\?)/i.test(arq);
  function foto(item, alt) {
    const arq = item.foto || 'fotos/' + item.id + '.webp';
    const caixa = criar('span', 'foto ' + (ehFotoReal(arq) ? 'foto-real' : 'foto-recorte'));
    const img = criar('img');
    img.loading = 'lazy';
    img.decoding = 'async';
    img.width = img.height = 640;
    img.alt = alt || '';
    img.onerror = () => { caixa.className = 'foto foto-falta'; caixa.textContent = item.nome.charAt(0); };
    img.src = arq;
    caixa.append(img);
    return caixa;
  }
  if (LOJA.fotoAbertura) { // foto real: ocupa a abertura toda, no lugar da cena 3D
    const cena = $('.hero-cena');
    const img = criar('img');
    img.alt = 'Lanche da ' + LOJA.nome;
    img.onload = () => { cena.querySelector('picture').replaceWith(img); $('.hero-palco').classList.add('hero-real'); };
    img.src = LOJA.fotoAbertura;
  }
  /* ---------- sacola: dados ----------
     Cada linha guarda o item e como ele foi montado. Dois xis iguais somam;
     um xis sem ovo e outro completo ficam em linhas separadas. */

  const CHAVE = 'abelhinhas-lanches:sacola2';
  const CHAVE_FORM = 'abelhinhas-lanches:formulario';
  const MAXIMO = 99, MAX_EXTRA = 5;

  function normalizar(l) {
    if (!l || !ITENS.has(l.id) || ITENS.get(l.id).esgotado) return null;
    const item = ITENS.get(l.id), q = Math.floor(Number(l.q));
    if (!(q >= 1)) return null;
    const mais = {};
    extrasDe(l.id).forEach((e) => {
      const n = Math.floor(Number(l.mais && l.mais[e.nome]));
      if (n >= 1) mais[e.nome] = Math.min(n, MAX_EXTRA);
    });
    const op = item.escolha && item.escolha.opcoes.includes(l.op) ? l.op : '';
    if (item.escolha && !op) return null;
    return {
      id: l.id, q: Math.min(q, MAXIMO), mais: mais, op: op,
      sem: (item.ingredientes || []).filter((x) => Array.isArray(l.sem) && l.sem.includes(x)),
      obs: typeof l.obs === 'string' ? umaLinha(l.obs).slice(0, 80) : ''
    };
  }
  const chaveDe = (l) => JSON.stringify([l.id, l.op, l.sem, Object.keys(l.mais).sort().map((k) => [k, l.mais[k]]), l.obs]);
  function ler(lista) { return Array.isArray(lista) ? lista.map(normalizar).filter(Boolean) : []; }

  let sacola = ler(buscar('localStorage', CHAVE));
  const quantidadeTotal = () => sacola.reduce((s, l) => s + l.q, 0);
  const unidade = (l) => centavos(ITENS.get(l.id).preco) + extrasDe(l.id).reduce((s, e) => s + centavos(e.preco) * (l.mais[e.nome] || 0), 0);
  const subtotal = (l) => unidade(l) * l.q;
  const totalItens = () => sacola.reduce((s, l) => s + subtotal(l), 0);
  function detalhes(l) {
    const d = [];
    if (l.op) d.push(l.op);
    if (l.sem.length) d.push('Sem ' + l.sem.join(', ').toLowerCase());
    Object.keys(l.mais).forEach((k) => d.push('+ ' + (l.mais[k] > 1 ? l.mais[k] + 'x ' : '') + k));
    if (l.obs) d.push(l.obs);
    return d;
  }

  function colocar(linha, noLugarDe) {
    const l = normalizar(linha);
    if (!l) return;
    if (noLugarDe != null) sacola.splice(noLugarDe, 1);
    const igual = sacola.find((x) => chaveDe(x) === chaveDe(l));
    if (igual) igual.q = Math.min(igual.q + l.q, MAXIMO);
    else if (noLugarDe != null) sacola.splice(noLugarDe, 0, l);
    else sacola.push(l);
    salvar();
    avisar(noLugarDe != null ? ITENS.get(l.id).nome + ' atualizado.' : ITENS.get(l.id).nome + ' foi pra sacola.');
  }
  function mudarQtd(pos, delta) {
    const l = sacola[pos];
    if (!l) return;
    if (l.q + delta < 1) { remover(pos); return; }
    l.q = Math.min(l.q + delta, MAXIMO);
    salvar();
  }
  function remover(pos) {
    const tirada = sacola.splice(pos, 1)[0];
    salvar();
    avisar(ITENS.get(tirada.id).nome + ' saiu da sacola.', () => { sacola.splice(Math.min(pos, sacola.length), 0, tirada); salvar(); });
  }
  $('#esvaziar').addEventListener('click', () => {
    const antes = sacola;
    sacola = [];
    salvar();
    avisar('Sacola esvaziada.', () => { sacola = antes; salvar(); });
  });
  function salvar() { guardar('localStorage', CHAVE, sacola); desenhar(); }

  function passoAPasso(nome, aoMudar) {
    const caixa = criar('div', 'passo'), menos = criar('button', 'menos', '\u2212'), n = criar('span', 'n', '0'), mais = criar('button', 'mais', '+');
    menos.setAttribute('aria-label', 'Diminuir ' + nome);
    mais.setAttribute('aria-label', 'Aumentar ' + nome);
    n.setAttribute('aria-live', 'polite');
    menos.addEventListener('click', () => aoMudar(-1));
    mais.addEventListener('click', () => aoMudar(1));
    caixa.append(menos, n, mais);
    return caixa;
  }

  /* ---------- cardápio e destaques ---------- */

  function cartao(item, classe) {
    const art = criar('article', 'card ' + (classe || ''));
    art.dataset.item = item.id;
    const abrirFoto = criar('button', 'card-foto');
    abrirFoto.setAttribute('aria-label', 'Personalizar ' + item.nome);
    abrirFoto.tabIndex = -1; // o botão "Personalizar" já faz o mesmo no teclado
    abrirFoto.append(foto(item));
    abrirFoto.addEventListener('click', () => montar(item.id));
    const texto = criar('div', 'card-texto');
    texto.append(criar('h4', '', item.nome), criar('p', '', item.descricao));
    const pe = criar('div', 'card-pe');
    pe.append(criar('span', 'preco', naTela(centavos(item.preco))));
    const botoes = criar('div', 'card-botoes so-js');
    if (item.esgotado) {
      art.classList.add('card-esgotado');
      abrirFoto.disabled = true;
      botoes.append(criar('span', 'esgotado', 'Esgotado'));
    } else {
      const p = criar('button', 'personalizar', item.escolha ? 'Escolher ' + item.escolha.titulo.toLowerCase() : 'Personalizar');
      p.setAttribute('aria-label', p.textContent + ': ' + item.nome);
      p.addEventListener('click', () => montar(item.id));
      botoes.append(p);
      if (!item.escolha) {
        const a = criar('button', 'adicionar', 'Adicionar');
        a.setAttribute('aria-label', 'Adicionar ' + item.nome + ' à sacola');
        a.addEventListener('click', () => colocar({ id: item.id, q: 1 }));
        botoes.append(a);
      }
    }
    pe.append(botoes);
    art.append(abrirFoto, texto, pe);
    return art;
  }

  $('#lista-cardapio').replaceChildren(...CARDAPIO.map((cat) => {
    const bloco = criar('section', 'grupo');
    bloco.id = 'cat-' + cat.id;
    bloco.setAttribute('aria-labelledby', 'h-' + cat.id);
    const h = criar('h3', '', cat.categoria);
    h.id = 'h-' + cat.id;
    const grade = criar('div', 'grade');
    grade.append(...cat.itens.map((i) => cartao(i)));
    bloco.append(h, grade);
    return bloco;
  }));
  const destaques = Array.from(ITENS.values()).filter((i) => i.destaque && !i.esgotado).slice(0, 4);
  $('#lista-destaques').replaceChildren(...destaques.map((i) => cartao(i, 'card-dest')));
  $('#destaques').hidden = !destaques.length;
  $$('[data-montar]').forEach((b) => {
    if (!ITENS.has(b.dataset.montar) || ITENS.get(b.dataset.montar).esgotado) { b.hidden = true; return; }
    b.addEventListener('click', () => montar(b.dataset.montar));
  });

  /* ---------- busca ---------- */

  const TEXTO = new Map(Array.from(ITENS.values()).map((i) => [i.id, semAcento([i.nome, i.descricao, CATEGORIA.get(i.id).categoria, (i.escolha ? i.escolha.opcoes : []).join(' ')].join(' '))]));
  $('#busca').addEventListener('input', (e) => {
    const palavras = semAcento(e.target.value).split(/\s+/).filter(Boolean);
    let achou = 0;
    $$('#lista-cardapio .grupo').forEach((g) => {
      let n = 0;
      $$('.card', g).forEach((c) => {
        const ok = palavras.every((p) => TEXTO.get(c.dataset.item).includes(p));
        c.hidden = !ok;
        if (ok) n++;
      });
      g.hidden = !n;
      achou += n;
    });
    const aviso = $('#sem-resultado');
    aviso.hidden = achou > 0;
    aviso.textContent = achou ? '' : 'Nada com “' + e.target.value.trim() + '”. Tente o nome do lanche ou um ingrediente.';
    marcarAba();
  });
  $('#busca').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });

  /* ---------- navegação por categoria ---------- */

  const trilho = $('#lista-categorias');
  const abas = CARDAPIO.map((cat) => {
    const a = criar('a', '', cat.categoria);
    a.href = '#cat-' + cat.id;
    a.addEventListener('click', () => { // uma categoria escondida pela busca precisa voltar a aparecer
      if ($('#busca').value) { $('#busca').value = ''; $('#busca').dispatchEvent(new Event('input')); }
    });
    trilho.append(a);
    return a;
  });
  const grupos = $$('.grupo');
  let abaAtual = -1;
  function marcarAba() {
    raiz.classList.toggle('na-abertura', $('.hero').getBoundingClientRect().bottom > window.innerHeight * 0.6);
    const limite = $('.categorias').getBoundingClientRect().bottom + 90;
    let atual = Math.max(0, grupos.findIndex((g) => !g.hidden));
    grupos.forEach((g, i) => { if (!g.hidden && g.getBoundingClientRect().top <= limite) atual = i; });
    if (atual === abaAtual) return;
    abaAtual = atual;
    abas.forEach((a, i) => { if (i === atual) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    const a = abas[atual];
    trilho.scrollTo({ left: a.offsetLeft - (trilho.clientWidth - a.offsetWidth) / 2, behavior: anima() ? 'smooth' : 'auto' });
  }

  /* ---------- avisos rápidos ---------- */

  const dlgSacola = $('#sacola'), dlgMontar = $('#montar');
  let relogio = 0;
  function avisar(texto, desfazer) {
    const dentro = dlgSacola.open;
    const caixa = dentro ? $('#aviso-sacola') : $('#aviso');
    (dentro ? $('#aviso') : $('#aviso-sacola')).hidden = true;
    const botao = $('button', caixa);
    caixa.hidden = false;
    $('p', caixa).textContent = '';
    requestAnimationFrame(() => { $('p', caixa).textContent = texto; }); // depois de aparecer, para o leitor de tela anunciar
    botao.hidden = !desfazer;
    botao.onclick = desfazer ? () => { caixa.hidden = true; clearTimeout(relogio); desfazer(); } : null;
    clearTimeout(relogio);
    const sumir = () => {
      if (desfazer && (caixa.contains(document.activeElement) || caixa.matches(':hover'))) { relogio = setTimeout(sumir, 3000); return; }
      caixa.hidden = true;
    };
    relogio = setTimeout(sumir, desfazer ? 9000 : 2600);
  }

  /* ---------- janelas ---------- */

  let destino = null;
  function abrirJanela(d) {
    d.volta = document.activeElement;
    $('#aviso').hidden = true;
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    raiz.classList.add('travada');
  }
  function fecharJanela(d) { if (d.close) d.close(); else { d.removeAttribute('open'); aoFechar(d); } }
  function aoFechar(d) {
    raiz.classList.toggle('travada', dlgSacola.open || dlgMontar.open);
    if (destino && !dlgSacola.open) {
      const alvo = destino;
      destino = null;
      alvo.scrollIntoView();
      alvo.focus({ preventScroll: true });
      return;
    }
    if (d.volta && d.volta.isConnected && d.volta.offsetParent !== null) d.volta.focus({ preventScroll: true });
  }
  [dlgSacola, dlgMontar].forEach((d) => {
    let fora = false;
    $$('[data-fechar]', d).forEach((b) => b.addEventListener('click', () => fecharJanela(d)));
    d.addEventListener('close', () => aoFechar(d));
    d.addEventListener('pointerdown', (e) => { fora = e.target === d; });
    d.addEventListener('click', (e) => { if (e.target === d && fora) fecharJanela(d); });
  });

  /* ---------- montar o lanche ---------- */

  let obra = null, obraPos = null;
  function montar(id, pos) {
    const item = ITENS.get(id), antes = pos != null ? sacola[pos] : null;
    obraPos = pos != null ? pos : null;
    obra = antes ? JSON.parse(JSON.stringify(antes)) : { id: id, q: 1, sem: [], mais: {}, op: '', obs: '' };
    $('#m-foto').replaceChildren(foto(item));
    $('#m-nome').textContent = item.nome;
    $('#m-desc').textContent = item.descricao;
    $('#m-obs').value = obra.obs;
    const partes = [];

    if (item.escolha) {
      const f = criar('fieldset', 'campo');
      f.append(criar('legend', '', item.escolha.titulo));
      const op = criar('div', 'opcoes opcoes-3');
      item.escolha.opcoes.forEach((nome) => {
        const r = criar('label'), i = criar('input');
        i.type = 'radio'; i.name = 'm-escolha'; i.value = nome; i.checked = obra.op === nome;
        i.addEventListener('change', () => { obra.op = nome; $('#m-erro').textContent = ''; });
        r.append(i, criar('span', '', nome));
        op.append(r);
      });
      const erro = criar('p', 'erro');
      erro.id = 'm-erro';
      erro.setAttribute('role', 'alert');
      f.append(op, erro);
      partes.push(f);
    }
    if ((item.ingredientes || []).length) {
      const f = criar('fieldset', 'campo');
      f.append(criar('legend', '', 'Vem no lanche'), criar('p', 'ajuda', 'Toque no que quiser tirar.'));
      if (CATEGORIA.get(id).id === 'bebidas') f.firstChild.textContent = 'Vem na bebida';
      const chips = criar('div', 'chips');
      item.ingredientes.forEach((nome) => {
        const r = criar('label'), i = criar('input');
        i.type = 'checkbox'; i.checked = !obra.sem.includes(nome);
        i.addEventListener('change', () => { obra.sem = i.checked ? obra.sem.filter((x) => x !== nome) : obra.sem.concat(nome); });
        r.append(i, criar('span', '', nome));
        chips.append(r);
      });
      f.append(chips);
      partes.push(f);
    }
    const extras = extrasDe(id);
    if (extras.length) {
      const f = criar('fieldset', 'campo');
      f.append(criar('legend', '', 'Acrescentar'));
      extras.forEach((e) => {
        const linha = criar('div', 'extra');
        const passo = passoAPasso(e.nome, (d) => {
          obra.mais[e.nome] = Math.max(0, Math.min(MAX_EXTRA, (obra.mais[e.nome] || 0) + d));
          pintarExtra();
          pintarObra();
        });
        const pintarExtra = () => {
          const n = obra.mais[e.nome] || 0;
          $('.n', passo).textContent = n;
          $('.menos', passo).disabled = n === 0;
          $('.mais', passo).disabled = n >= MAX_EXTRA;
          linha.classList.toggle('extra-tem', n > 0);
        };
        pintarExtra();
        linha.append(criar('span', 'extra-nome', e.nome), criar('span', 'extra-preco', '+ ' + naTela(centavos(e.preco))), passo);
        f.append(linha);
      });
      partes.push(f);
    }
    $('#m-opcoes').replaceChildren(...partes);
    pintarObra();
    abrirJanela(dlgMontar);
    $('.folha-rolagem', dlgMontar).scrollTop = 0;
    $('#m-nome').focus({ preventScroll: true });
  }
  function pintarObra() {
    $('#m-qtd .n').textContent = obra.q;
    $('#m-qtd .menos').disabled = obra.q <= 1;
    $('#m-qtd .mais').disabled = obra.q >= MAXIMO;
    $('#m-enviar').textContent = (obraPos != null ? 'Salvar ' : 'Colocar na sacola ') + naTela(subtotal(obra));
  }
  $('#m-qtd .menos').addEventListener('click', () => { obra.q = Math.max(1, obra.q - 1); pintarObra(); });
  $('#m-qtd .mais').addEventListener('click', () => { obra.q = Math.min(MAXIMO, obra.q + 1); pintarObra(); });
  $('#form-montar').addEventListener('submit', (e) => {
    e.preventDefault();
    const item = ITENS.get(obra.id);
    if (item.escolha && !obra.op) {
      $('#m-erro').textContent = 'Escolha uma opção para continuar.';
      $('[name=m-escolha]').focus();
      return;
    }
    obra.obs = $('#m-obs').value;
    fecharJanela(dlgMontar);
    colocar(obra, obraPos);
  });

  /* ---------- sacola: tela ---------- */

  function desenharLinhas() {
    const ativo = document.activeElement, dentro = ativo && ativo.closest('[data-linha]');
    const foco = dentro && [dentro.dataset.linha, ativo.className.split(' ')[0]];
    $('#linhas').replaceChildren(...sacola.map((l, pos) => {
      const item = ITENS.get(l.id), li = criar('li', 'linha');
      li.dataset.linha = pos;
      const texto = criar('div', 'linha-texto');
      texto.append(criar('span', 'linha-nome', item.nome));
      const d = detalhes(l);
      if (d.length) { const ul = criar('ul', 'linha-det'); ul.append(...d.map((x) => criar('li', '', x))); texto.append(ul); }
      const passo = passoAPasso('quantidade de ' + item.nome, (delta) => mudarQtd(pos, delta));
      $('.n', passo).textContent = l.q;
      $('.mais', passo).disabled = l.q >= MAXIMO;
      const acoes = criar('div', 'linha-acoes'), mudar = criar('button', 'texto-botao', 'Alterar'), tirar = criar('button', 'texto-botao tirar', 'Remover');
      mudar.setAttribute('aria-label', 'Alterar ' + item.nome);
      tirar.setAttribute('aria-label', 'Remover ' + item.nome);
      mudar.addEventListener('click', () => montar(l.id, pos));
      tirar.addEventListener('click', () => remover(pos));
      acoes.append(passo, mudar, tirar);
      li.append(foto(item), texto, criar('span', 'linha-valor', naTela(subtotal(l))), acoes);
      return li;
    }));
    if (foco) { const b = $('[data-linha="' + foco[0] + '"] .' + foco[1]); if (b) b.focus(); else $('#t-sacola').focus(); }
  }

  let etapa = 'itens';
  const taxa = () => (valor('tipo') === 'receber' ? centavos(LOJA.taxaEntrega) : 0);
  const totalGeral = () => totalItens() + (etapa === 'itens' ? 0 : taxa());

  function desenhar() {
    const n = quantidadeTotal();
    if (!n && etapa !== 'itens') etapa = 'itens';
    $$('[data-quantidade]').forEach((el) => { el.textContent = n; });
    $('.botao-sacola').classList.toggle('tem', n > 0);
    $('#barra').hidden = n === 0;
    raiz.classList.toggle('tem-barra', n > 0);
    $('#barra-botao').textContent = 'Ver sacola: ' + n + (n === 1 ? ' item, ' : ' itens, ') + naTela(totalItens());
    $('#sacola-vazia').hidden = n > 0;
    $('#sacola-cheia').hidden = n === 0;
    $('#sacola-pe').hidden = n === 0;
    desenharLinhas();
    pintarContas();
  }
  function pintarContas() {
    $('#c-itens').textContent = naTela(totalItens());
    $('#linha-taxa').hidden = etapa === 'itens' || valor('tipo') !== 'receber';
    $('#c-taxa').textContent = naTela(taxa());
    $('#c-total').textContent = naTela(totalGeral());
  }

  function irPara(nova) {
    etapa = nova;
    $('#aviso-sacola').hidden = true; // não cobrir a etapa seguinte
    $('#etapa-itens').hidden = nova !== 'itens';
    $('#pedido').hidden = nova !== 'dados';
    $('#etapa-pronto').hidden = nova !== 'pronto';
    $('#voltar-etapa').hidden = nova === 'itens';
    $('#avancar').hidden = nova === 'pronto';
    $('#zap').hidden = nova !== 'pronto';
    $('#avancar').textContent = nova === 'itens' ? 'Continuar' : 'Fechar pedido';
    $('#t-sacola').textContent = { itens: 'Tua sacola', dados: 'Entrega e pagamento', pronto: 'Pedido pronto' }[nova];
    $('#sacola-rolagem').scrollTop = 0;
    $('#e-geral').textContent = '';
    pintarContas();
    if (dlgSacola.open) $('#t-sacola').focus({ preventScroll: true });
  }
  $('#voltar-etapa').addEventListener('click', () => irPara(etapa === 'pronto' ? 'dados' : 'itens'));
  $$('[data-abrir-sacola]').forEach((b) => b.addEventListener('click', () => { abrirJanela(dlgSacola); irPara('itens'); }));
  $('#ir-cardapio').addEventListener('click', () => { destino = $('#cardapio'); fecharJanela(dlgSacola); });
  $('#avancar').addEventListener('click', () => {
    if (etapa === 'itens') { irPara('dados'); return; }
    if (validar()) { prepararPronto(); irPara('pronto'); }
  });

  /* ---------- formulário ---------- */

  const form = $('#pedido');
  const formas = Array.isArray(LOJA.pagamentos) ? LOJA.pagamentos : [];
  $('#campo-pagamento').hidden = !formas.length;
  $('#formas').append(...formas.map((nome, i) => {
    const rotulo = criar('label'), radio = criar('input');
    radio.type = 'radio'; radio.name = 'pagamento'; radio.value = nome;
    radio.setAttribute('aria-describedby', 'e-pagamento');
    if (!i) radio.id = 'f-pagamento';
    rotulo.append(radio, criar('span', '', nome));
    return rotulo;
  }));
  $$('[data-taxa]').forEach((el) => { el.textContent = 'Taxa de ' + naTela(centavos(LOJA.taxaEntrega)); });
  const CAMPOS = ['nome', 'tipo', 'endereco', 'complemento', 'pagamento', 'troco', 'observacao'];
  function valor(c) { const el = $('#pedido').elements[c]; return el ? el.value.trim() : ''; }
  function mostrarCampos() {
    $$('[data-se]', form).forEach((el) => { el.hidden = el.dataset.se !== valor('tipo'); });
    $('#campo-troco').hidden = valor('pagamento') !== 'Dinheiro';
    pintarContas();
  }
  // O que foi digitado fica guardado só nesta aba.
  const salvo = buscar('sessionStorage', CHAVE_FORM);
  if (salvo && typeof salvo === 'object') CAMPOS.forEach((c) => { if (typeof salvo[c] === 'string' && form.elements[c]) form.elements[c].value = salvo[c]; });
  form.addEventListener('input', (e) => {
    guardar('sessionStorage', CHAVE_FORM, CAMPOS.reduce((o, c) => { o[c] = valor(c); return o; }, {}));
    mostrarCampos();
    if (e.target.name) erro(e.target.name, '');
    $('#e-geral').textContent = '';
  });
  form.addEventListener('submit', (e) => { e.preventDefault(); $('#avancar').click(); });

  function erro(campo, texto) {
    const p = $('#e-' + campo);
    if (!p) return;
    p.textContent = texto;
    $$('[name=' + campo + ']', form).forEach((el) => { if (texto) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); });
  }
  function validar() {
    const erros = {
      nome: valor('nome') ? '' : 'Escreva teu nome.',
      tipo: valor('tipo') ? '' : 'Escolha retirar no balcão ou receber em casa.',
      endereco: valor('tipo') === 'receber' && !valor('endereco') ? 'Escreva a rua, o número e o bairro.' : '',
      pagamento: formas.length && !valor('pagamento') ? 'Escolha como vai pagar.' : ''
    };
    Object.keys(erros).forEach((c) => erro(c, erros[c]));
    const primeiro = Object.keys(erros).find((c) => erros[c]);
    if (primeiro) { $('#f-' + primeiro).focus(); $('#e-geral').textContent = erros[primeiro]; }
    return !primeiro && sacola.length > 0;
  }

  /* ---------- pedido pronto ---------- */

  let pago = false;
  function mensagem() {
    const receber = valor('tipo') === 'receber';
    const m = ['*PEDIDO DE DEMONSTRAÇÃO, NÃO É UM PEDIDO REAL*', '', 'Oi, ' + LOJA.nome + '! Quero fazer este pedido:', ''];
    sacola.forEach((l) => {
      m.push(l.q + 'x ' + ITENS.get(l.id).nome + ': ' + dinheiro(subtotal(l)));
      detalhes(l).forEach((d) => m.push('   ' + d));
    });
    m.push('', 'Itens: ' + dinheiro(totalItens()));
    if (receber) m.push('Entrega: ' + dinheiro(taxa()));
    m.push('*Total: ' + dinheiro(totalItens() + taxa()) + '*', '');
    m.push('*Nome:* ' + umaLinha(valor('nome')), '*Como:* ' + (receber ? 'Receber em casa' : 'Retirar no balcão'));
    if (receber) {
      m.push('*Endereço:* ' + umaLinha(valor('endereco')));
      if (valor('complemento')) m.push('*Complemento:* ' + umaLinha(valor('complemento')));
    }
    if (valor('pagamento')) {
      let p = valor('pagamento');
      if (p === 'Pix') p += pago ? ' (pagamento simulado)' : ' (ainda não pago)';
      if (p === 'Dinheiro' && valor('troco')) p += ', troco para ' + umaLinha(valor('troco'));
      m.push('*Pagamento:* ' + p);
    }
    if (valor('observacao')) m.push('*Observação:* ' + umaLinha(valor('observacao').replace(/\s*\n\s*/g, '; ')));
    m.push('', 'Preços e taxa ilustrativos.');
    return m.join('\n');
  }
  function escrever() {
    const texto = mensagem(), numero = String(LOJA.whatsapp || '').replace(/\D/g, '');
    $('#recibo').value = texto;
    $('#recibo').rows = Math.min(24, texto.split('\n').length + 1);
    $('#zap').href = 'https://wa.me/' + numero + '?text=' + encodeURIComponent(texto);
  }
  function prepararPronto() {
    pago = false;
    const t = totalItens() + taxa();
    $('#pix').hidden = valor('pagamento') !== 'Pix';
    $('#pix').classList.remove('pago');
    $('#pix-valor').textContent = naTela(t);
    $('#pix-codigo').value = 'PIX-FICTICIO-NAO-PAGUE-ABELHINHAS-LANCHES-' + (t / 100).toFixed(2);
    $('#pix-pagar').hidden = false;
    $('#pix-ok').textContent = $('#copia-status').textContent = '';
    escrever();
  }
  $('#pix-pagar').addEventListener('click', () => {
    pago = true;
    $('#pix').classList.add('pago');
    $('#pix-pagar').hidden = true;
    $('#pix-ok').textContent = 'Pagamento simulado. Agora envie o pedido pelo WhatsApp.';
    escrever();
  });
  $('#zap').addEventListener('click', () => { $('#copia-status').textContent = 'Se o WhatsApp não abrir, copie o pedido e cole na conversa.'; });

  async function copiar(campo) {
    let ok = false;
    try { await navigator.clipboard.writeText(campo.value); ok = true; } catch (x) { // navegador que não deixa: copia pela seleção
      const antes = document.activeElement;
      campo.focus();
      campo.select();
      try { ok = document.execCommand('copy'); } catch (y) { ok = false; }
      if (ok && antes) antes.focus();
    }
    return ok;
  }
  $('#copiar').addEventListener('click', async () => {
    $('#copia-status').textContent = await copiar($('#recibo')) ? 'Pedido copiado.' : 'Não deu pra copiar. O texto já está selecionado, é só copiar.';
  });
  $('#pix-copiar').addEventListener('click', async () => {
    const b = $('#pix-copiar');
    b.textContent = await copiar($('#pix-codigo')) ? 'Copiado' : 'Selecionado';
    setTimeout(() => { b.textContent = 'Copiar'; }, 2000);
  });

  /* ---------- menu do celular ---------- */

  const botaoMenu = $('.botao-menu');
  function menu(aberto) {
    botaoMenu.setAttribute('aria-expanded', String(aberto));
    botaoMenu.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
    $('#menu').classList.toggle('aberto', aberto);
  }
  botaoMenu.addEventListener('click', (e) => {
    const abrir = botaoMenu.getAttribute('aria-expanded') !== 'true';
    menu(abrir);
    if (abrir && e.detail === 0) setTimeout(() => $('#menu a').focus(), 60); // aberto pelo teclado: o foco entra no menu
  });
  $('#menu').addEventListener('click', (e) => { if (e.target.closest('a')) menu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && botaoMenu.getAttribute('aria-expanded') === 'true') { menu(false); botaoMenu.focus(); } });
  document.addEventListener('click', (e) => { if (!e.target.closest('.topo')) menu(false); });

  /* ---------- animações ----------
     Seguem a escolha do aparelho. O botão do rodapé liga ou desliga só neste site. */

  function anima() { return raiz.classList.contains('anima'); }
  const botaoAnima = $('#botao-anima');
  function pintarAnima() {
    botaoAnima.textContent = anima() ? 'Desligar animações' : 'Ligar animações';
    const hero = $('.hero-cena');
    const video = $('video', hero);
    if (!anima()) { if (video) video.remove(); return; }
    const economia = navigator.connection && navigator.connection.saveData;
    if (video || economia) return;
    // faíscas da chapa: entram só depois que a página carregou
    const por = () => {
      if (!anima() || $('video', hero)) return;
      const v = criar('video');
      v.muted = v.loop = v.playsInline = v.autoplay = true;
      v.src = 'img/faiscas.mp4';
      hero.append(v);
      const p = v.play();
      if (p) p.catch(() => v.remove());
    };
    if (document.readyState === 'complete') por(); else window.addEventListener('load', por);
  }
  botaoAnima.addEventListener('click', () => {
    raiz.classList.toggle('anima');
    try { localStorage.setItem('abelhinhas-lanches:anima', anima() ? 'sim' : 'nao'); } catch (e) { /* vale só agora */ }
    pintarAnima();
    if (secao) ligar();
  });

  // a parede, as faíscas e o balcão andam em velocidades diferentes
  const hero = $('.hero');
  function profundidade() {
    if (!anima() || window.scrollY > hero.offsetHeight) return;
    hero.style.setProperty('--rola', window.scrollY.toFixed(0) + 'px');
  }
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    hero.addEventListener('pointermove', (e) => {
      if (!anima()) return;
      hero.style.setProperty('--mx', (e.clientX / window.innerWidth - 0.5).toFixed(3));
      hero.style.setProperty('--my', (e.clientY / window.innerHeight - 0.5).toFixed(3));
    });
  }

  /* ---------- a montagem do xis ----------
     Quadros gerados no Blender (img/montagem). A rolagem escolhe o quadro.
     Sem animações, ou em tela muito baixa, a pessoa monta com o botão ou a barra. */

  const baixinha = window.matchMedia('(max-height: 519px)');
  const secao = $('.abre'), palco = $('.abre-palco'), cena = $('.abre-cena'), caixaXis = $('.montagem');
  const fim = $('.abre-fim'), intro = $('.abre-texto'), dica = $('.abre-dica');
  const rotulos = $$('.rotulos li'), tela = $('.montagem canvas'), pincel = tela.getContext('2d');
  const barraXis = $('#barra-xis'), botaoXis = $('#montar-xis');
  const QUADROS = MONTAGEM.length;
  const pequena = window.matchMedia('(max-width: 899px)').matches;
  const quadros = new Array(QUADROS);
  let vivo = false, medida = null, alvo = 0, atual = 0, pedido = 0, desenhado = -1, tocando = 0;

  const limite01 = (v) => Math.max(0, Math.min(1, v));
  const suave = (v) => { v = limite01(v); return v * v * (3 - 2 * v); };

  // Carrega primeiro poucos quadros espalhados e depois completa os do meio.
  let carregou = false;
  function carregarQuadros() {
    if (carregou) return;
    carregou = true;
    const ordem = [];
    [QUADROS - 1, 8, 4, 2, 1].forEach((passo) => { for (let i = 0; i < QUADROS; i += passo) if (!ordem.includes(i)) ordem.push(i); });
    const proximo = () => {
      if (!ordem.length) return;
      const i = ordem.shift();
      const img = new Image();
      const pronto = (ok) => { if (ok) { quadros[i] = img; desenhado = -1; pintar(); } proximo(); };
      img.onload = () => { if (img.decode) img.decode().then(() => pronto(true), () => pronto(true)); else pronto(true); };
      img.onerror = () => pronto(false);
      img.src = 'img/montagem/' + (pequena ? 'm' : 'q') + String(i).padStart(2, '0') + '.webp';
    };
    for (let n = 0; n < 4; n++) proximo();
  }
  const usar = LOJA.mostrarMontagem !== false;
  secao.hidden = !usar;
  if (!usar) carregou = true;
  else if ('IntersectionObserver' in window) {
    const olho = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { olho.disconnect(); carregarQuadros(); } }, { rootMargin: '40% 0px' });
    olho.observe(secao);
  } else carregarQuadros();

  function desenharQuadro(n) {
    let melhor = -1;
    for (let d = 0; d < QUADROS && melhor < 0; d++) {
      if (quadros[n - d]) melhor = n - d; else if (quadros[n + d]) melhor = n + d;
    }
    if (melhor < 0 || melhor === desenhado) return;
    const img = quadros[melhor];
    if (tela.width !== img.naturalWidth) { tela.width = img.naturalWidth; tela.height = img.naturalHeight; }
    pincel.clearRect(0, 0, tela.width, tela.height);
    pincel.drawImage(img, 0, 0);
    desenhado = melhor;
    caixaXis.classList.add('pronta'); // esconde a imagem parada que fica por baixo
  }

  function medir() {
    medida = { largura: cena.clientWidth, caixa: caixaXis.offsetWidth, celular: window.innerWidth < 900 };
    if (vivo) {
      medida.inicio = secao.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(palco).top) || 0);
      medida.curso = secao.offsetHeight - palco.offsetHeight;
      lerRolagem();
    }
    pintar();
  }
  window.medirXis = medir;

  function lerRolagem() {
    if (!vivo || !medida) return;
    alvo = limite01((window.scrollY - medida.inicio) / medida.curso);
    if (!pedido) pedido = requestAnimationFrame(andar);
  }
  function andar() {
    pedido = 0;
    if (!vivo) return;
    atual += (alvo - atual) * 0.2;
    if (Math.abs(alvo - atual) < 0.0005) atual = alvo;
    pintar();
    if (atual !== alvo) pedido = requestAnimationFrame(andar);
  }

  // t vai de 0 (aberto) a 1 (montado)
  function pintar() {
    if (!medida) return;
    const t = vivo ? limite01((atual - 0.07) / 0.77) : atual;
    const f = t * (QUADROS - 1), a = Math.floor(f), b = Math.min(a + 1, QUADROS - 1), resto = f - a;
    desenharQuadro(Math.round(f));
    rotulos.forEach((li, i) => {
      const y = MONTAGEM[a][i][0] + (MONTAGEM[b][i][0] - MONTAGEM[a][i][0]) * resto;
      const pouso = MONTAGEM[a][i][1] + (MONTAGEM[b][i][1] - MONTAGEM[a][i][1]) * resto;
      li.style.setProperty('--y', y.toFixed(4));
      li.style.opacity = (1 - suave(pouso / 0.6)).toFixed(3);
    });
    // montado, o xis cresce e vem para o centro
    const c = suave((t - 0.72) / 0.28);
    const x = c * (medida.largura - medida.caixa) / 2;
    caixaXis.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0) scale(' + (1 + c * (medida.celular ? 0.3 : 0.12)).toFixed(4) + ')';
    if (!vivo) return;
    const s = suave((atual - 0.84) / 0.07);
    fim.style.opacity = s.toFixed(3);
    fim.style.visibility = s > 0.02 ? 'visible' : 'hidden';
    intro.style.opacity = medida.celular ? (1 - suave((atual - 0.78) / 0.06)).toFixed(3) : 1;
  }

  // botão e barra (sem animação automática)
  function mostrarEstado() {
    const montado = atual > 0.5;
    botaoXis.textContent = montado ? 'Abrir o xis' : 'Montar o xis';
    barraXis.value = Math.round(atual * 100);
    barraXis.setAttribute('aria-valuetext', atual > 0.98 ? 'Montado' : atual < 0.02 ? 'Aberto' : Math.round(atual * 100) + '% montado');
  }
  barraXis.addEventListener('input', () => {
    cancelAnimationFrame(tocando);
    carregarQuadros();
    atual = barraXis.value / 100;
    pintar();
    mostrarEstado();
  });
  botaoXis.addEventListener('click', () => {
    cancelAnimationFrame(tocando);
    carregarQuadros();
    const de = atual, para = atual > 0.5 ? 0 : 1, inicio = performance.now(), dura = 2600 * Math.abs(para - de);
    const passo = (agora) => {
      const k = limite01((agora - inicio) / dura);
      atual = de + (para - de) * k;
      pintar();
      barraXis.value = Math.round(atual * 100);
      if (k < 1) tocando = requestAnimationFrame(passo); else mostrarEstado();
    };
    tocando = requestAnimationFrame(passo);
  });

  function ligar() {
    cancelAnimationFrame(tocando);
    vivo = anima() && !baixinha.matches;
    secao.classList.toggle('vivo', vivo);
    dica.textContent = vivo ? 'Role a tela e veja o Xis Salada se montar, camada por camada.' : 'Toque no botão ou arraste a barra pra montar o Xis Salada.';
    fim.style.opacity = fim.style.visibility = intro.style.opacity = '';
    if (!vivo) atual = 0;
    medir();
    if (vivo) { atual = alvo; pintar(); }
    mostrarEstado();
  }
  baixinha.addEventListener('change', ligar);

  let rolando = false;
  window.addEventListener('scroll', () => {
    lerRolagem();
    if (!rolando) { rolando = true; requestAnimationFrame(() => { rolando = false; marcarAba(); profundidade(); }); }
  }, { passive: true });
  window.addEventListener('resize', () => { medir(); marcarAba(); });
  window.addEventListener('load', medir);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir);
  // outra aba mexeu na sacola
  window.addEventListener('storage', (e) => { if (e.key === CHAVE) { sacola = ler(buscar('localStorage', CHAVE)); desenhar(); } });

  pintarAnima();
  ligar();
  mostrarCampos();
  desenhar();
  marcarAba();
  window.siteOk = true;
})();
/* B2U Viagens · Gestão de Viagens e Milhas */
(function () {
  var WHATSAPP = '5562984813041';
  var PRODUTO = 'Gestão de Viagens e Milhas';
  // CRM: URL do App da Web do Google Apps Script (termina em /exec). Ver apps-script.gs (fora do site).
  // Vazia: o formulário ainda abre o WhatsApp, para nenhum lead se perder.
  var CRM_URL = '';

  // Topo muda ao rolar
  var topo = document.getElementById('topo');
  function aoRolar() { topo.classList.toggle('rolou', window.scrollY > 40); }
  aoRolar();
  window.addEventListener('scroll', aoRolar, { passive: true });

  // Entrada ao rolar (conteúdo visível se o observer não existir)
  var itens = document.querySelectorAll('[data-rev]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('vis'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    itens.forEach(function (el, i) {
      el.style.transitionDelay = (i % 3) * 80 + 'ms';
      io.observe(el);
    });
  } else {
    itens.forEach(function (el) { el.classList.add('vis'); });
  }

  // UTMs e fbclid
  var params = new URLSearchParams(location.search);
  var form = document.getElementById('form');
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'].forEach(function (k) {
    var v = params.get(k);
    if (v) {
      try { sessionStorage.setItem(k, v); } catch (e) {}
    } else {
      try { v = sessionStorage.getItem(k); } catch (e) {}
    }
    if (v && form && form.elements[k]) form.elements[k].value = v;
  });

  // Pixel opcional (não configurado nesta prévia)
  function evento(nome, dados) {
    if (typeof window.fbq === 'function') window.fbq('track', nome, dados || {});
    if (typeof window.gtag === 'function') window.gtag('event', nome, dados || {});
  }
  document.querySelectorAll('[data-wa]').forEach(function (a) {
    a.addEventListener('click', function () { evento('Contact', { content_name: PRODUTO }); });
  });

  // Formulário em pop-up, por etapas
  var modal = document.getElementById('modal-form');
  if (!form || !modal) return;
  var erro = document.getElementById('form-erro');
  var rotulo = document.getElementById('form-passo');
  var barra = document.getElementById('form-barra');
  var btnVoltar = document.getElementById('form-voltar');
  var btnAvancar = document.getElementById('form-avancar');
  var acoes = document.getElementById('form-acoes');
  var etapas = form.querySelectorAll('.etapa');
  var TOTAL = 4;
  var atual = 1;
  var iniciou = false;

  function mostrar(n) {
    atual = n;
    etapas.forEach(function (s) { s.hidden = +s.dataset.etapa !== n; });
    var fim = n > TOTAL;
    rotulo.textContent = fim ? 'Cadastro concluído' : 'Etapa ' + n + ' de ' + TOTAL;
    barra.style.width = (fim ? 100 : n / TOTAL * 100) + '%';
    acoes.hidden = fim;
    btnVoltar.hidden = n === 1;
    btnAvancar.textContent = n === TOTAL ? 'Concluir' : 'Avançar';
    erro.hidden = true;
    var foco = form.querySelector('.etapa[data-etapa="' + n + '"] input:not([type=hidden]), .etapa[data-etapa="' + n + '"] a');
    if (foco && window.matchMedia('(min-width: 761px)').matches) foco.focus();
  }

  function abrir(ev) {
    if (ev) ev.preventDefault();
    if (atual > TOTAL) { form.reset(); mostrar(1); }
    if (typeof modal.showModal === 'function') modal.showModal(); else modal.setAttribute('open', '');
    document.body.classList.add('modal-aberto');
    if (!iniciou) { iniciou = true; evento('InitiateCheckout', { content_name: PRODUTO }); }
  }
  function fechar() {
    if (typeof modal.close === 'function') modal.close(); else modal.removeAttribute('open');
  }
  modal.addEventListener('close', function () { document.body.classList.remove('modal-aberto'); });
  modal.addEventListener('click', function (ev) { if (ev.target === modal) fechar(); });
  modal.querySelector('[data-fecha]').addEventListener('click', fechar);
  document.querySelectorAll('[data-abre-form]').forEach(function (a) { a.addEventListener('click', abrir); });
  if (location.hash === '#perfil') abrir();

  // Máscara de telefone
  var tel = form.elements.telefone;
  tel.addEventListener('input', function () {
    var d = tel.value.replace(/\D/g, '').slice(0, 11);
    var r = d;
    if (d.length > 2) r = '(' + d.slice(0, 2) + ') ' + d.slice(2);
    if (d.length > 7) r = '(' + d.slice(0, 2) + ') ' + d.slice(2, d.length - 4) + '-' + d.slice(-4);
    tel.value = r;
  });

  function valida(n) {
    var f = form.elements;
    if (n === 1) {
      var regras = {
        nome: f.nome.value.trim().length >= 2,
        telefone: f.telefone.value.replace(/\D/g, '').length >= 10,
        email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.value.trim())
      };
      var msg = { nome: 'Informe o seu nome.', telefone: 'Informe um telefone com DDD.', email: 'Informe um e-mail válido.' };
      var falhas = Object.keys(regras).filter(function (k) {
        f[k].classList.toggle('invalido', !regras[k]);
        return !regras[k];
      });
      return falhas.length ? msg[falhas[0]] : '';
    }
    if (n === 2 && !f.gastos.value) return 'Escolha uma opção para continuar.';
    if (n === 3 && !f.freq.value) return 'Escolha uma opção para continuar.';
    if (n === 4 && !f.milhas.value) return 'Escolha uma opção para continuar.';
    return '';
  }

  form.addEventListener('input', function (ev) {
    ev.target.classList.remove('invalido');
    erro.hidden = true;
  });
  form.addEventListener('change', function () { erro.hidden = true; });

  btnVoltar.addEventListener('click', function () { if (atual > 1) mostrar(atual - 1); });

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var problema = valida(atual);
    if (problema) { erro.textContent = problema; erro.hidden = false; return; }
    if (atual < TOTAL) { mostrar(atual + 1); return; }

    var f = form.elements;
    var linhas = [
      'Olá, B2U Viagens! Vim pelo site e quero saber mais sobre a ' + PRODUTO + '.',
      '',
      'Nome: ' + f.nome.value.trim(),
      'Telefone: ' + f.telefone.value.trim(),
      'E-mail: ' + f.email.value.trim(),
      'Gasto mensal no cartão: ' + f.gastos.value,
      'Viagens por ano: ' + f.freq.value,
      'Milhas e pontos: ' + f.milhas.value
    ];
    var utm = ['utm_source', 'utm_medium', 'utm_campaign'].map(function (k) { return f[k].value; }).filter(Boolean);
    if (utm.length) linhas.push('', 'Origem: ' + utm.join(' / '));

    evento('Lead', { content_name: PRODUTO, currency: 'BRL', value: 600 });
    var wa = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(linhas.join('\n'));
    try { sessionStorage.setItem('b2u_wa', wa); } catch (e) {}

    if (!CRM_URL) {
      window.open(wa, '_blank', 'noopener');
      mostrar(TOTAL + 1);
      return;
    }

    // Envia o lead para o CRM e leva para a página de agradecimento
    var lead = { action: 'lead', pagina: location.href.split('#')[0] };
    ['nome', 'telefone', 'email', 'gastos', 'freq', 'milhas', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid']
      .forEach(function (k) { lead[k] = (f[k].value || '').trim(); });
    btnAvancar.disabled = true;
    btnAvancar.textContent = 'Enviando...';
    var foi = false;
    function seguir() { if (!foi) { foi = true; location.href = 'obrigado.html'; } }
    fetch(CRM_URL, {
      method: 'POST', mode: 'no-cors', keepalive: true,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(lead)
    }).then(seguir, seguir);
    setTimeout(seguir, 4000);
  });

  mostrar(1);
})();

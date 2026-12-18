/* B2U Viagens · Gestão de Viagens e Milhas */
(function () {
  var WHATSAPP = '5562984813041';
  var PRODUTO = 'Gestão de Viagens e Milhas';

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

  // Formulário → WhatsApp
  if (!form) return;
  var erro = document.getElementById('form-erro');
  var iniciou = false;
  form.addEventListener('focusin', function () {
    if (!iniciou) { iniciou = true; evento('InitiateCheckout', { content_name: PRODUTO }); }
  });

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var f = form.elements;
    var ok = true;
    ['nome', 'cidade', 'milhas', 'objetivo'].forEach(function (n) {
      var vazio = !f[n].value.trim();
      f[n].classList.toggle('invalido', vazio);
      if (vazio) ok = false;
    });
    if (!f.freq.value || !f.tipo.value || !f.aceite.checked) ok = false;
    erro.hidden = ok;
    if (!ok) { erro.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }

    var linhas = [
      'Olá, B2U Viagens! Vim pelo site e quero saber mais sobre a ' + PRODUTO + '.',
      '',
      'Nome: ' + f.nome.value.trim(),
      'Cidade: ' + f.cidade.value.trim(),
      'Viagens por ano: ' + f.freq.value,
      'Viajo mais: ' + f.tipo.value,
      'Milhas e pontos: ' + f.milhas.value,
      'O que mais quero agora: ' + f.objetivo.value
    ];
    var utm = ['utm_source', 'utm_medium', 'utm_campaign'].map(function (k) { return f[k].value; }).filter(Boolean);
    if (utm.length) linhas.push('', 'Origem: ' + utm.join(' / '));

    evento('Lead', { content_name: PRODUTO, currency: 'BRL', value: 600 });
    var wa = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(linhas.join('\n'));
    try { sessionStorage.setItem('b2u_wa', wa); } catch (e) {}
    window.open(wa, '_blank', 'noopener');
    // Página de obrigado com os próximos passos
    setTimeout(function () { location.href = 'obrigado.html'; }, 400);
  });
})();

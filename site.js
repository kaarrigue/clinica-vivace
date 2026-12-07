const ZAP = "https://wa.me/5514991097137";
const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];

/* Barra ganha linha ao rolar; botão flutuante aparece depois da abertura */
const topo = $(".topo");
const aoRolar = () => topo.classList.toggle("rolou", scrollY > 24);
addEventListener("scroll", aoRolar, {passive:true});
aoRolar();
new IntersectionObserver(([e]) => $(".zap").classList.toggle("visivel", !e.isIntersecting)).observe($(".hero,.perfil"));

/* Menu em tela cheia: o resto da página fica inerte, o que prende o foco */
const menu = $("#menu"), abreMenu = $(".abre-menu");
const fundo = [topo, $("main"), $("footer"), $(".zap")];
function alternaMenu(aberto, devolveFoco = true){
  menu.classList.toggle("aberto", aberto);
  abreMenu.setAttribute("aria-expanded", aberto);
  document.body.classList.toggle("travado", aberto);
  fundo.forEach(e => e.inert = aberto);
  if (aberto) $("#fechaMenu").focus();
  else if (devolveFoco) abreMenu.focus();
}
abreMenu.addEventListener("click", () => alternaMenu(true));
$("#fechaMenu").addEventListener("click", () => alternaMenu(false));
menu.addEventListener("click", e => e.target.closest("a") && alternaMenu(false, false));
document.addEventListener("keydown", e => e.key === "Escape" && menu.classList.contains("aberto") && alternaMenu(false));
matchMedia("(min-width:1000px)").addEventListener("change", e => e.matches && menu.classList.contains("aberto") && alternaMenu(false, false));

/* Modais: <dialog> nativo, com ESC; Tab circula dentro.
   data-medico no botão já deixa o médico escolhido no formulário. */
$$("[data-abrir]").forEach(b => b.addEventListener("click", () => {
  if (menu.contains(b)) alternaMenu(false);
  const d = document.getElementById(b.dataset.abrir);
  if (d.id === "agendar") {
    limpaEstado($("form", d));
    $("select", d).value = b.dataset.medico || document.body.dataset.medico || "";
  }
  d.showModal();
  d.scrollTop = 0;
}));
$$("dialog").forEach(d => {
  d.addEventListener("click", e => (e.target === d || e.target.closest("[data-fechar]")) && d.close());
  d.addEventListener("keydown", e => {
    if (e.key !== "Tab") return;
    const f = $$("button,input,select,a[href]", d), i = f[0], u = f[f.length-1];
    if (e.shiftKey && document.activeElement === i) { e.preventDefault(); u.focus(); }
    else if (!e.shiftKey && document.activeElement === u) { e.preventDefault(); i.focus(); }
  });
});

/* Formulários: validam e abrem o WhatsApp. Nada é armazenado. */
const digitos = v => v.replace(/\D/g, "");
function limpaEstado(form){
  const p = $(".estado", form);
  p.className = "estado"; p.textContent = "";
  $$("[aria-invalid]", form).forEach(c => c.removeAttribute("aria-invalid"));
}
$$("[data-zap]").forEach(form => {
  const {nome, tel, medico} = form.elements, estado = $(".estado", form);
  tel.addEventListener("input", () => {
    const d = digitos(tel.value).slice(0, 11), corte = d.length > 10 ? 7 : 6;
    tel.value = d.length > 6 ? `(${d.slice(0,2)}) ${d.slice(2,corte)}-${d.slice(corte)}`
      : d.length > 2 ? `(${d.slice(0,2)}) ${d.slice(2)}` : d;
  });
  [nome, tel].forEach(c => c.addEventListener("input", () => c.removeAttribute("aria-invalid")));
  form.addEventListener("submit", e => {
    e.preventDefault();
    limpaEstado(form);
    const erros = [];
    if (!nome.value.trim()) erros.push(nome);
    if (digitos(tel.value).length < 10) erros.push(tel);
    if (erros.length) {
      erros.forEach(c => c.setAttribute("aria-invalid", "true"));
      estado.classList.add("erro");
      estado.textContent = "Preencha seu nome e o WhatsApp com DDD.";
      erros[0].focus();
      return;
    }
    const com = medico.value ? ` com ${medico.value}` : "";
    const msg = `Olá! Sou ${nome.value.trim()} e quero agendar uma consulta${com}. Meu telefone é ${tel.value}. Vim pelo site.`;
    const url = `${ZAP}?text=${encodeURIComponent(msg)}`;
    const aba = window.open(url, "_blank");
    if (aba) aba.opener = null; else location.href = url;
    estado.classList.add("ok");
    estado.textContent = "Abrimos o WhatsApp com a mensagem pronta. É só enviar.";
  });
});

/* Mapa do cuidado: botões e desenho escolhem a especialidade.
   Passa uma vez por todas ao abrir e para no primeiro gesto do visitante. */
const mapa = $("#mapa");
if (mapa) {
  const chips = $$(".chip", mapa), nomes = chips.map(c => c.dataset.area);
  const escolhe = a => {
    chips.forEach(c => c.setAttribute("aria-pressed", c.dataset.area === a));
    $$(".area", mapa).forEach(g => g.classList.toggle("ativa", g.dataset.area === a));
    $$(".ficha", mapa).forEach(f => f.hidden = f.dataset.area !== a);
  };
  let n = 0;
  const fichas = $(".fichas", mapa);
  const para = () => { clearInterval(giro); fichas.setAttribute("aria-live", "polite"); };
  const giro = setInterval(() => { escolhe(nomes[++n % nomes.length]); if (n >= nomes.length) para(); }, 3200);
  fichas.setAttribute("aria-live", "off");
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) para();
  ["pointerenter", "pointerdown", "focusin"].forEach(t => mapa.addEventListener(t, para));
  mapa.addEventListener("click", e => { const a = e.target.closest(".chip,.area"); if (a) escolhe(a.dataset.area); });
}

/* Esteira: duplica os cards para o loop */
const esteira = $(".esteira");
if (esteira) {
  [...esteira.children].forEach(c => {
    const copia = c.cloneNode(true);
    copia.setAttribute("aria-hidden", "true");
    esteira.append(copia);
  });
  $("#pausa").addEventListener("click", e => {
    const parada = esteira.classList.toggle("parada");
    e.target.textContent = parada ? "Retomar movimento" : "Pausar movimento";
  });
}

/* Galeria: setas movem a fita */
const fita = $(".fita");
if (fita) {
  const setas = $$(".setas button");
  const atualiza = () => {
    const fim = fita.scrollWidth - fita.clientWidth;
    setas[0].setAttribute("aria-disabled", fita.scrollLeft < 8);
    setas[1].setAttribute("aria-disabled", fita.scrollLeft > fim - 8);
  };
  setas.forEach(b => b.addEventListener("click", () => {
    const passo = fita.children[1].offsetLeft - fita.children[0].offsetLeft;
    fita.scrollBy({left: b.dataset.passo * passo, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth"});
  }));
  fita.addEventListener("scroll", atualiza, {passive:true});
  addEventListener("resize", atualiza);
  atualiza();
}

/* Dúvidas: uma aberta por vez */
$("#perguntas")?.addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  const abrir = b.getAttribute("aria-expanded") === "false";
  $$("#perguntas button").forEach(o => {
    const sim = o === b && abrir;
    o.setAttribute("aria-expanded", sim);
    document.getElementById(o.getAttribute("aria-controls")).classList.toggle("aberta", sim);
  });
});

/* Entrada ao rolar, em cascata nas listas e cards */
$$(".cascata").forEach(g => [...g.children].forEach((c, i) => {
  c.classList.add("surge");
  c.style.setProperty("--d", Math.min(i, 5) * 80 + "ms");
}));
const obs = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add("visto"); obs.unobserve(e.target); }
}), {rootMargin:"0px 0px -6% 0px"});
$$(".surge").forEach(e => obs.observe(e));

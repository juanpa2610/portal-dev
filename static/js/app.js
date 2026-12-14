const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const state = { planteles: [], programas: [], visiblePlanteles: [], selectedSchoolId: null };

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function formatSiteLabel(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return "Sitio oficial";
  }
}
function normalize(value) {
  return String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es-MX").replace(/[^a-z0-9]+/g, " ").trim();
}
function schoolForProgram(program) {
  const name = normalize(program.plantel);
  return state.planteles.find(school => normalize(school.nombre) === name) || null;
}
function programsForSchool(schoolId) {
  const school = state.planteles.find(item => item.id === Number(schoolId));
  return school ? state.programas.filter(program => schoolForProgram(program)?.id === school.id) : [];
}
async function getJSON(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("No fue posible consultar el servidor.");
  return response.json();
}
window.PortalDET = {
  state,
  utils: { escapeHTML, formatSiteLabel, normalize, getJSON }
};
const desktopSidebarQuery = window.matchMedia("(min-width: 761px)");
function setSidebarOpen(open) {
  const isDesktop = desktopSidebarQuery.matches;
  const sidebar = $("#sidebar");
  const shell = $(".app-shell");
  const menuToggle = $("#menuToggle");
  sidebar.classList.toggle("open", !isDesktop && open);
  shell.classList.toggle("sidebar-collapsed", isDesktop && !open);
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
}
function closeSidebar() {
  setSidebarOpen(false);
}
function setActivePage() {
  const rawHash = (location.hash || "#inicio").slice(1);
  const hashMap = {
    "planteles-lista": { page: "planteles", sub: "planteles" },
    ubicaciones: { page: "planteles", sub: "ubicaciones" },
    "oferta-escuelas": { page: "oferta", sub: "escuelas" },
    "oferta-carreras": { page: "oferta", sub: "carreras" },
    "quienes-somos/mision": { page: "quienes-somos", sub: "mision", view: "mision-completa" },
    "quienes-somos/mision-completa": { page: "quienes-somos", sub: "mision", view: "mision-completa" },
    "quienes-somos/vision": { page: "quienes-somos", sub: "vision", view: "vision-completa" },
    "quienes-somos/vision-completa": { page: "quienes-somos", sub: "vision", view: "vision-completa" },
    "quienes-somos/historia": { page: "quienes-somos", sub: "historia", view: "historia-completa" },
    "quienes-somos/historia-completa": { page: "quienes-somos", sub: "historia", view: "historia-completa" },
    "quienes-somos/manuales": { page: "quienes-somos", sub: "manuales", view: "manuales-completos" },
    "quienes-somos/manuales-completos": { page: "quienes-somos", sub: "manuales", view: "manuales-completos" },
    "direccion/academico": { page: "direccion", sub: "academico", view: "academico" },
    "direccion/planeacion": { page: "direccion", sub: "planeacion", view: "planeacion" },
    "direccion/vinculacion": { page: "direccion", sub: "vinculacion", view: "vinculacion" },
    "direccion/administrativo": { page: "direccion", sub: "administrativo", view: "administrativo" },
    "direccion/juridico": { page: "direccion", sub: "juridico", view: "juridico" },
    "difusion/eventos-noticias": { page: "difusion", sub: "eventos-noticias" },
    "transparencia/datos-personales": { page: "transparencia", sub: "datos-personales", view: "datos-personales" },
    "transparencia/datos-personales/avisos-integrales": { page: "transparencia", sub: "datos-personales", view: "avisos-integrales" },
    "transparencia/transparencia-proactiva": { page: "transparencia", sub: "transparencia-proactiva", view: "transparencia-proactiva" },
    "transparencia/denuncias-diot": { page: "transparencia", sub: "denuncias-diot", view: "denuncias-diot" },
    "transparencia/formatos-solicitudes": { page: "transparencia", sub: "formatos-solicitudes", view: "formatos-solicitudes" }
  };
  const documentMatch = rawHash.match(/^quienes-somos\/documento\/(\d+)$/);
  const diffusionPostMatch = rawHash.match(/^difusion\/publicacion\/([a-z0-9-]+)$/);
  const diffusionDocumentMatch = rawHash === "difusion/documento/anexo-cedulas";
  const transparencyDocumentMatch = rawHash.match(/^transparencia\/documento\/(saip-2026|sdap-2026)$/);
  const mapped = documentMatch
    ? { page: "quienes-somos", sub: "manuales", view: "documento-completo" }
    : diffusionPostMatch
      ? { page: "difusion", sub: "eventos-noticias", view: "publication-detail" }
      : diffusionDocumentMatch
        ? { page: "difusion", sub: "eventos-noticias", view: "pdf-detail" }
        : transparencyDocumentMatch
          ? { page: "transparencia", sub: "formatos-solicitudes", view: `documento-${transparencyDocumentMatch[1]}` }
      : hashMap[rawHash];
  const page = mapped ? mapped.page : rawHash;
  const sub = mapped ? mapped.sub : null;
  const view = mapped ? mapped.view || mapped.sub : null;
  const valid = ["inicio","direccion","quienes-somos","planteles","oferta","genero","difusion","transparencia"].includes(page) ? page : "inicio";
  $$(".page").forEach(el => el.classList.toggle("active", el.id === `page-${valid}`));
  window.scrollTo({ top: 0, behavior: "instant" });
  $$("[data-page]:not(.sub-nav-link)").forEach(el => el.classList.toggle("active", el.dataset.page === valid));
  $$(".nav-group").forEach(group => {
    const parentLink = group.querySelector(".nav-link[data-page]");
    group.classList.toggle("open", Boolean(parentLink && parentLink.dataset.page === valid));
  });
  $$(".sub-nav-link").forEach(el => el.classList.toggle("active", el.dataset.page === valid && el.dataset.sub === sub));
  if (valid === "oferta" && typeof setOfferTab === "function") {
    setOfferTab(sub === "carreras" ? "careers" : "schools");
  }
  if (valid === "planteles") {
    const pageEl = $("#page-planteles");
    if (pageEl) pageEl.dataset.view = sub || "all";
  }
  if (valid === "direccion") {
    const pageEl = $("#page-direccion");
    if (pageEl) pageEl.dataset.view = view || "all";
  }
  if (valid === "difusion") {
    const pageEl = $("#page-difusion");
    if (pageEl) pageEl.dataset.view = view || "all";
  }
  if (valid === "quienes-somos") {
    const pageEl = $("#page-quienes-somos");
    if (pageEl) pageEl.dataset.view = view || "all";
  }
  if (valid === "transparencia") {
    const pageEl = $("#page-transparencia");
    if (pageEl) pageEl.dataset.view = view || "all";
  }
}
function renderPlanteles(items) {
  state.visiblePlanteles = items;
  $("#plantelCount").textContent = `${items.length} ${items.length===1?"PLANTEL":"PLANTELES"}`;
  $("#plantelList").innerHTML = items.length ? items.map(p => `
    <article class="plantel-item" data-plantel-row="${p.id}">
      <div class="plantel-badge">${escapeHTML(p.siglas)}</div>
      <div class="plantel-info"><h3>${escapeHTML(p.nombre)}</h3>
      <p>${escapeHTML(p.municipio)} · <span class="plantel-type">${escapeHTML(p.tipo)}</span></p>
      ${p.sitio ? `<a class="plantel-site-link" href="${escapeHTML(p.sitio)}" target="_blank" rel="noopener" title="${escapeHTML(p.sitio)}">${escapeHTML(formatSiteLabel(p.sitio))} ↗</a>` : ""}</div>
      ${p.sitio ? `<a class="arrow-link" title="Visitar sitio oficial de ${escapeHTML(p.nombre)}" href="${escapeHTML(p.sitio)}" target="_blank" rel="noopener" aria-label="Visitar sitio oficial de ${escapeHTML(p.nombre)}">↗</a>` : `<button class="arrow-link" title="Ver información" data-plantel="${p.id}">↗</button>`}
    </article>`).join("") : `<div class="empty-state">No encontramos planteles con esos criterios.</div>`;
  renderPlantelMap(items);
}
function renderPlantelMap(items) {
  const group = $("#plantelMapMarkers");
  if (!group) return;
  const coincident = new Map();
  const placed = [];
  const offsets = [[0,0],[48,0],[-48,0],[0,48],[0,-48],[36,36],[-36,36],[36,-36],[-36,-36],[60,24],[-60,-24],[0,72]];
  group.innerHTML = items.map(p => {
    const latitude = Number(p.lat);
    const longitude = Number(p.lon);
    const x = 49.1 + (longitude + 98.6) / 5.05 * 861.79;
    const mercator = value => Math.log(Math.tan(Math.PI / 4 + value * Math.PI / 360));
    const north = mercator(22.47);
    const south = mercator(17.15);
    const y = -2 + (north - mercator(latitude)) / (north - south) * 964;
    const key = `${p.lat},${p.lon}`;
    const offset = coincident.get(key) || 0;
    coincident.set(key, offset + 1);
    const candidates = offset ? offsets.slice(1) : offsets;
    let point = candidates.map(([dx,dy]) => [x + dx, y + dy]).find(([px,py]) => placed.every(([qx,qy]) => Math.hypot(px-qx,py-qy) >= 44));
    if (!point) point = [x + (offset % 2 ? 12 : -12), y + 12];
    placed.push(point);
    return `<g class="map-marker" transform="translate(${point[0]} ${point[1]})" data-map-plantel="${p.id}" tabindex="0" role="button" aria-label="${escapeHTML(p.nombre)} en ${escapeHTML(p.municipio)}"><circle r="20"></circle><text y="5">${escapeHTML(p.id)}</text><title>${escapeHTML(p.nombre)} · ${escapeHTML(p.municipio)}</title></g>`;
  }).join("");
  $("#mapCount").textContent = `${items.length} ${items.length === 1 ? "punto" : "puntos"}`;
  $("#mapLegendCount").textContent = items.length;
}
async function loadPlanteles() {
  const q = $("#plantelSearch").value.trim();
  const tipo = $("#plantelType").value;
  const params = new URLSearchParams({q,tipo});
  try { renderPlanteles(await getJSON(`/api/planteles?${params}`)); }
  catch(e) { $("#plantelList").innerHTML = `<div class="empty-state">${escapeHTML(e.message)}</div>`; }
}
function renderPrograms(items) {
  const uniqueMap = new Map();
  items.forEach(p => {
    const key = normalize(p.carrera);
    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, {
        key,
        carrera: p.carrera,
        nivel: p.nivel || "Nivel no especificado",
        area: p.area || "Área no especificada",
        schools: []
      });
    }
    const entry = uniqueMap.get(key);
    const school = schoolForProgram(p);
    const schoolName = school ? school.nombre : p.plantel;
    if (schoolName && !entry.schools.some(s => s.nombre === schoolName)) {
      entry.schools.push({ id: school ? school.id : null, nombre: schoolName });
    }
  });
  const uniqueCareers = [...uniqueMap.values()];
  const totalUnique = new Set(state.programas.map(p => normalize(p.carrera))).size;
  $("#careerCount").textContent = `${uniqueCareers.length} ${uniqueCareers.length===1?"CARRERA":"CARRERAS"}`;
  $("#careerTabCount").textContent = totalUnique;
  $("#careerList").innerHTML = uniqueCareers.length ? uniqueCareers.map(c => `
    <article class="career-card career-card-clickable" data-career-key="${escapeHTML(c.key)}" tabindex="0" role="button" aria-expanded="false">
      <div class="career-icon">⌘</div>
      <h3>${escapeHTML(c.carrera)}</h3>
      <div class="career-meta"><span>${escapeHTML(c.nivel)}</span><span>${escapeHTML(c.area)}</span></div>
      <div class="career-plantel"><b>${c.schools.length} ${c.schools.length === 1 ? "escuela" : "escuelas"}</b> · Clic para ver planteles</div>
      <div class="career-schools-list" hidden>
        ${c.schools.map(s => s.id ? `<button class="career-school-link" data-open-school="${s.id}">${escapeHTML(s.nombre)} ↗</button>` : `<span>${escapeHTML(s.nombre)}</span>`).join("")}
      </div>
    </article>`).join("") : `<div class="empty-state">No hay carreras que coincidan con estos filtros.</div>`;
}
function filterPrograms() {
  const q = normalize($("#careerSearch").value);
  const schoolId = $("#careerPlantel").value;
  const modality = $("#careerModality").value;
  const results = state.programas.filter(program => {
    const school = schoolForProgram(program);
    const matchesQuery = !q || normalize(`${program.carrera} ${program.plantel} ${program.area} ${program.nivel} ${program.modalidad}`).includes(q);
    const matchesSchool = !schoolId || school?.id === Number(schoolId);
    const matchesModality = !modality || (modality === "__unreported__" ? !program.modalidad : normalize(program.modalidad) === modality);
    return matchesQuery && matchesSchool && matchesModality;
  });
  renderPrograms(results);
}
function renderSchools() {
  const query = normalize($("#schoolSearch").value);
  const type = $("#schoolType").value;
  const filtered = state.planteles.filter(school => {
    const matchesQuery = !query || normalize(`${school.nombre} ${school.municipio} ${school.tipo}`).includes(query);
    return matchesQuery && (!type || school.tipo === type);
  });
  $("#schoolCount").textContent = `${filtered.length} ${filtered.length === 1 ? "ESCUELA" : "ESCUELAS"}`;
  $("#schoolTabCount").textContent = state.planteles.length;
  $("#schoolList").innerHTML = filtered.length ? filtered.map(school => {
    const programCount = programsForSchool(school.id).length;
    const selected = school.id === state.selectedSchoolId;
    return `<article class="school-card ${selected ? "selected" : ""}">
      <button class="school-card-main" data-school="${school.id}" aria-pressed="${selected}">
        <span class="school-logo-placeholder"><b>${escapeHTML(school.siglas)}</b><small>Identificador institucional</small></span>
        <span class="school-card-type">${escapeHTML(school.tipo)}</span>
        <strong>${escapeHTML(school.nombre)}</strong>
        <span class="school-card-location">⌖ ${escapeHTML(school.municipio)}</span>
        <span class="school-contact-note ${school.sitio ? "school-has-site" : ""}">${school.sitio ? `Sitio oficial: ${escapeHTML(formatSiteLabel(school.sitio))}` : "Sitio oficial no incluido en los datos recibidos"}</span>
      </button>
      <div class="school-card-footer"><span>${programCount} ${programCount === 1 ? "carrera" : "carreras"}</span><div class="school-card-actions">${school.sitio ? `<a class="school-site-link" href="${escapeHTML(school.sitio)}" target="_blank" rel="noopener">Sitio oficial ↗</a>` : ""}<button data-show-careers="${school.id}">Ver carreras →</button></div></div>
    </article>`;
  }).join("") : `<div class="empty-state">No encontramos escuelas con esos criterios.</div>`;
}
function selectSchool(schoolId) {
  const school = state.planteles.find(item => item.id === Number(schoolId));
  if (!school) return;
  state.selectedSchoolId = school.id;
  const programs = programsForSchool(school.id);
  $("#schoolDetail").innerHTML = `<div class="school-detail-content">
    <span class="eyebrow">ESCUELA SELECCIONADA</span>
    <h3>${escapeHTML(school.nombre)}</h3>
    <p class="school-detail-type">${escapeHTML(school.tipo)}</p>
    <dl><div><dt>Ubicación</dt><dd>${escapeHTML(school.municipio)}, Veracruz</dd></div><div><dt>Sitio oficial</dt><dd>${school.sitio ? `<a href="${escapeHTML(school.sitio)}" target="_blank" rel="noopener">${escapeHTML(formatSiteLabel(school.sitio))} ↗</a>` : "No incluido en los datos recibidos"}</dd></div></dl>
    <div class="school-detail-programs"><div><h4>Carreras asociadas</h4><span>${programs.length}</span></div>
      ${programs.length ? `<ul>${programs.map(program => `<li><strong>${escapeHTML(program.carrera)}</strong><span>${escapeHTML(program.nivel || "Nivel no especificado")} · ${program.modalidad ? escapeHTML(program.modalidad) : "Modalidad no especificada en la fuente"}</span></li>`).join("")}</ul>` : `<p>No hay carreras asociadas a esta escuela en el catálogo recibido.</p>`}
    </div><button class="button button-primary school-detail-action" data-show-careers="${school.id}">Ver en el catálogo de carreras →</button>
  </div>`;
  renderSchools();
}
function setOfferTab(tabName) {
  const showSchools = tabName === "schools";
  $("#schoolsPanel").hidden = !showSchools;
  $("#careersPanel").hidden = showSchools;
  $("#schoolsTab").classList.toggle("active", showSchools);
  $("#careersTab").classList.toggle("active", !showSchools);
  $("#schoolsTab").setAttribute("aria-selected", String(showSchools));
  $("#careersTab").setAttribute("aria-selected", String(!showSchools));
  $("#schoolsTab").tabIndex = showSchools ? 0 : -1;
  $("#careersTab").tabIndex = showSchools ? -1 : 0;
  if (!showSchools) $("#careerSearch").focus({preventScroll:true});
}
function showSchoolCareers(schoolId) {
  setOfferTab("careers");
  $("#careerPlantel").value = String(schoolId);
  filterPrograms();
  $("#careersPanel").scrollIntoView({behavior:"smooth",block:"start"});
}
const modalContent = {
  prevencion:["Prevención y sensibilización","Sección informativa para difundir actividades, talleres y campañas de prevención. Los calendarios y materiales oficiales se agregarán cuando sean proporcionados por la institución."],
  orientacion:["Orientación y canalización","Este espacio debe mostrar los canales oficiales de orientación, el procedimiento de atención y las instancias responsables. No sustituye los servicios institucionales ni la atención de emergencia."],
  formacion:["Formación y cultura institucional","Consulta aquí actividades formativas, materiales de capacitación y acciones para fortalecer una cultura institucional basada en la igualdad y el respeto."],
  protocolos:["Protocolos y lineamientos","Área destinada a publicar protocolos, lineamientos y documentos vigentes. Agrega aquí archivos oficiales validados por la Unidad de Género."],
  guias:["Guías de sensibilización","Material de consulta para identificar conductas discriminatorias, promover relaciones respetuosas y conocer los principios de igualdad."],
  campanas:["Campañas institucionales","Espacio para publicar campañas, carteles, convocatorias y actividades de sensibilización de la comunidad tecnológica."],
  contacto:["Directorio de orientación","Los datos de contacto oficiales deben ser incorporados y verificados por la institución antes de habilitar este canal."]
};
function openModal(key) {
  const [title,body] = modalContent[key] || ["Información","Contenido institucional."];
  $("#modalTitle").textContent = title;
  $("#modalBody").innerHTML = `<p>${escapeHTML(body)}</p>`;
  $("#modal").classList.add("open");
  $("#modal").setAttribute("aria-hidden","false");
}
function closeModal() { $("#modal").classList.remove("open"); $("#modal").setAttribute("aria-hidden","true"); }

window.addEventListener("hashchange",setActivePage);
$("#menuToggle").addEventListener("click",()=>{
  const isOpen = desktopSidebarQuery.matches
    ? !$(".app-shell").classList.contains("sidebar-collapsed")
    : $("#sidebar").classList.contains("open");
  setSidebarOpen(!isOpen);
});
setSidebarOpen(desktopSidebarQuery.matches);
desktopSidebarQuery.addEventListener("change", event => setSidebarOpen(event.matches));
document.addEventListener("click",event=>{
  const sidebar = $("#sidebar");
  const menuToggle = $("#menuToggle");
  if (sidebar.contains(event.target) || menuToggle.contains(event.target)) return;
  const isOpen = desktopSidebarQuery.matches
    ? !$(".app-shell").classList.contains("sidebar-collapsed")
    : sidebar.classList.contains("open");
  if (isOpen) closeSidebar();
});
const headerSearch = $("#headerSearch");
const siteSearch = $("#siteSearch");
const siteSearchInput = $("#siteSearchInput");
const siteSearchResults = $("#siteSearchResults");
const siteSearchHint = $("#siteSearchHint");
const searchDestinations = [];
const seenSearchHrefs = new Set();
$$('#sidebar a[data-page], .horizontal-nav a[data-page]').forEach(link => {
  const href = link.getAttribute("href");
  const linkLabel = link.textContent.replace(/\s+/g," ").trim();
  const parentLabel = link.classList.contains("sub-nav-link")
    ? link.closest(".nav-group")?.querySelector(".nav-link[data-page]")?.textContent.replace(/\s+/g," ").trim()
    : "";
  const label = parentLabel ? `${parentLabel} · ${linkLabel}` : linkLabel;
  if (!href || seenSearchHrefs.has(href) || !label) return;
  seenSearchHrefs.add(href);
  searchDestinations.push({ href, label, normalized: normalize(label) });
});
function closeSiteSearch(restoreFocus=false) {
  siteSearch.hidden = true;
  siteSearchInput.value = "";
  siteSearchInput.setAttribute("aria-expanded","false");
  siteSearchResults.replaceChildren();
  siteSearchResults.hidden = true;
  siteSearchHint.textContent = "Escribe para buscar una sección.";
  headerSearch.setAttribute("aria-expanded","false");
  if (restoreFocus) headerSearch.focus();
}
function openSiteSearch() {
  siteSearch.hidden = false;
  headerSearch.setAttribute("aria-expanded","true");
  siteSearchInput.focus();
}
function updateSiteSearchResults() {
  const query = normalize(siteSearchInput.value);
  siteSearchResults.replaceChildren();
  if (!query) {
    siteSearchResults.hidden = true;
    siteSearchInput.setAttribute("aria-expanded","false");
    siteSearchHint.textContent = "Escribe para buscar una sección.";
    return;
  }
  const queryWords = query.split(" ");
  const matches = searchDestinations.filter(item => {
    const destinationWords = item.normalized.split(" ");
    return item.normalized.includes(query)
      || queryWords.every(word => destinationWords.some(destinationWord => destinationWord.startsWith(word)));
  }).slice(0,8);
  siteSearchResults.hidden = false;
  siteSearchInput.setAttribute("aria-expanded","true");
  if (!matches.length) {
    const emptyResult = document.createElement("p");
    emptyResult.className = "site-search-empty";
    emptyResult.textContent = "No se encontraron secciones.";
    siteSearchResults.append(emptyResult);
    siteSearchHint.textContent = "Prueba con otro término.";
    return;
  }
  matches.forEach(item => {
    const result = document.createElement("button");
    result.type = "button";
    result.className = "site-search-result";
    result.setAttribute("role","option");
    result.dataset.searchHref = item.href;
    result.textContent = item.label;
    siteSearchResults.append(result);
  });
  siteSearchHint.textContent = "Selecciona una sección o presiona Enter para abrir la primera.";
}
function navigateToSearchResult(href) {
  closeSiteSearch();
  if (location.hash === href) setActivePage();
  else location.hash = href;
}
headerSearch.addEventListener("click",()=>{
  if (siteSearch.hidden) openSiteSearch();
  else closeSiteSearch(true);
});
siteSearchInput.addEventListener("input",updateSiteSearchResults);
siteSearch.addEventListener("submit",event=>{
  event.preventDefault();
  const firstResult = siteSearchResults.querySelector("[data-search-href]");
  if (firstResult) navigateToSearchResult(firstResult.dataset.searchHref);
});
siteSearchResults.addEventListener("click",event=>{
  const result = event.target.closest("[data-search-href]");
  if (result) navigateToSearchResult(result.dataset.searchHref);
});
siteSearchInput.addEventListener("keydown",event=>{
  if (event.key === "Escape") {
    event.preventDefault();
    closeSiteSearch(true);
  }
});
document.addEventListener("click",event=>{
  if (!siteSearch.hidden && !siteSearch.contains(event.target) && !headerSearch.contains(event.target)) {
    closeSiteSearch();
  }
});
const slides=$$(".carousel-slide"),dots=$("#carouselDots");
let slideIndex=0,slideTimer;
function showSlide(index){
  slideIndex=(index+slides.length)%slides.length;
  slides.forEach((slide,i)=>slide.classList.toggle("active",i===slideIndex));
  dots.querySelectorAll("button").forEach((dot,i)=>{dot.classList.toggle("active",i===slideIndex);dot.setAttribute("aria-pressed",String(i===slideIndex));});
}
slides.forEach((_,i)=>{const dot=document.createElement("button");dot.type="button";dot.setAttribute("aria-label",`Ver destacado ${i+1}`);dot.addEventListener("click",()=>{showSlide(i);restartSlideTimer();});dots.append(dot);});
function restartSlideTimer(){clearInterval(slideTimer);slideTimer=setInterval(()=>showSlide(slideIndex+1),6500);}
$("#prevSlide").addEventListener("click",()=>{showSlide(slideIndex-1);restartSlideTimer();});
$("#nextSlide").addEventListener("click",()=>{showSlide(slideIndex+1);restartSlideTimer();});
showSlide(0);restartSlideTimer();
document.addEventListener("keydown",e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){
    e.preventDefault();
    if (siteSearch.hidden) openSiteSearch();
    else siteSearchInput.focus();
  }
});
$("#plantelSearch").addEventListener("input",loadPlanteles);
$("#plantelType").addEventListener("change",loadPlanteles);
$("#schoolSearch").addEventListener("input",renderSchools);
$("#schoolType").addEventListener("change",renderSchools);
$("#careerSearch").addEventListener("input",filterPrograms);
$("#careerPlantel").addEventListener("change",filterPrograms);
$("#careerModality").addEventListener("change",filterPrograms);
$$(".topic-chip").forEach(btn=>btn.addEventListener("click",()=>{$("#careerSearch").value=btn.dataset.query;filterPrograms();}));
$$('[data-offer-tab]').forEach(tab=>tab.addEventListener("click",()=>setOfferTab(tab.dataset.offerTab)));
$(".offer-switcher").addEventListener("keydown",e=>{
  if (!["ArrowLeft","ArrowRight","Home","End"].includes(e.key)) return;
  e.preventDefault();
  const target=e.key==="Home"||e.key==="ArrowLeft"?"schools":"careers";
  setOfferTab(target);
  $(`[data-offer-tab="${target}"]`).focus();
});
document.addEventListener("click",e=>{
  const modalBtn=e.target.closest("[data-modal]");
  if(modalBtn) openModal(modalBtn.dataset.modal);
  const plantelBtn=e.target.closest("[data-plantel]");
  if(plantelBtn) {
    const p=state.planteles.find(x=>x.id===Number(plantelBtn.dataset.plantel));
    if(p) { $("#toast").textContent=`${p.nombre} · ${p.municipio}`; $("#toast").classList.add("show"); setTimeout(()=>$("#toast").classList.remove("show"),2500); }
  }
  const marker=e.target.closest("[data-map-plantel]");
  if(marker) selectPlantel(marker.dataset.mapPlantel);
  const school=e.target.closest("[data-school]");
  if(school) selectSchool(school.dataset.school);
  const schoolCareers=e.target.closest("[data-show-careers]");
  if(schoolCareers) showSchoolCareers(schoolCareers.dataset.showCareers);
  const openSchool=e.target.closest("[data-open-school]");
  if(openSchool) {
    setOfferTab("schools");
    selectSchool(openSchool.dataset.openSchool);
    $("#schoolsPanel").scrollIntoView({behavior:"smooth",block:"start"});
    return;
  }
  const careerCard=e.target.closest(".career-card-clickable");
  if(careerCard) {
    const list = careerCard.querySelector(".career-schools-list");
    if(list) {
      const willOpen = list.hidden;
      $$(".career-card-clickable.selected").forEach(card => {
        if (card !== careerCard) {
          card.classList.remove("selected");
          card.setAttribute("aria-expanded", "false");
          const otherList = card.querySelector(".career-schools-list");
          if (otherList) otherList.hidden = true;
        }
      });
      list.hidden = !willOpen;
      careerCard.classList.toggle("selected", willOpen);
      careerCard.setAttribute("aria-expanded", String(willOpen));
    }
  }
});
function selectPlantel(id) {
  const plantel = state.planteles.find(p => p.id === Number(id));
  const infoBox = $("#mapSelectedInfo");
  if (plantel && infoBox) {
    infoBox.hidden = false;
    infoBox.innerHTML = `<div><strong>${escapeHTML(plantel.nombre)}</strong><span>${escapeHTML(plantel.municipio)} · ${escapeHTML(plantel.tipo)}</span></div>${plantel.sitio ? `<a class="plantel-site-link" href="${escapeHTML(plantel.sitio)}" target="_blank" rel="noopener">Sitio oficial ↗</a>` : ""}`;
  }
  const row = $(`[data-plantel-row="${CSS.escape(String(id))}"]`);
  if (!row) return;
  $$(".plantel-item.selected").forEach(item => item.classList.remove("selected"));
  row.classList.add("selected");
  if (row.offsetParent !== null) row.scrollIntoView({behavior:"smooth",block:"nearest"});
}
$("#plantelMapMarkers").addEventListener("keydown", e => {
  if ((e.key === "Enter" || e.key === " ") && e.target.closest("[data-map-plantel]")) {
    e.preventDefault();
    selectPlantel(e.target.closest("[data-map-plantel]").dataset.mapPlantel);
  }
});
$("#modalClose").addEventListener("click",closeModal);
$("#modal").addEventListener("click",e=>{if(e.target.id==="modal")closeModal();});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModal();});

async function init() {
  setActivePage();
  try {
    const [planteles, programas] = await Promise.all([getJSON("/api/planteles"), getJSON("/api/oferta")]);
    state.planteles = planteles;
    state.programas = programas;
    renderPlanteles(state.planteles);
    renderSchools();
    $("#careerPlantel").innerHTML = `<option value="">Todas las escuelas</option>` + state.planteles.map(school=>`<option value="${school.id}">${escapeHTML(school.nombre)}</option>`).join("");
    const modalities = [...new Set(state.programas.map(program=>program.modalidad).filter(Boolean))];
    const missingModalities = state.programas.some(program=>!program.modalidad);
    $("#careerModality").innerHTML = `<option value="">Todas las modalidades</option>` + modalities.map(item=>`<option value="${escapeHTML(normalize(item))}">${escapeHTML(item)}</option>`).join("") + (missingModalities?`<option value="__unreported__">Sin modalidad reportada</option>`:"");
    filterPrograms();
  } catch(e) {
    $("#plantelList").innerHTML=`<div class="empty-state">No se pudo conectar con el servidor.</div>`;
    $("#schoolList").innerHTML=`<div class="empty-state">No se pudo cargar la lista de escuelas.</div>`;
    $("#careerList").innerHTML=`<div class="empty-state">No se pudo cargar el catálogo de carreras.</div>`;
  }
}
init();

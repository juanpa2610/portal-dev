(() => {
  const container = $("#page-transparencia");
  if (!container) return;

  const tree = container.querySelector("#transparencyOrganizationTree");
  const errorMessage = container.querySelector("#transparencyDirectoryError");
  const normalize = window.PortalDET.utils.normalize;
  const rootTitles = [
    "Secretaría de Educación de Veracruz",
    "Subsecretaría de Educación Básica",
    "Subsecretaría de Educación Media Superior y Superior",
    "Subsecretaría de Desarrollo Educativo",
    "Oficialía Mayor",
    "Unidad de Planeación, Evaluación y Control Educativo",
    "Coordinación de Delegaciones Regionales"
  ];
  const rootTitleSet = new Set(rootTitles.map(normalize));
  const branchPrefixes = [
    "direccion ",
    "coordinacion ",
    "subdireccion ",
    "unidad ",
    "consejo ",
    "instituto ",
    "universidad ",
    "delegaciones regionales"
  ];
  const boldLeafTitles = new Set([
    normalize("Departamento de Apoyo a la Gestión Administrativa"),
    normalize("Departamento de Seguimiento de Auditorías, Evaluación y Control")
  ]);

  function makeList(entries) {
    const list = document.createElement("ul");
    entries.forEach(entry => {
      const item = document.createElement("li");
      if (entry.children) {
        const title = document.createElement("strong");
        title.textContent = entry.title;
        item.append(title);
        if (entry.children.length) item.append(makeList(entry.children));
      } else if (boldLeafTitles.has(normalize(entry.title))) {
        const title = document.createElement("strong");
        title.textContent = entry.title;
        item.append(title);
      } else {
        item.textContent = entry.title;
      }
      list.append(item);
    });
    return list;
  }

  function groupOrganizations(names) {
    const roots = [];
    let currentRoot = null;
    let currentLevelOne = null;
    let currentLevelTwo = null;
    let university = null;

    names.forEach(name => {
      const normalized = normalize(name);
      if (rootTitleSet.has(normalized)) {
        currentRoot = { title: name, entries: [] };
        roots.push(currentRoot);
        currentLevelOne = null;
        currentLevelTwo = null;
        university = null;
        return;
      }
      if (!currentRoot) throw new Error("El directorio no comienza con una dependencia principal.");

      if (normalized.startsWith("subdireccion ")) {
        const branch = { title: name, children: [] };
        if (currentLevelOne) currentLevelOne.children.push(branch);
        else currentRoot.entries.push(branch);
        currentLevelTwo = branch;
        return;
      }

      const isBranch = branchPrefixes.some(prefix => normalized.startsWith(prefix));
      if (isBranch) {
        const branch = { title: name, children: [] };
        if (university && normalized.startsWith("direccion ")) {
          university.children.push(branch);
          currentLevelTwo = branch;
        } else {
          currentRoot.entries.push(branch);
          currentLevelOne = branch;
          currentLevelTwo = null;
          university = normalized.startsWith("universidad ") ? branch : null;
        }
        return;
      }

      const leaf = { title: name };
      if (currentLevelTwo) currentLevelTwo.children.push(leaf);
      else if (currentLevelOne) currentLevelOne.children.push(leaf);
      else currentRoot.entries.push(leaf);
    });

    if (roots.length !== rootTitles.length) throw new Error("No se pudieron reconocer todas las dependencias principales.");
    return roots;
  }

  function renderOrganizations(names) {
    const fragment = document.createDocumentFragment();
    groupOrganizations(names).forEach(root => {
      const section = document.createElement("section");
      section.className = "transparency-org-section";
      const heading = document.createElement("h3");
      heading.textContent = root.title;
      section.append(heading, makeList(root.entries));
      fragment.append(section);
    });
    tree.replaceChildren(fragment);
  }

  async function loadHierarchy() {
    const response = await fetch("/static/data/transparencia-proactiva.json");
    if (!response.ok) throw new Error(`Error HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data.organizaciones) || !data.organizaciones.every(name => typeof name === "string")) {
      throw new Error("El directorio no tiene el formato esperado.");
    }
    renderOrganizations(data.organizaciones);
  }

  const loadingMessage = document.createElement("p");
  loadingMessage.textContent = "Cargando información...";
  tree.append(loadingMessage);
  loadHierarchy().catch(error => {
    console.error("No se pudo cargar el texto de Transparencia Proactiva.", error);
    tree.replaceChildren();
    errorMessage.hidden = false;
  });
})();

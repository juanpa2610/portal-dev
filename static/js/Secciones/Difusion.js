(() => {
  const container = $("#page-difusion");
  if (!container) return;
  let activeFilter = "todas";

  function updatePosts() {
    const match = location.hash.match(/^#difusion\/publicacion\/([a-z0-9-]+)$/);
    const selectedId = match ? match[1] : null;
    const pdfView = location.hash === "#difusion/documento/anexo-cedulas";
    container.dataset.view = selectedId ? "publication-detail" : pdfView ? "pdf-detail" : "all";
    if (selectedId || pdfView) window.scrollTo({ top: 0, behavior: "smooth" });
    container.querySelectorAll(".diffusion-filter").forEach(button => {
      const active = button.dataset.filter === activeFilter;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    container.querySelectorAll(".diffusion-post").forEach(post => {
      const selected = selectedId !== null && post.dataset.postId === selectedId;
      post.hidden = selectedId
        ? !selected
        : activeFilter !== "todas" && post.dataset.category !== activeFilter;
      post.classList.toggle("detail-active", selected);
    });
  }

  function setFilter(category) {
    activeFilter = category;
    updatePosts();
  }

  container.addEventListener("click", event => {
    const back = event.target.closest(".diffusion-back, .diffusion-pdf-back");
    if (back) {
      location.hash = "#difusion/eventos-noticias";
      return;
    }
    const filter = event.target.closest(".diffusion-filter");
    if (filter) {
      setFilter(filter.dataset.filter);
      return;
    }
    if (event.target.closest("a, button, iframe")) return;
    const post = event.target.closest(".diffusion-post");
    if (post) location.hash = `#difusion/publicacion/${post.dataset.postId}`;
  });

  container.addEventListener("keydown", event => {
    const post = event.target.closest(".diffusion-post");
    if (!post || event.target !== post || !["Enter", " "].includes(event.key)) return;
    event.preventDefault();
    location.hash = `#difusion/publicacion/${post.dataset.postId}`;
  });

  window.addEventListener("hashchange", updatePosts);
  updatePosts();
  window.PortalDET.difusion = { setFilter };
})();
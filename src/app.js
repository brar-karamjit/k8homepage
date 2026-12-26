(function () {
  'use strict';

  /* ---- Theme Toggle ---- */
  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try {
        localStorage.setItem('k8home-theme', next);
      } catch (e) {}
    });
  }

  /* ---- Hero Visual / Terminal Switcher ---- */
  const showcaseTabs = Array.from(document.querySelectorAll('.showcase-tab'));
  const paneVisual = document.getElementById('pane-visual');
  const paneTerminal = document.getElementById('pane-terminal');

  showcaseTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const view = tab.getAttribute('data-view');
      showcaseTabs.forEach((t) => {
        const isActive = t === tab;
        t.classList.toggle('active', isActive);
        t.setAttribute('aria-selected', String(isActive));
      });
      if (paneVisual) paneVisual.hidden = view !== 'visual';
      if (paneTerminal) paneTerminal.hidden = view !== 'terminal';
    });
  });

  /* ---- Copy Command Button ---- */
  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.getAttribute('data-copy');
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        const original = btn.textContent;
        btn.textContent = 'Copied!';
        setTimeout(() => {
          btn.textContent = original;
        }, 1600);
      } catch (e) {
        btn.textContent = 'Unavailable';
        setTimeout(() => {
          btn.textContent = 'Copy';
        }, 1600);
      }
    });
  });

  /* ---- Launchpad Filtering & Search ---- */
  const searchInput = document.getElementById('service-search');
  const filterTabs = Array.from(document.querySelectorAll('.filter-tabs .tab'));
  const cards = Array.from(document.querySelectorAll('#service-grid .service-card'));
  const emptyState = document.getElementById('empty-state');
  let activeCategory = 'all';

  function applyFilters() {
    const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
    let visibleCount = 0;

    cards.forEach((card) => {
      const cat = card.getAttribute('data-category') || '';
      const keywords = (card.getAttribute('data-keywords') || '') + ' ' + card.textContent.toLowerCase();
      const matchesCat = activeCategory === 'all' || cat === activeCategory;
      const matchesQuery = !query || keywords.includes(query);
      const show = matchesCat && matchesQuery;
      card.hidden = !show;
      if (show) visibleCount += 1;
    });

    if (emptyState) {
      emptyState.hidden = visibleCount > 0;
    }
  }

  filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activeCategory = tab.getAttribute('data-filter') || 'all';
      filterTabs.forEach((t) => {
        const isActive = t === tab;
        t.classList.toggle('active', isActive);
        t.setAttribute('aria-selected', String(isActive));
      });
      applyFilters();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', applyFilters);
  }

  /* Keyboard shortcuts: '/' focuses search, 'Escape' clears search */
  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable);

    if (e.key === '/' && !typing && searchInput) {
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
    } else if (e.key === 'Escape' && document.activeElement === searchInput) {
      searchInput.value = '';
      applyFilters();
      searchInput.blur();
    }
  });

  /* ---- Interactive Topology Inspector ---- */
  const TOPOLOGY_DATA = {
    edge: {
      tag: 'Edge & Ingress',
      chipClass: 'chip-cyan',
      id: 'layer/edge',
      title: 'Namecheap DNS, OCI LB & NGINX Ingress',
      desc: "External traffic resolves via Namecheap DNS into an Oracle Cloud public load balancer targeting pinned NGINX Ingress NodePorts. cert-manager automatically provisions and renews Let's Encrypt TLS certificates for every *.karamjitbrar.com host.",
      details: [
        ['DNS Provider', 'Namecheap (*.karamjitbrar.com)'],
        ['Load Balancer', 'OCI Flexible LB (HTTP/HTTPS)'],
        ['Ingress Controller', 'ingress-nginx on workload=platform'],
        ['Certificates', 'cert-manager + letsencrypt-prod']
      ]
    },
    master: {
      tag: 'Control Plane',
      chipClass: 'chip-cyan',
      id: 'node/master',
      title: 'master — k3s Control Plane',
      desc: 'Runs the Kubernetes API server, scheduler, controller manager, and datastore on Oracle Cloud Fault Domain 1. Bootstrapped automatically at first boot via Terraform cloud-init.',
      details: [
        ['Shape', 'VM.Standard.A1.Flex (ARM64)'],
        ['Resources', '1 OCPU · 6 GB RAM · 50 GB Boot'],
        ['Fault Domain', 'CA-TORONTO-1-AD-1 / FD-1'],
        ['Role', 'k3s server (Traefik disabled)']
      ]
    },
    worker1: {
      tag: 'Platform Worker',
      chipClass: 'chip-cyan',
      id: 'node/worker1',
      title: 'worker1 — Platform & Observability',
      desc: 'Dedicated to cluster infrastructure and operations via node affinity (workload=platform). Hosts ingress-nginx, Argo CD, kube-prometheus-stack, Grafana, Istio control plane, Kiali, and External Secrets.',
      details: [
        ['Shape', 'VM.Standard.A1.Flex (ARM64)'],
        ['Resources', '2 OCPUs · 10 GB RAM · 75 GB Boot'],
        ['Fault Domain', 'CA-TORONTO-1-AD-1 / FD-2'],
        ['Label', 'workload=platform']
      ]
    },
    worker2: {
      tag: 'Application Worker',
      chipClass: 'chip-emerald',
      id: 'node/worker2',
      title: 'worker2 — Application Workloads',
      desc: 'Dedicated to user-facing apps and microservices via preferred node affinity (workload=apps). Runs k8homepage (home), Moment in Motion (momo), and the Weather microservice (weather).',
      details: [
        ['Shape', 'VM.Standard.A1.Flex (ARM64)'],
        ['Resources', '1 OCPU · 8 GB RAM · 75 GB Boot'],
        ['Fault Domain', 'CA-TORONTO-1-AD-1 / FD-3'],
        ['Label', 'workload=apps']
      ]
    },
    external: {
      tag: 'External Systems',
      chipClass: 'chip-amber',
      id: 'layer/external',
      title: 'GitHub (GHCR + Git) & Bitwarden',
      desc: 'Source repositories trigger GitHub Actions to publish multi-arch containers to GHCR. Argo CD watches devops_tools for manifest changes while External Secrets Operator syncs runtime credentials from Bitwarden.',
      details: [
        ['Container Registry', 'ghcr.io/brar-karamjit/*'],
        ['GitOps Repo', 'brar-karamjit/devops_tools'],
        ['IaC Repo', 'brar-karamjit/oracle-infra'],
        ['Secret Store', 'Bitwarden Secrets Manager (ESO)']
      ]
    }
  };

  const topoButtons = Array.from(document.querySelectorAll('[data-node]'));
  const elTag = document.getElementById('inspector-tag');
  const elId = document.getElementById('inspector-id');
  const elTitle = document.getElementById('inspector-title');
  const elDesc = document.getElementById('inspector-desc');
  const elList = document.getElementById('inspector-list');

  function selectTopologyNode(key) {
    const info = TOPOLOGY_DATA[key];
    if (!info) return;

    topoButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-node') === key);
    });

    if (elTag) {
      elTag.textContent = info.tag;
      elTag.className = 'chip ' + info.chipClass;
    }
    if (elId) elId.textContent = info.id;
    if (elTitle) elTitle.textContent = info.title;
    if (elDesc) elDesc.textContent = info.desc;
    if (elList) {
      elList.innerHTML = '';
      info.details.forEach(([label, value]) => {
        const li = document.createElement('li');
        const span = document.createElement('span');
        span.textContent = label;
        const strong = document.createElement('strong');
        strong.textContent = value;
        li.appendChild(span);
        li.appendChild(strong);
        elList.appendChild(li);
      });
    }
  }

  topoButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectTopologyNode(btn.getAttribute('data-node'));
    });
  });

  /* ---- Diagram Lightboxes ---- */
  document.querySelectorAll('[data-lightbox-open]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dialog = document.getElementById(btn.getAttribute('data-lightbox-open'));
      if (dialog && typeof dialog.showModal === 'function') {
        dialog.showModal();
      }
    });
  });

  document.querySelectorAll('[data-lightbox-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dialog = document.getElementById(btn.getAttribute('data-lightbox-close'));
      if (dialog && typeof dialog.close === 'function') {
        dialog.close();
      }
    });
  });

  document.querySelectorAll('.lightbox-dialog').forEach((dialog) => {
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
  });
})();

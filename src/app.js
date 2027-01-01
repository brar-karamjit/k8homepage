(function () {
  'use strict';

  const announcer = document.getElementById('live-announcer');

  function announce(message) {
    if (!announcer) return;
    announcer.textContent = '';
    window.requestAnimationFrame(() => {
      announcer.textContent = message;
    });
  }

  function updateUrlParam(key, value) {
    try {
      const url = new URL(window.location.href);
      if (value) {
        url.searchParams.set(key, value);
      } else {
        url.searchParams.delete(key);
      }
      window.history.replaceState(null, '', url.toString());
    } catch (e) {
      // Ignore under restricted protocols (e.g., file://)
    }
  }

  function getUrlParam(key) {
    try {
      return new URLSearchParams(window.location.search).get(key) || '';
    } catch (e) {
      return '';
    }
  }

  /* ---- Theme Toggle & Meta Sync ---- */
  function initTheme() {
    const themeBtn = document.getElementById('theme-toggle');
    const metaTheme = document.getElementById('meta-theme-color');

    function syncThemeUi(theme) {
      const nextLabel = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
      if (themeBtn) {
        themeBtn.setAttribute('aria-label', nextLabel);
        themeBtn.setAttribute('title', nextLabel);
      }
      if (metaTheme) {
        metaTheme.setAttribute('content', theme === 'light' ? '#f7f6f2' : '#0b0b0d');
      }
    }

    syncThemeUi(document.documentElement.getAttribute('data-theme') || 'dark');

    if (!themeBtn) return;
    themeBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      syncThemeUi(next);
      announce('Switched to ' + next + ' theme');
      try {
        localStorage.setItem('k8home-theme', next);
      } catch (e) {}
    });
  }

  /* ---- Mobile Navigation Drawer ---- */
  function initMobileNav() {
    const toggle = document.getElementById('menu-toggle');
    const drawer = document.getElementById('mobile-nav');
    if (!toggle || !drawer) return;

    function setOpen(open, restoreFocus) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
      drawer.hidden = !open;
      if (!open && restoreFocus) {
        toggle.focus();
      }
    }

    toggle.addEventListener('click', () => {
      const isOpen = toggle.getAttribute('aria-expanded') === 'true';
      setOpen(!isOpen, false);
    });

    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setOpen(false, false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false, true);
      }
    });

    document.addEventListener('click', (e) => {
      if (toggle.getAttribute('aria-expanded') !== 'true') return;
      const header = toggle.closest('.topbar');
      if (header && !header.contains(e.target)) {
        setOpen(false, false);
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 768 && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false, false);
      }
    });
  }

  /* ---- Scroll-Spy Active Navigation ---- */
  function initScrollSpy() {
    const sections = Array.from(document.querySelectorAll('main section[id]'));
    const navLinks = Array.from(document.querySelectorAll('.nav a[href^="#"], .mobile-nav a[href^="#"]'));
    if (!sections.length || !navLinks.length || typeof IntersectionObserver !== 'function') return;

    function setActiveSection(id) {
      navLinks.forEach((link) => {
        if (link.getAttribute('href') === '#' + id) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-20% 0px -65% 0px', threshold: [0.1, 0.4] }
    );

    sections.forEach((sec) => observer.observe(sec));
  }

  /* ---- Hero Visual / Terminal WAI-ARIA Tabs ---- */
  function initShowcaseTabs() {
    const tabs = Array.from(document.querySelectorAll('.showcase-tab'));
    const panels = {
      visual: document.getElementById('panel-visual'),
      terminal: document.getElementById('panel-terminal')
    };
    if (!tabs.length) return;

    function activateTab(tab, moveFocus) {
      const view = tab.getAttribute('data-view');
      tabs.forEach((t) => {
        const isActive = t === tab;
        t.classList.toggle('active', isActive);
        t.setAttribute('aria-selected', String(isActive));
        t.setAttribute('tabindex', isActive ? '0' : '-1');
      });
      Object.entries(panels).forEach(([key, panel]) => {
        if (panel) panel.hidden = key !== view;
      });
      if (moveFocus) tab.focus();
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activateTab(tab, false));
      tab.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          activateTab(tabs[(index + 1) % tabs.length], true);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          activateTab(tabs[(index - 1 + tabs.length) % tabs.length], true);
        } else if (e.key === 'Home') {
          e.preventDefault();
          activateTab(tabs[0], true);
        } else if (e.key === 'End') {
          e.preventDefault();
          activateTab(tabs[tabs.length - 1], true);
        }
      });
    });
  }

  /* ---- Copy-to-Clipboard Controls ---- */
  function initCopyButtons() {
    document.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.dataset.originalText = btn.textContent.trim();

      btn.addEventListener('click', async () => {
        const text = btn.getAttribute('data-copy');
        const label = btn.getAttribute('data-copy-label') || 'Text';
        if (!text) return;

        const targetSpan = btn.querySelector('span') || btn;
        const original = btn.dataset.originalText;
        clearTimeout(btn._copyTimer);

        try {
          await navigator.clipboard.writeText(text);
          targetSpan.textContent = 'Copied!';
          announce(label + ' copied to clipboard');
        } catch (e) {
          targetSpan.textContent = 'Copy unavailable';
          announce('Clipboard access unavailable');
        }

        btn._copyTimer = setTimeout(() => {
          targetSpan.textContent = original;
        }, 1600);
      });
    });
  }

  /* ---- Launchpad Filtering, Search & URL State ---- */
  function initLaunchpad() {
    const searchInput = document.getElementById('service-search');
    const searchClear = document.getElementById('search-clear');
    const searchKbd = document.getElementById('search-kbd');
    const filterButtons = Array.from(document.querySelectorAll('.filter-group .filter-btn'));
    const cards = Array.from(document.querySelectorAll('#service-grid .service-card'));
    const countEl = document.getElementById('launchpad-count');
    const emptyState = document.getElementById('empty-state');
    const emptyMsg = document.getElementById('empty-state-msg');
    const resetBtn = document.getElementById('reset-filters');

    const validCategories = new Set(filterButtons.map((b) => b.getAttribute('data-filter')));
    const initialCat = getUrlParam('category');
    let activeCategory = validCategories.has(initialCat) ? initialCat : 'all';

    if (searchInput) {
      searchInput.value = getUrlParam('q');
    }

    function syncFilterButtons() {
      filterButtons.forEach((btn) => {
        const isActive = btn.getAttribute('data-filter') === activeCategory;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', String(isActive));
      });
    }

    function applyFilters(syncUrl) {
      const query = (searchInput ? searchInput.value : '').trim();
      const queryLower = query.toLowerCase();
      let visibleCount = 0;

      cards.forEach((card) => {
        const cat = card.getAttribute('data-category') || '';
        const searchable =
          (card.getAttribute('data-keywords') || '') + ' ' + card.textContent.toLowerCase();
        const matchesCat = activeCategory === 'all' || cat === activeCategory;
        const matchesQuery = !queryLower || searchable.includes(queryLower);
        const show = matchesCat && matchesQuery;
        card.hidden = !show;
        if (show) visibleCount += 1;
      });

      if (searchClear) searchClear.hidden = !query;
      if (searchKbd) searchKbd.hidden = Boolean(query);

      if (countEl) {
        countEl.textContent =
          'Showing ' + visibleCount + ' of ' + cards.length + (cards.length === 1 ? ' entry' : ' entries');
      }

      if (emptyState) {
        emptyState.hidden = visibleCount > 0;
        if (visibleCount === 0 && emptyMsg) {
          const scope = activeCategory === 'all' ? 'all categories' : activeCategory + 's';
          emptyMsg.textContent = query
            ? 'No entries in ' + scope + ' match "' + query + '".'
            : 'No entries found in ' + scope + '.';
        }
      }

      if (syncUrl) {
        updateUrlParam('category', activeCategory === 'all' ? '' : activeCategory);
        updateUrlParam('q', query);
      }
    }

    function resetFilters() {
      activeCategory = 'all';
      if (searchInput) searchInput.value = '';
      syncFilterButtons();
      applyFilters(true);
      announce('Filters reset. Showing all ' + cards.length + ' entries.');
      if (searchInput) searchInput.focus();
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.getAttribute('data-filter') || 'all';
        syncFilterButtons();
        applyFilters(true);
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', () => applyFilters(true));
    }

    if (searchClear) {
      searchClear.addEventListener('click', () => {
        if (!searchInput) return;
        searchInput.value = '';
        applyFilters(true);
        searchInput.focus();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', resetFilters);
    }

    document.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) || '';
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable);

      if (e.key === '/' && !typing && searchInput) {
        e.preventDefault();
        searchInput.focus();
        searchInput.select();
      } else if (e.key === 'Escape' && document.activeElement === searchInput) {
        searchInput.value = '';
        applyFilters(true);
        searchInput.blur();
      }
    });

    syncFilterButtons();
    applyFilters(false);
  }

  /* ---- Interactive Topology Inspector ---- */
  function initTopology() {
    const TOPOLOGY_DATA = {
      edge: {
        tag: 'Edge & Ingress',
        chipClass: 'chip-primary',
        id: 'layer/edge',
        title: 'Cloudflare DNS, OCI Flexible LB & NGINX Ingress',
        desc: "External traffic resolves via Cloudflare DNS (with NS delegation from Namecheap) into an Oracle Cloud public Flexible Load Balancer targeting pinned NGINX Ingress NodePorts. cert-manager automatically provisions and renews Let's Encrypt TLS certificates for every *.karamjitbrar.com host.",
        details: [
          ['DNS Provider', 'Cloudflare DNS (delegated from Namecheap)'],
          ['Load Balancer', 'OCI Flexible LB (HTTP/HTTPS)'],
          ['Ingress Controller', 'ingress-nginx on workload=platform'],
          ['Certificates', 'cert-manager + letsencrypt-prod']
        ]
      },
      master: {
        tag: 'Control Plane',
        chipClass: 'chip-primary',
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
        chipClass: 'chip-primary',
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
        chipClass: 'chip-success',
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
        chipClass: 'chip-warning',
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

    const buttons = Array.from(document.querySelectorAll('[data-node]'));
    const elTag = document.getElementById('inspector-tag');
    const elId = document.getElementById('inspector-id');
    const elTitle = document.getElementById('inspector-title');
    const elDesc = document.getElementById('inspector-desc');
    const elList = document.getElementById('inspector-list');
    if (!buttons.length) return;

    function selectNode(key, syncUrl) {
      const info = TOPOLOGY_DATA[key];
      if (!info) return;

      buttons.forEach((btn) => {
        const isSelected = btn.getAttribute('data-node') === key;
        btn.classList.toggle('active', isSelected);
        btn.setAttribute('aria-pressed', String(isSelected));
        const stateLabel = btn.querySelector('.topo-state');
        if (stateLabel) {
          stateLabel.textContent = isSelected ? 'Selected' : 'Inspect';
        }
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
          const row = document.createElement('div');
          row.className = 'inspector-row';
          const dt = document.createElement('dt');
          dt.textContent = label;
          const dd = document.createElement('dd');
          dd.textContent = value;
          row.appendChild(dt);
          row.appendChild(dd);
          elList.appendChild(row);
        });
      }

      if (syncUrl) {
        updateUrlParam('node', key === 'edge' ? '' : key);
      }
    }

    buttons.forEach((btn, index) => {
      btn.addEventListener('click', () => selectNode(btn.getAttribute('data-node'), true));
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          const next = buttons[(index + 1) % buttons.length];
          selectNode(next.getAttribute('data-node'), true);
          next.focus();
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          const prev = buttons[(index - 1 + buttons.length) % buttons.length];
          selectNode(prev.getAttribute('data-node'), true);
          prev.focus();
        }
      });
    });

    const initialNode = getUrlParam('node');
    if (initialNode && TOPOLOGY_DATA[initialNode]) {
      selectNode(initialNode, false);
    }
  }

  /* ---- Accessible Modal Lightboxes ---- */
  function initLightboxes() {
    const openers = new Map();

    document.querySelectorAll('[data-lightbox-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-lightbox-open');
        const dialog = document.getElementById(id);
        if (!dialog || typeof dialog.showModal !== 'function') return;

        openers.set(id, btn);
        dialog.showModal();
        const closeBtn = dialog.querySelector('[data-lightbox-close]');
        if (closeBtn) closeBtn.focus();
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

      dialog.addEventListener('close', () => {
        const opener = openers.get(dialog.id);
        if (opener && typeof opener.focus === 'function') {
          opener.focus();
        }
      });
    });
  }

  initTheme();
  initMobileNav();
  initScrollSpy();
  initShowcaseTabs();
  initCopyButtons();
  initLaunchpad();
  initTopology();
  initLightboxes();
})();

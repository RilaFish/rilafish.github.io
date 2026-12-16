(function () {
  "use strict";

  const SERVERS = [
    {
      id: "us-federal-contracts-grants-mcp",
      actor: "rilafish/us-federal-contracts-grants-mcp",
      repo: "RilaFish/us-federal-contracts-grants-mcp",
      key: "rilafish-govcon",
      name: "US Federal Contracts & Grants",
      price: "$0.0025 / opportunity",
    },
    {
      id: "apple-podcasts-leads-mcp",
      actor: "rilafish/apple-podcasts-leads-mcp",
      repo: "RilaFish/apple-podcasts-leads-mcp",
      key: "rilafish-podcasts",
      name: "Apple Podcasts Leads & Emails",
      price: "$0.004 / lead",
    },
    {
      id: "uk-companies-house-leads-mcp",
      actor: "rilafish/uk-companies-house-leads-mcp",
      repo: "RilaFish/uk-companies-house-leads-mcp",
      key: "rilafish-uk-kyb",
      name: "UK Companies House KYB",
      price: "$0.003 / company",
    },
    {
      id: "shopify-app-store-leads-mcp",
      actor: "rilafish/shopify-app-store-leads-mcp",
      repo: "RilaFish/shopify-app-store-leads-mcp",
      key: "rilafish-shopify-apps",
      name: "Shopify App Store Leads",
      price: "$0.0035 / record",
    },
    {
      id: "academic-research-papers-mcp",
      actor: "rilafish/academic-research-papers-mcp",
      repo: "RilaFish/academic-research-papers-mcp",
      key: "rilafish-academic-papers",
      name: "Academic Research Papers",
      price: "$0.002 / paper",
    },
    {
      id: "google-patents-prior-art-mcp",
      actor: "rilafish/google-patents-prior-art-mcp",
      repo: "RilaFish/google-patents-prior-art-mcp",
      key: "rilafish-google-patents",
      name: "Google Patents & Prior Art",
      price: "$0.005 / patent",
    },
    {
      id: "sec-form-d-funding-leads-mcp",
      actor: "rilafish/sec-form-d-funding-leads-mcp",
      repo: "RilaFish/sec-form-d-funding-leads-mcp",
      key: "rilafish-sec-form-d",
      name: "SEC Form D Funding Leads",
      price: "$0.004 / filing",
    },
    {
      id: "ats-hiring-intent-enricher-mcp",
      actor: "rilafish/ats-hiring-intent-enricher-mcp",
      repo: "RilaFish/ats-hiring-intent-enricher-mcp",
      key: "rilafish-ats-hiring-intent",
      name: "ABM Hiring-Intent & ATS Signals",
      price: "$0.025 / company",
    },
  ];

  // Header scroll elevation
  const header = document.querySelector(".site-header");
  if (header) {
    const syncHeader = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 12);
    };
    syncHeader();
    window.addEventListener("scroll", syncHeader, { passive: true });
  }

  // Generic copy buttons (used on homepage and product pages)
  function copyText(text, button) {
    if (!text) return;
    const done = () => {
      const original = button.dataset.label || button.textContent;
      button.dataset.label = original;
      button.textContent = "Copied";
      button.classList.add("is-copied");
      window.setTimeout(() => {
        button.textContent = original;
        button.classList.remove("is-copied");
      }, 1600);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, onDone) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      onDone();
    } finally {
      document.body.removeChild(ta);
    }
  }

  document.querySelectorAll("[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.getAttribute("data-copy-target"));
      if (target) copyText(target.textContent.trim(), btn);
    });
  });

  // Homepage Interactive MCP Config Generator
  const workbench = document.getElementById("mcp-workbench");
  if (!workbench) return;

  let activeClient = "claude-desktop";
  const selectedIds = new Set(SERVERS.map((s) => s.id));

  const tabButtons = Array.from(workbench.querySelectorAll('[role="tab"]'));
  const checkboxes = Array.from(workbench.querySelectorAll('input[type="checkbox"][data-server-id]'));
  const toggleAllBtn = document.getElementById("toggle-all-servers");
  const statusEl = document.getElementById("selection-status");
  const endpointEl = document.getElementById("mcp-endpoint-url");
  const hintEl = document.getElementById("config-hint");
  const outputEl = document.getElementById("mcp-config-output");
  const copyUrlBtn = document.getElementById("copy-url-btn");
  const copyConfigBtn = document.getElementById("copy-config-btn");

  function getSelectedServers() {
    return SERVERS.filter((s) => selectedIds.has(s.id));
  }

  function buildEndpointUrl(list) {
    if (!list.length) return "https://mcp.apify.com/";
    return "https://mcp.apify.com/?actors=" + list.map((s) => s.actor).join(",");
  }

  function buildSnippet(client, list) {
    if (!list.length) {
      return {
        hint: "Select at least one MCP server on the left to generate client configuration.",
        code: "// Select one or more RilaFish MCP servers to generate your config.",
      };
    }

    const endpoint = buildEndpointUrl(list);

    if (client === "claude-desktop") {
      const config = {
        mcpServers: {
          "rilafish-data": {
            command: "npx",
            args: [
              "-y",
              "mcp-remote",
              endpoint,
              "--header",
              "Authorization: Bearer YOUR_APIFY_TOKEN",
            ],
          },
        },
      };
      return {
        hint: "Paste into claude_desktop_config.json and replace YOUR_APIFY_TOKEN.",
        code: JSON.stringify(config, null, 2),
      };
    }

    if (client === "claude-code") {
      const cmd = [
        "claude mcp add --transport http rilafish-data \\",
        `  "${endpoint}" \\`,
        '  --header "Authorization: Bearer YOUR_APIFY_TOKEN"',
      ].join("\n");
      return {
        hint: "Run in your terminal to register the hosted Streamable HTTP server in Claude Code.",
        code: cmd,
      };
    }

    if (client === "cursor") {
      const config = {
        mcpServers: {
          "rilafish-data": {
            url: endpoint,
            headers: {
              Authorization: "Bearer YOUR_APIFY_TOKEN",
            },
          },
        },
      };
      return {
        hint: "Save to .cursor/mcp.json (project) or ~/.cursor/mcp.json (global).",
        code: JSON.stringify(config, null, 2),
      };
    }

    if (client === "windsurf") {
      const config = {
        mcpServers: {
          "rilafish-data": {
            serverUrl: endpoint,
            headers: {
              Authorization: "Bearer YOUR_APIFY_TOKEN",
            },
          },
        },
      };
      return {
        hint: "Save to ~/.codeium/windsurf/mcp_config.json and reload MCP tools.",
        code: JSON.stringify(config, null, 2),
      };
    }

    if (client === "n8n") {
      const config = {
        node: "MCP Client Tool",
        transport: "httpStreamable",
        endpointUrl: endpoint,
        authentication: "headerAuth",
        headers: {
          Authorization: "Bearer YOUR_APIFY_TOKEN",
        },
      };
      return {
        hint: "Configure the n8n MCP Client Tool node with Streamable HTTP and Header Auth.",
        code: JSON.stringify(config, null, 2),
      };
    }

    // npx CLI (local stdio MCP bridges)
    const lines = list.map(
      (s) => `APIFY_TOKEN="YOUR_APIFY_TOKEN" npx -y github:${s.repo} --mcp`
    );
    return {
      hint: "Zero-clone local stdio MCP server commands via Node.js 20+ (MIT licensed).",
      code: lines.join("\n"),
    };
  }

  function render() {
    const list = getSelectedServers();
    const endpoint = buildEndpointUrl(list);
    const { hint, code } = buildSnippet(activeClient, list);

    statusEl.textContent = `${list.length} of ${SERVERS.length} selected`;
    toggleAllBtn.textContent = list.length === SERVERS.length ? "Clear all" : "Select all";
    endpointEl.textContent = endpoint;
    hintEl.textContent = hint;
    outputEl.textContent = code;

    checkboxes.forEach((cb) => {
      const row = cb.closest(".server-check");
      const checked = selectedIds.has(cb.dataset.serverId);
      cb.checked = checked;
      if (row) row.classList.toggle("is-selected", checked);
    });

    tabButtons.forEach((btn) => {
      btn.setAttribute("aria-selected", String(btn.dataset.client === activeClient));
    });
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeClient = btn.dataset.client;
      render();
    });
  });

  checkboxes.forEach((cb) => {
    cb.addEventListener("change", () => {
      const id = cb.dataset.serverId;
      if (cb.checked) selectedIds.add(id);
      else selectedIds.delete(id);
      render();
    });
  });

  toggleAllBtn.addEventListener("click", () => {
    if (selectedIds.size === SERVERS.length) {
      selectedIds.clear();
    } else {
      SERVERS.forEach((s) => selectedIds.add(s.id));
    }
    render();
  });

  copyUrlBtn.addEventListener("click", () => {
    copyText(endpointEl.textContent.trim(), copyUrlBtn);
  });

  copyConfigBtn.addEventListener("click", () => {
    copyText(outputEl.textContent.trim(), copyConfigBtn);
  });

  render();
})();

/* Admin v2 Shell & Hash Router (?ui=v2) */
(function initAdminV2Shell() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("ui") !== "v2") return;

    const VIEWS = [
        { id: "overview", icon: "📊", label: "Overview", panels: ["stats-grid"] },
        { id: "catalog", icon: "🎬", label: "Catalog", panels: ["catalog-panel", "editors-choice-panel"] },
        { id: "requests", icon: "📩", label: "Requests", panels: ["requests-panel"] },
        { id: "series", icon: "📺", label: "Series", panels: ["ongoing-series-panel"] },
        { id: "users", icon: "👥", label: "Users", panels: ["users-panel", "allocator-panel"], masterOnly: true },
        { id: "insights", icon: "📈", label: "Insights", panels: ["admin-analytics-panel"], masterOnly: true },
        { id: "broadcast", icon: "📢", label: "Broadcast", panels: ["broadcast-panel"], masterOnly: true },
        { id: "settings", icon: "⚙️", label: "Settings", panels: ["settings-panel"], masterOnly: true }
    ];

    const ALL_PANEL_IDS = Array.from(new Set(VIEWS.flatMap(v => v.panels)));

    function bootTelegramV2() {
        const tg = window.Telegram && window.Telegram.WebApp;
        if (!tg) return;
        try {
            tg.ready();
            tg.expand();
            if (typeof tg.disableVerticalSwipes === "function") tg.disableVerticalSwipes();
            if (typeof tg.requestFullscreen === "function" && ["tdesktop", "macos", "weba", "webk"].includes(tg.platform)) {
                try { tg.requestFullscreen(); } catch (_) { }
            }
        } catch (_) { }
    }

    function applyRoute(viewId) {
        const isSlave = typeof isCurrentUserSlaveAdmin !== "undefined" && isCurrentUserSlaveAdmin;
        const allowed = VIEWS.filter(v => !isSlave || !v.masterOnly);
        const target = allowed.find(v => v.id === viewId) || allowed[0];

        ALL_PANEL_IDS.forEach(pid => {
            const el = document.getElementById(pid);
            if (el) el.style.display = target.panels.includes(pid) ? "" : "none";
        });

        document.querySelectorAll(".v2-nav-btn, .v2-tab-btn").forEach(btn => {
            btn.classList.toggle("active", btn.getAttribute("data-view") === target.id);
        });

        const titleEl = document.getElementById("v2-topbar-title");
        if (titleEl) titleEl.textContent = `${target.icon} ${target.label}`;
    }

    function buildShell() {
        document.body.classList.add("admin-v2");
        bootTelegramV2();

        const isSlave = typeof isCurrentUserSlaveAdmin !== "undefined" && isCurrentUserSlaveAdmin;
        const allowed = VIEWS.filter(v => !isSlave || !v.masterOnly);

        const topbar = document.createElement("div");
        topbar.id = "v2-shell-topbar";
        topbar.innerHTML = `
            <div id="v2-topbar-title" style="font-weight:800;font-size:15px;color:#fff;">📊 Overview</div>
            <div style="display:flex;align-items:center;gap:8px;">
                <span style="font-size:11px;color:#4cd964;font-weight:700;">● Live Sync</span>
                <a href="admin.html" style="font-size:11px;color:#94a3b8;text-decoration:none;border:1px solid rgba(255,255,255,0.14);padding:4px 8px;border-radius:6px;">Classic UI</a>
            </div>
        `;
        document.body.insertBefore(topbar, document.body.firstChild);

        const sidebar = document.createElement("aside");
        sidebar.id = "v2-shell-sidebar";
        sidebar.innerHTML = `<div class="v2-brand">✦ <span class="v2-brand-text">FILMHOUSE CMD</span></div>` +
            allowed.map(v => `<button class="v2-nav-btn" data-view="${v.id}" type="button"><span>${v.icon}</span><span class="v2-nav-label">${v.label}</span></button>`).join("");
        document.body.appendChild(sidebar);

        const bottom = document.createElement("nav");
        bottom.id = "v2-bottom-tabs";
        const primaryTabs = allowed.slice(0, 4);
        bottom.innerHTML = primaryTabs.map(v => `<button class="v2-tab-btn" data-view="${v.id}" type="button"><span style="font-size:16px;">${v.icon}</span><span>${v.label}</span></button>`).join("") +
            (allowed.length > 4 ? `<button class="v2-tab-btn" data-view="more" type="button"><span style="font-size:16px;">☰</span><span>More</span></button>` : "");
        document.body.appendChild(bottom);

        document.addEventListener("click", (e) => {
            const btn = e.target && e.target.closest ? e.target.closest("[data-view]") : null;
            if (!btn) return;
            const v = btn.getAttribute("data-view");
            if (v === "more") {
                const nextIdx = (allowed.findIndex(x => document.getElementById(x.panels[0])?.style.display !== "none") + 1) % allowed.length;
                window.location.hash = `#/${allowed[nextIdx].id}`;
                return;
            }
            window.location.hash = `#/${v}`;
        });

        window.addEventListener("hashchange", () => {
            const h = (window.location.hash || "#/overview").replace(/^#\//, "");
            applyRoute(h);
        });

        const initial = (window.location.hash || "#/overview").replace(/^#\//, "");
        applyRoute(initial);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", buildShell);
    } else {
        buildShell();
    }
})();

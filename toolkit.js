// Funding Tier Toolkit — the shared header.
//
// Drop one line into any tool and it gets the same navigation:
//
//   <script src="https://ai.fundingtier.com/toolkit.js" defer></script>
//
// Design notes worth knowing before editing:
//
//   Shadow DOM. These tools each carry their own CSS, written years apart.
//   A header in the light DOM would inherit their styles and leak its own.
//   Everything below lives in a shadow root so neither can happen.
//
//   Hidden inside the CRM. When a tool is framed in GoHighLevel the CRM
//   already supplies navigation, and a second header inside the first is
//   just clutter. So the toolkit renders only at the top level.
//
//   The menu is not the gate. It shows what this person may open, but the
//   middleware is what actually refuses. Hiding a link is courtesy; the
//   lock is elsewhere.
//
//   Two groups, not five. Every tool belongs to exactly one audience:
//   Agents or Admins. The menu mirrors that — one collapsible group each,
//   Admins first for admins because that is what they came for. Anything
//   the API hands back that is neither is treated as an agent tool, so a
//   mislabelled section degrades into something usable rather than hiding.

(function () {
  "use strict";

  // House rule, on every page this script loads into (framed in the CRM or not):
  // an adjustable number field always shows its up/down arrows, not only on hover.
  // !important because one older page switched them off on purpose.
  if (!document.getElementById("ft-number-arrows")) {
    var arrows = document.createElement("style");
    arrows.id = "ft-number-arrows";
    arrows.textContent =
      'input[type="number"]{-moz-appearance:number-input!important;appearance:auto!important}' +
      'input[type="number"]::-webkit-inner-spin-button,input[type="number"]::-webkit-outer-spin-button{-webkit-appearance:inner-spin-button!important;opacity:1!important;cursor:pointer}';
    (document.head || document.documentElement).appendChild(arrows);
  }

  // Framed inside GoHighLevel — the CRM's own chrome is the navigation there.
  if (window.self !== window.top) return;
  if (document.getElementById("ft-toolkit")) return; // already mounted

  var HEIGHT = 52;
  var STORE = "ft.toolkit.collapsed"; // remembered per browser, not per session

  var CSS = `
    :host { all: initial; }
    * { box-sizing: border-box; }

    /* --- Bar -------------------------------------------------------------
       Dark glass over the page rather than a solid slab: the tool underneath
       stays faintly visible, which keeps a fixed header from feeling like a
       lid. The gradient hairline is the one loud element; everything else is
       quiet so it stays readable over eleven differently-coloured tools. */
    .bar {
      position: fixed; top: 0; left: 0; right: 0; height: ${HEIGHT}px;
      display: flex; align-items: center; gap: 10px; padding: 0 14px;
      background:
        radial-gradient(120% 240% at 0% 0%, var(--tint-a), transparent 60%),
        radial-gradient(120% 240% at 100% 0%, var(--tint-b), transparent 60%),
        var(--glass);
      -webkit-backdrop-filter: saturate(170%) blur(18px);
      backdrop-filter: saturate(170%) blur(18px);
      font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
      font-size: 14px; color: var(--text); z-index: 2147483000;
      box-shadow: 0 1px 0 var(--line), 0 14px 34px -24px rgba(0,0,0,.9);
    }
    /* Luminous rule: brand gradient, fading out at both ends. */
    .bar::after {
      content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 2px;
      background: linear-gradient(90deg,
        transparent, var(--g1) 12%, var(--g2) 42%, var(--g3) 68%, transparent);
      opacity: var(--rule-alpha);
    }

    .brand { display: flex; align-items: center; gap: 10px; text-decoration: none;
             color: var(--text); font-weight: 650; letter-spacing: -.012em;
             padding: 5px 6px 5px 4px; border-radius: 9px; white-space: nowrap; }
    .brand:hover { background: var(--hover); }
    /* Gradient ring around the mark, drawn as a padded backdrop. */
    .brand img.logo { height: 22px; width: auto; display: block; flex: none; }
    .brand .bsep { width: 1px; height: 18px; flex: none; background: var(--line-strong); }
    .brand span.wordmark { font-size: 15px; font-weight: 700; color: #fff; letter-spacing: .01em; }

    .sep { width: 1px; height: 20px; flex: none;
           background: linear-gradient(180deg, transparent, var(--line-strong), transparent); }

    .here { color: var(--mid); font-weight: 600; white-space: nowrap;
            overflow: hidden; text-overflow: ellipsis; max-width: 32vw;
            letter-spacing: .01em; }

    .spacer { flex: 1 1 auto; }

    button.trigger, a.chip {
      position: relative; display: inline-flex; align-items: center; gap: 7px;
      font: inherit; font-weight: 600; color: var(--text);
      background: var(--chip); border: 1px solid var(--line-strong);
      border-radius: 8px; padding: 5px 10px; cursor: pointer; font-size: 12.5px;
      text-decoration: none; white-space: nowrap;
      transition: border-color .15s ease, background .15s ease, box-shadow .15s ease;
    }
    button.trigger:hover, a.chip:hover {
      background: var(--hover); border-color: var(--g1);
      box-shadow: 0 0 0 3px var(--ring-soft);
    }
    /* Tools: the primary navigation, so it is lit rather than quiet. */
    button.trigger.hl {
      color: #fff; font-weight: 700;
      background: linear-gradient(135deg, rgba(45,212,191,.22), rgba(34,211,238,.10));
      border-color: var(--g2);
      box-shadow: 0 0 0 3px var(--ring-soft), 0 0 14px -2px var(--ring-soft);
    }
    button.trigger.hl:hover { background: linear-gradient(135deg, rgba(45,212,191,.32), rgba(34,211,238,.18)); }
    /* CRM: solid brand gradient with a phone mark. */
    a.chip.crm {
      color: #04191c; font-weight: 700; border-color: transparent;
      background: linear-gradient(135deg, var(--g2), var(--g3));
      box-shadow: 0 2px 12px -3px var(--ring-soft);
    }
    a.chip.crm:hover { background: linear-gradient(135deg, var(--g2), var(--g3)); filter: brightness(1.1);
                       border-color: transparent; box-shadow: 0 0 0 3px var(--ring-soft); }
    a.chip.crm svg { width: 14px; height: 14px; flex: none; }
    button.trigger[aria-expanded="true"] {
      border-color: var(--g2); background: var(--hover);
      box-shadow: 0 0 0 3px var(--ring-soft);
    }
    button.trigger:focus-visible, a.chip:focus-visible, .item:focus-visible,
    .brand:focus-visible, .signout:focus-visible, .ghead:focus-visible {
      outline: 2px solid var(--g2); outline-offset: 2px;
    }

    .caret { width: 8px; height: 8px; border-right: 2px solid currentColor;
             border-bottom: 2px solid currentColor; transform: rotate(45deg) translate(-2px,-2px);
             opacity: .5; flex: none; }

    .avatar { width: 22px; height: 22px; border-radius: 50%; flex: none;
              display: grid; place-items: center; font-size: 10.5px; font-weight: 700;
              background: linear-gradient(135deg, var(--g2), var(--g3));
              color: #04191c; letter-spacing: .02em;
              box-shadow: 0 1px 8px -1px var(--ring-soft); }

    /* --- Popovers -------------------------------------------------------- */
    .pop {
      position: fixed; top: ${HEIGHT + 8}px;
      background:
        radial-gradient(120% 70% at 0% 0%, var(--tint-a), transparent 62%),
        radial-gradient(120% 70% at 100% 0%, var(--tint-b), transparent 62%),
        var(--pop);
      -webkit-backdrop-filter: saturate(170%) blur(22px);
      backdrop-filter: saturate(170%) blur(22px);
      border: 1px solid var(--line-strong); border-radius: 14px; padding: 6px;
      box-shadow: 0 1px 0 var(--edge-hi) inset, 0 24px 56px -14px rgba(0,0,0,.75);
      z-index: 2147483001; min-width: 300px; max-height: calc(100vh - ${HEIGHT + 26}px);
      overflow: auto; font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
      color: var(--text);
    }
    .pop[hidden] { display: none; }

    /* --- Collapsible groups ---------------------------------------------- */
    .group + .group { margin-top: 4px; }
    .group { border-radius: 11px; }
    .group.admin { background: var(--admin-wash); border: 1px solid var(--admin-line); }
    .group.admin > .ghead { padding-top: 9px; }
    .group.agent { background: var(--agent-wash); border: 1px solid var(--agent-line); }
    .group.agent > .ghead { padding-top: 9px; }

    .ghead {
      display: flex; align-items: center; gap: 8px; width: 100%;
      font: inherit; color: var(--dim); background: transparent; border: 0;
      padding: 10px 10px 7px; border-radius: 10px; cursor: pointer; text-align: left;
      transition: color .12s ease, background .12s ease;
    }
    .ghead:hover { color: var(--text); background: var(--hover); }
    .gname { font-size: 13.5px; font-weight: 750; letter-spacing: .11em;
             text-transform: uppercase; }
    .group.admin .gname {
      background: linear-gradient(92deg, var(--g2), var(--g3));
      -webkit-background-clip: text; background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .group.agent .gname {
      background: linear-gradient(92deg, var(--ga2), var(--ga3));
      -webkit-background-clip: text; background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .gcount { font-size: 11.5px; font-weight: 700; line-height: 1;
              padding: 3px 6px; border-radius: 999px; color: var(--dim);
              background: var(--chip); border: 1px solid var(--line); }
    .grule { flex: 1 1 auto; height: 1px;
             background: linear-gradient(90deg, var(--line-strong), transparent); }
    .gcaret { width: 7px; height: 7px; flex: none; opacity: .6;
              border-right: 2px solid currentColor; border-bottom: 2px solid currentColor;
              transform: rotate(45deg) translate(-1px,-1px);
              transition: transform .18s ease; }
    .ghead[aria-expanded="false"] .gcaret { transform: rotate(-45deg) translate(-1px,1px); }

    .glist { padding: 0 2px 6px; }

    /* Group icons: a small tinted tile beside each label so Admins, Backend
       Support and Agents read at a glance, not just by their caps text. */
    .gicon { flex: none; width: 24px; height: 24px; border-radius: 7px;
             display: grid; place-items: center; }
    .gicon svg { width: 15px; height: 15px; display: block; }
    .group.admin .gicon { color: var(--g2); background: var(--admin-wash);
                          border: 1px solid var(--admin-line); }
    .group.agent .gicon { color: var(--ga2); background: var(--agent-wash);
                          border: 1px solid var(--agent-line); }
    .shead .gicon { width: 22px; height: 22px; color: var(--text); opacity: .85;
                    background: var(--chip); border: 1px solid var(--line); }
    .shead .gicon svg { width: 13px; height: 13px; }

    /* --- Nested sub-group (Backend Support, under Admins) ----------------- */
    .subgroup { margin: 6px 6px 2px; border-top: 1px solid var(--line); padding-top: 6px; }
    .shead {
      display: flex; align-items: center; gap: 8px; width: 100%;
      font: inherit; color: var(--dim); background: transparent; border: 0;
      padding: 6px 4px; border-radius: 8px; cursor: pointer; text-align: left;
      transition: color .12s ease, background .12s ease;
    }
    .shead:hover { color: var(--text); background: var(--hover); }
    .sname { font-size: 12.5px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; }
    .scaret { width: 6px; height: 6px; flex: none; opacity: .6;
              border-right: 2px solid currentColor; border-bottom: 2px solid currentColor;
              transform: rotate(45deg) translate(-1px,-1px);
              transition: transform .18s ease; margin-left: auto; }
    .shead[aria-expanded="false"] .scaret { transform: rotate(-45deg) translate(-1px,1px); }
    .slist[hidden] { display: none; }
    .sitem { display: flex; align-items: center; gap: 9px; text-decoration: none;
             color: var(--text); padding: 7px 8px; border-radius: 8px;
             transition: background .12s ease; }
    .sitem:hover { background: var(--hover); }
    .sitem .sb { font-size: 12.5px; color: var(--dim); margin-left: auto; }
    /* Backend hours: name on top, live status + days/hours underneath.
       Green while inside the backend's hours, red when outside them. */
    .sinfo { display: flex; flex-direction: column; min-width: 0; gap: 2px; }
    .shrs { display: flex; align-items: flex-start; gap: 6px; font-size: 11.5px;
            font-weight: 600; line-height: 1.35; }
    .shrs .sdot { flex: none; width: 8px; height: 8px; border-radius: 50%;
                  margin-top: 4px; background: currentColor;
                  box-shadow: 0 0 0 3px color-mix(in srgb, currentColor 22%, transparent); }
    .shrs .stxt { display: flex; flex-direction: column; }
    .shrs .snow { font-weight: 800; letter-spacing: .02em; }
    .shrs .ssch { font-weight: 500; opacity: .9; }
    .shrs.open { color: #34d399; }
    .shrs.closed { color: #f87171; }
    .sitem.is-open { background: rgba(52,211,153,.07); }
    .sitem.is-closed { background: rgba(248,113,113,.07); }
    .sitem.is-open:hover, .sitem.is-closed:hover { background: var(--hover); }
    /* A backend that also has a reference page on this site carries it on the
       same row: chat link left, page chip right. One row, two doors, no
       duplicate entry up in the Admins list. */
    .srow { display: flex; align-items: center; gap: 4px; }
    .srow .sitem { flex: 1 1 auto; min-width: 0; }
    .srow .sitem .sb { margin-left: auto; padding-left: 8px; }
    .spage { flex: none; text-decoration: none; white-space: nowrap;
             font-size: 10px; font-weight: 700; letter-spacing: .07em;
             text-transform: uppercase; color: var(--dim);
             background: var(--chip); border: 1px solid var(--line);
             padding: 5px 9px; border-radius: 999px; margin-right: 4px;
             transition: color .12s ease, background .12s ease, border-color .12s ease; }
    .spage:hover { color: var(--text); background: var(--hover); border-color: var(--line-strong); }
    .spage[aria-current="page"] { color: var(--accent-ink);
                                  background: var(--accent-soft);
                                  border-color: var(--ring-soft); }
    .glist[hidden] { display: none; }

    /* --- Table form -------------------------------------------------------
       Every tool is a row in a bordered table: a header, a divider between
       rows, alternating shading, and two columns (tool | what it does) so the
       rows stop blending together. Stacks to one column on narrow screens. */
    .glist { margin: 2px 6px 8px; border: 1px solid var(--line-strong); border-radius: 10px;
             overflow: hidden; background: rgba(0,0,0,.12); }
    .thead { display: grid; grid-template-columns: minmax(190px, 40%) 1fr; column-gap: 14px;
             padding: 6px 12px; font-size: 10px; font-weight: 800; letter-spacing: .09em;
             text-transform: uppercase; color: var(--dim);
             background: var(--chip); border-bottom: 1px solid var(--line-strong); }
    .glist > .item { border-radius: 0; border-top: 1px solid var(--line);
                     display: grid; grid-template-columns: minmax(190px, 40%) 1fr;
                     column-gap: 14px; align-items: center; padding: 9px 12px; }
    .glist > .thead + .item { border-top: 0; }
    .glist > .item:nth-of-type(even) { background: rgba(255,255,255,.035); }
    .glist > .item:hover { background: var(--hover); }
    .glist > .item[aria-current="page"] { background: var(--accent-soft); }
    .glist > .item .b { margin-top: 0; font-size: 12.5px; }
    .glist > .item.flagship { padding: 10px 12px; }
    .glist > .item.flagship::before { left: 0; top: 0; bottom: 0; border-radius: 0; }
    .glist > .item[aria-current="page"]::before { left: 0; top: 0; bottom: 0; border-radius: 0; }
    .glist .subgroup { border-top: 1px solid var(--line-strong); padding: 4px 6px 6px; }
    .slist { border: 1px solid var(--line); border-radius: 8px; overflow: hidden; margin-top: 4px; }
    .slist > .sitem, .slist > .srow { border-top: 1px solid var(--line); }
    .slist > :first-child { border-top: 0; }
    .slist > :nth-child(even) { background: rgba(255,255,255,.035); }
    .slist .sitem { border-radius: 0; padding: 8px 10px; }
    @media (max-width: 640px) {
      .thead { display: none; }
      .glist > .item { grid-template-columns: 1fr; row-gap: 2px; }
    }

    .item { position: relative; display: block; text-decoration: none; color: var(--text);
            padding: 9px 10px 9px 12px; border-radius: 9px; line-height: 1.35;
            transition: background .12s ease; }
    .item:hover { background: var(--hover); }
    .item .t { font-size: 15px; font-weight: 600; display: flex; align-items: center; gap: 7px; }
    .item .b { font-size: 13px; color: var(--dim); margin-top: 1px; }

    /* Flagship items (the enrollment SOPs) get a logo badge and a touch more
       room so they read as a distinct set rather than blending into the rest
       of the Agents list. */
    .item.flagship { padding: 11px 12px 11px 12px; }
    .item.flagship .t { gap: 9px; }
    .logo-badge {
      flex: none; width: 22px; height: 22px; border-radius: 7px;
      display: flex; align-items: center; justify-content: center;
      font-size: 9.5px; font-weight: 800; color: #fff; letter-spacing: -.02em;
    }
    .item.flagship::before {
      content: ""; position: absolute; left: 3px; top: 8px; bottom: 8px; width: 3px;
      border-radius: 2px; background: var(--flagship-color, transparent); opacity: .55;
    }

    /* Current page: tinted, with a gradient rail rather than a flat bar. */
    .item[aria-current="page"] { background: var(--accent-soft); }
    .item[aria-current="page"]::before {
      content: ""; position: absolute; left: 3px; top: 8px; bottom: 8px; width: 3px;
      border-radius: 2px; background: linear-gradient(180deg, var(--g2), var(--g3));
    }
    .item[aria-current="page"] .t { color: var(--accent-ink); }

    .tag { font-size: 9.5px; font-weight: 700; letter-spacing: .06em;
           text-transform: uppercase; padding: 2px 6px; border-radius: 999px;
           background: var(--warn-soft); color: var(--warn); border: 1px solid var(--warn-line); }

    .who { padding: 11px 10px 12px; margin-bottom: 6px; border-radius: 10px;
           background: linear-gradient(135deg, var(--accent-soft), transparent 70%);
           border: 1px solid var(--line); }
    .who .n { font-weight: 650; letter-spacing: -.01em; }
    .who .e { font-size: 12.5px; color: var(--dim); word-break: break-all; margin-top: 1px; }
    .role { display: inline-block; margin-top: 8px; font-size: 9.5px; font-weight: 700;
            letter-spacing: .11em; text-transform: uppercase; padding: 3px 9px;
            border-radius: 999px; color: #04191c;
            background: linear-gradient(135deg, var(--g2), var(--g3)); }

    .signout { display: block; width: 100%; text-align: left; font: inherit;
               font-weight: 600; color: var(--danger); background: transparent;
               border: 0; border-radius: 9px; padding: 9px 10px; cursor: pointer; }
    .signout:hover { background: var(--danger-soft); }

    /* --- Meta controls: State Coverage, time zone, clock, language ------
       The same strip the Router used to carry on its own, now on every tool. */
    .meta { display: flex; align-items: center; gap: 8px; flex: none; }
    select.msel {
      font: inherit; font-size: 12px; font-weight: 600; color: var(--text);
      background: var(--chip); border: 1px solid var(--line-strong); border-radius: 8px;
      padding: 5px 7px; cursor: pointer; max-width: 190px; color-scheme: dark;
    }
    select.msel.lang { width: 74px; max-width: 74px; flex: none; padding: 5px 5px; }
    select.msel:hover { border-color: var(--g1); background: var(--hover); }
    select.msel option { color: #0f172a; background: #fff; }
    .clock { font-size: 12.5px; font-weight: 700; color: var(--text); white-space: nowrap;
             font-variant-numeric: tabular-nums; padding: 7px 10px; border-radius: 9px;
             background: var(--chip); border: 1px solid var(--line); }
    /* Time zone: just a clock icon. Hover (or keyboard focus) opens a small
       panel with the live time and the zone list. */
    .tzclock { position: relative; display: inline-flex; align-items: center; justify-content: center;
               width: 30px; height: 30px; border-radius: 8px; font-size: 14px; cursor: pointer;
               color: var(--text); background: var(--chip); border: 1px solid var(--line-strong); }
    .tzclock:hover, .tzclock:focus-within { border-color: var(--g1); background: var(--hover); }
    .tzpop { position: absolute; top: 100%; right: -4px; padding-top: 8px; display: none; z-index: 5; }
    .tzclock:hover .tzpop, .tzclock:focus-within .tzpop { display: block; }
    .tzpanel { display: flex; flex-direction: column; gap: 8px; min-width: 210px; padding: 10px 12px;
               border-radius: 10px; background: var(--pop); border: 1px solid var(--line-strong);
               box-shadow: 0 16px 34px -14px rgba(0,0,0,.8); cursor: default; }
    .tzline { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 700;
              white-space: nowrap; font-variant-numeric: tabular-nums; color: var(--text); }
    .tzclock .auto { font-size: 9.5px; font-weight: 800; letter-spacing: .4px; text-transform: uppercase;
                     padding: 1px 5px; border-radius: 5px; background: rgba(16,185,129,.18); color: #6ee7b7; }
    .tzpanel select { font: inherit; font-size: 12px; font-weight: 600; color: var(--text); cursor: pointer;
                      background: var(--chip); border: 1px solid var(--line-strong); border-radius: 8px;
                      padding: 5px 7px; color-scheme: dark; width: 100%; }
    .tzpanel select option { color: #0f172a; background: #fff; }
    .cov-veil { position: fixed; left: 0; right: 0; bottom: 0; top: ${HEIGHT}px;
                background: rgba(2,8,12,.55); z-index: 2147483002;
                display: flex; justify-content: center; align-items: flex-start; padding: 14px; }
    .cov-veil[hidden] { display: none; }
    .cov-card { width: min(1200px, 100%); height: min(860px, calc(100vh - ${HEIGHT + 28}px));
                background: #fff; border-radius: 16px; overflow: hidden; display: flex;
                flex-direction: column; box-shadow: 0 30px 70px -20px rgba(0,0,0,.8);
                font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
    .cov-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px;
                padding: 14px 16px; color: #fff;
                background: linear-gradient(135deg,#0f172a 0%,#0b3b50 55%,#0f9d8a 100%); }
    .cov-title { font-size: 15px; font-weight: 800; }
    .cov-sub { font-size: 11px; color: rgba(255,255,255,.75); font-weight: 600; margin-top: 3px; }
    .cov-x { width: 30px; height: 30px; border: 0; border-radius: 999px; cursor: pointer;
             background: rgba(255,255,255,.14); color: #fff; font-size: 18px; line-height: 1; }
    .cov-frame { flex: 1; width: 100%; border: 0; display: block; background: #fff; }
    /* --- AI Assistant ------------------------------------------------------
       Same widget on every tool. What it KNOWS is decided by /api/assistant
       from the session (agent / admin / owner), never by this page. */
    .ai-fab { position: fixed; right: 20px; bottom: var(--ai-bottom, 20px); z-index: 2147482990;
              display: inline-flex; align-items: center; gap: 8px; font: inherit; font-weight: 700;
              font-size: 14px; color: #04191c; cursor: pointer; border: 0; border-radius: 999px;
              padding: 12px 18px; background: linear-gradient(135deg, var(--g2), var(--g3));
              box-shadow: 0 12px 30px -8px rgba(0,0,0,.55), 0 0 0 3px var(--ring-soft);
              font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
    .ai-fab[hidden] { display: none; }
    .ai-panel { position: fixed; right: 20px; bottom: var(--ai-bottom, 20px); z-index: 2147482991;
                width: min(460px, calc(100vw - 24px)); height: min(640px, calc(100vh - ${HEIGHT + 40}px));
                display: flex; flex-direction: column; background: #fff; color: #0f172a;
                border-radius: 18px; overflow: hidden; border: 1px solid #dbe4ea;
                box-shadow: 0 30px 70px -20px rgba(2,8,12,.55);
                font-family: system-ui, -apple-system, "Segoe UI", sans-serif; font-size: 14px; }
    .ai-panel[hidden] { display: none; }
    .ai-head { display: flex; align-items: center; justify-content: space-between; gap: 10px;
               padding: 12px 14px; color: #fff;
               background: linear-gradient(135deg,#0f172a 0%,#0b3b50 55%,#0f9d8a 100%); }
    .ai-head .t { font-weight: 800; font-size: 14.5px; }
    .ai-head .s { font-size: 11px; color: rgba(255,255,255,.75); margin-top: 2px; }
    .ai-head .lvl { font-size: 9.5px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase;
                    padding: 3px 8px; border-radius: 999px; background: rgba(255,255,255,.16); margin-left: 6px; }
    .ai-x { width: 28px; height: 28px; border: 0; border-radius: 999px; cursor: pointer;
            background: rgba(255,255,255,.14); color: #fff; font-size: 17px; line-height: 1; }
    .ai-log { flex: 1; overflow: auto; padding: 12px; display: flex; flex-direction: column; gap: 10px; background: #f8fafc; }
    .ai-msg { max-width: 96%; padding: 9px 12px; border-radius: 13px; line-height: 1.5; white-space: normal; word-wrap: break-word; }
    .ai-msg.u { align-self: flex-end; background: #0f9d8a; color: #fff; border-bottom-right-radius: 4px; }
    .ai-msg.a { align-self: flex-start; background: #fff; border: 1px solid #e2e8f0; border-bottom-left-radius: 4px; }
    .ai-msg.a ul { margin: 4px 0; padding-left: 18px; }
    .ai-msg .src { margin-top: 6px; font-size: 11px; color: #64748b; }
    .ai-msg .src a { color: #0b7d6e; }
    .ai-msg.wait { color: #64748b; font-style: italic; }
    .ai-chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 8px 12px 0; background: #fff; }
    .ai-chip { font: inherit; font-size: 11.5px; font-weight: 650; color: #0b7d6e; cursor: pointer;
               background: #ecfdf5; border: 1px solid rgba(15,157,138,.3); border-radius: 999px; padding: 5px 10px; }
    .ai-form { display: flex; gap: 8px; padding: 10px 12px 12px; background: #fff; border-top: 1px solid #eef2f5; }
    .ai-in { flex: 1; resize: none; font: inherit; font-size: 14px; color: #0f172a; border: 1.5px solid #dbe4ea;
             border-radius: 11px; padding: 9px 11px; min-height: 42px; max-height: 120px; outline: none; }
    .ai-in:focus { border-color: #0f9d8a; }
    .ai-send { font: inherit; font-weight: 800; color: #fff; border: 0; border-radius: 11px; padding: 0 14px;
               background: linear-gradient(135deg,#0f9d8a,#0b7d6e); cursor: pointer; }
    .ai-send:disabled { opacity: .5; cursor: default; }

    /* Creditor acceptance cards: one card per creditor, one colored row per backend. */
    .vc { margin: 0 0 8px; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background: #fff; }
    .vc-h { padding: 8px 12px; font-weight: 800; font-size: 14px; color: #0f172a; background: #f1f5f9; }
    .vc-r { padding: 9px 12px 10px; border-top: 1px solid #eef2f5; border-left: 4px solid transparent; }
    .vc-r.ok { border-left-color: #16a34a; } .vc-r.cond { border-left-color: #d97706; }
    .vc-r.no { border-left-color: #dc2626; } .vc-r.na { border-left-color: #cbd5e1; }
    .vc-top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .vc-pill { flex: none; font-size: 10.5px; font-weight: 800; letter-spacing: .04em; white-space: nowrap;
               text-transform: uppercase; padding: 4px 9px; border-radius: 999px; }
    .vc-ok { background: #dcfce7; color: #166534; } .vc-cond { background: #fef3c7; color: #92400e; }
    .vc-no { background: #fee2e2; color: #991b1b; } .vc-na { background: #f1f5f9; color: #64748b; }
    .vc-b { font-weight: 750; font-size: 13.5px; color: #0f172a; }
    .vc-n { font-size: 12.5px; color: #334155; margin-top: 5px; line-height: 1.45; }
    .vc-old { font-size: 11px; color: #94a3b8; margin-top: 3px; }

    @media (max-width: 860px)  { .label-cov { display: none; } }

    @media (max-width: 640px) {
      .brand span.wordmark, .here, .sep { display: none; }
      .label-crm { display: none; }
      .pop { left: 8px !important; right: 8px; min-width: 0; }
    }
    @media (prefers-reduced-motion: reduce) { * { transition: none !important; } }

    /* --- Tokens ----------------------------------------------------------
       Brand teal through to deep cyan, on a near-black ground.

       Pinned dark, deliberately. The header is chrome, not page content: it
       reads as a distinct surface above whichever tool is underneath, the way
       an app bar does. The tools themselves are light and stay that way, so
       following the viewer's OS here would only make the chrome flicker
       between matching and clashing for no gain. */
    :host {
      --g1:#2ED3C4; --g2:#3FE0CF; --g3:#1B8FA8;

      --glass: rgba(7,17,21,.86);
      --pop:   rgba(9,21,26,.94);
      --tint-a: rgba(63,224,207,.10);
      --tint-b: rgba(27,143,168,.14);
      --edge-hi: rgba(255,255,255,.06);

      --surface:#0b1418; --chip: rgba(255,255,255,.045);
      --line: rgba(255,255,255,.08); --line-strong: rgba(255,255,255,.14);
      --hover: rgba(255,255,255,.07);

      --text:#e8f1f2; --mid:#a9bcc0; --dim:#7d9296;

      --accent-ink:#7ef0e1; --accent-soft: rgba(63,224,207,.13);
      --ring-soft: rgba(63,224,207,.20);
      --admin-wash: rgba(27,143,168,.10);
      --admin-line: rgba(63,224,207,.16);
      --ga1:#6FB6FF; --ga2:#3D9DFF; --ga3:#1C5FD6;
      --agent-wash: rgba(61,157,255,.10);
      --agent-line: rgba(61,157,255,.22);

      --warn:#e8bd6f; --warn-soft: rgba(232,189,111,.12); --warn-line: rgba(232,189,111,.28);
      --danger:#f39387; --danger-soft: rgba(243,147,135,.12);
      --rule-alpha:1;
    }
  `;

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) {
      if (k === "text") n.textContent = attrs[k];
      else if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { n.appendChild(c); });
    return n;
  }

  /* Static, trusted SVG markup only — never pass data from the API here. */
  var ICONS = {
    admins: '<path d="M12 3l7 3v5c0 4.5-3 8.3-7 9.5C8 19.3 5 15.5 5 11V6l7-3z"/><path d="M9.5 12l1.8 1.8L15 10"/>',
    support: '<path d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect x="3" y="13" width="4" height="6" rx="1.5"/><rect x="17" y="13" width="4" height="6" rx="1.5"/><path d="M19 19c0 1.5-2 2.5-5 2.5"/>',
    agents: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.2 2.9-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2c2.6-.4 4.6 1.2 5 4.8"/>',
  };
  function icon(name) {
    var n = el("span", { class: "gicon", "aria-hidden": "true" });
    n.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + ICONS[name] + '</svg>';
    return n;
  }

  function initials(name, email) {
    var src = (name || email || "").trim();
    if (!src) return "?";
    var parts = src.split(/[\s@._-]+/).filter(Boolean);
    return ((parts[0] || "")[0] + (parts[1] || "")[0] || src[0]).toUpperCase();
  }

  /** Same page? Compare paths, ignoring a trailing slash. */
  function isHere(href) {
    if (!href || href.charAt(0) !== "/") return false;
    var a = location.pathname.replace(/\/$/, "") || "/";
    var b = href.replace(/\/$/, "") || "/";
    return a === b;
  }

  function isAdminish(s) { return /admin/i.test(s || ""); }

  /* Collapsed groups persist per browser. Storage is a convenience, not a
     dependency — a browser that refuses it just opens with the defaults. */
  function readCollapsed() {
    try { return JSON.parse(localStorage.getItem(STORE)) || {}; }
    catch (e) { return {}; }
  }
  function writeCollapsed(map) {
    try { localStorage.setItem(STORE, JSON.stringify(map)); } catch (e) {}
  }

  /**
   * Two groups, in the order this person needs them.
   *
   * The API may hand back any number of sections; they collapse to Agents
   * and Admins here so the menu shape does not drift when the registry is
   * edited. An admin sees Admins first — that is the work they opened the
   * menu for — with Agents underneath, still reachable.
   */
  function toGroups(data) {
    var viewerIsAdmin = isAdminish(data.user && data.user.role);
    var agents = [], admins = [];

    (data.sections || []).forEach(function (s) {
      (s.tools || []).forEach(function (t) {
        // Prefer the tool's own role; fall back to the section it arrived in.
        var adminOnly = isAdminish(t.role) || isAdminish(t.section) || isAdminish(s.name);
        (adminOnly ? admins : agents).push(t);
      });
    });

    var groups = [];
    // Defence in depth: the API should already withhold these, but never
    // render an admin group to someone who is not one.
    if (admins.length && viewerIsAdmin) {
      groups.push({ key: "admins", name: "Admins", admin: true, tools: admins });
    }
    if (agents.length) {
      groups.push({ key: "agents", name: "Agents", admin: false, tools: agents });
    }
    return groups;
  }

  /* ─────────────────────────────────────────────────────────────────────────
     META CONTROLS — State Coverage, time zone, clock, language.
     Shared by every tool (owner, admin and agent). Choices are remembered per
     browser, and a page that has its own logic (the Router) is told about them:
       window.setDispTZ(tz)  — called when the time zone changes
       window.setLang(code)  — used instead of the built-in translate handling
       window.ftUseState(c)  — "Use XX in Router" from the map pop-up
     ───────────────────────────────────────────────────────────────────────── */
  var TZ_KEY = "ft.tz";
  var TZS = [
    ["America/Los_Angeles", "PST / PDT (Pacific)"],
    ["America/Denver", "MST / MDT (Mountain)"],
    ["America/Chicago", "CST / CDT (Central)"],
    ["America/New_York", "EST / EDT (Eastern)"],
    ["UTC", "UTC"]
  ];
  var LANGS = [
    ['en','🇺🇸','English'],['af','🇿🇦','Afrikaans'],['sq','🇦🇱','Albanian'],['am','🇪🇹','Amharic'],['ar','🇸🇦','Arabic'],['hy','🇦🇲','Armenian'],['az','🇦🇿','Azerbaijani'],['eu','🇪🇸','Basque'],['be','🇧🇾','Belarusian'],['bn','🇧🇩','Bengali'],['bs','🇧🇦','Bosnian'],['bg','🇧🇬','Bulgarian'],['ca','🇪🇸','Catalan'],['ceb','🇵🇭','Cebuano'],['ny','🇲🇼','Chichewa'],['zh-CN','🇨🇳','Chinese (Simplified)'],['zh-TW','🇹🇼','Chinese (Traditional)'],['co','🇫🇷','Corsican'],['hr','🇭🇷','Croatian'],['cs','🇨🇿','Czech'],['da','🇩🇰','Danish'],['nl','🇳🇱','Dutch'],['eo','🌍','Esperanto'],['et','🇪🇪','Estonian'],['tl','🇵🇭','Filipino'],['fi','🇫🇮','Finnish'],['fr','🇫🇷','French'],['fy','🇳🇱','Frisian'],['gl','🇪🇸','Galician'],['ka','🇬🇪','Georgian'],['de','🇩🇪','German'],['el','🇬🇷','Greek'],['gu','🇮🇳','Gujarati'],['ht','🇭🇹','Haitian Creole'],['ha','🇳🇬','Hausa'],['haw','🇺🇸','Hawaiian'],['iw','🇮🇱','Hebrew'],['hi','🇮🇳','Hindi'],['hmn','🇨🇳','Hmong'],['hu','🇭🇺','Hungarian'],['is','🇮🇸','Icelandic'],['ig','🇳🇬','Igbo'],['id','🇮🇩','Indonesian'],['ga','🇮🇪','Irish'],['it','🇮🇹','Italian'],['ja','🇯🇵','Japanese'],['jw','🇮🇩','Javanese'],['kn','🇮🇳','Kannada'],['kk','🇰🇿','Kazakh'],['km','🇰🇭','Khmer'],['ko','🇰🇷','Korean'],['ku','🇹🇷','Kurdish'],['ky','🇰🇬','Kyrgyz'],['lo','🇱🇦','Lao'],['la','🇻🇦','Latin'],['lv','🇱🇻','Latvian'],['lt','🇱🇹','Lithuanian'],['lb','🇱🇺','Luxembourgish'],['mk','🇲🇰','Macedonian'],['mg','🇲🇬','Malagasy'],['ms','🇲🇾','Malay'],['ml','🇮🇳','Malayalam'],['mt','🇲🇹','Maltese'],['mi','🇳🇿','Maori'],['mr','🇮🇳','Marathi'],['mn','🇲🇳','Mongolian'],['my','🇲🇲','Myanmar'],['ne','🇳🇵','Nepali'],['no','🇳🇴','Norwegian'],['ps','🇦🇫','Pashto'],['fa','🇮🇷','Persian'],['pl','🇵🇱','Polish'],['pt','🇵🇹','Portuguese'],['pa','🇮🇳','Punjabi'],['ro','🇷🇴','Romanian'],['ru','🇷🇺','Russian'],['sm','🇼🇸','Samoan'],['gd','🏴','Scots Gaelic'],['sr','🇷🇸','Serbian'],['st','🇱🇸','Sesotho'],['sn','🇿🇼','Shona'],['sd','🇵🇰','Sindhi'],['si','🇱🇰','Sinhala'],['sk','🇸🇰','Slovak'],['sl','🇸🇮','Slovenian'],['so','🇸🇴','Somali'],['es','🇪🇸','Spanish'],['su','🇮🇩','Sundanese'],['sw','🇹🇿','Swahili'],['sv','🇸🇪','Swedish'],['tg','🇹🇯','Tajik'],['ta','🇮🇳','Tamil'],['te','🇮🇳','Telugu'],['th','🇹🇭','Thai'],['tr','🇹🇷','Turkish'],['uk','🇺🇦','Ukrainian'],['ur','🇵🇰','Urdu'],['uz','🇺🇿','Uzbek'],['vi','🇻🇳','Vietnamese'],['cy','🏴','Welsh'],['xh','🇿🇦','Xhosa'],['yi','🇮🇱','Yiddish'],['yo','🇳🇬','Yoruba'],['zu','🇿🇦','Zulu']
  ];

  /* Time zone choice. "auto" (the default) follows wherever this person is:
     the device's own zone first, since that is what their computer clock and
     calendar already use, then the IP-based zone Vercel reports (/api/me)
     for a device that only reports UTC or nothing. A manual pick is kept
     until they choose Auto again. The resolved zone is also written to
     ft.tz, which the Router reads on load. */
  var TZ_CHOICE_KEY = "ft.tz.choice";
  var ipTZ = null;
  function validTZ(tz) {
    if (!tz) return false;
    try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return true; } catch (e) { return false; }
  }
  function detectTZ() {
    var dev = null;
    try { dev = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
    if (validTZ(dev) && !/^(UTC|Etc\/)/.test(dev)) return dev;
    if (validTZ(ipTZ)) return ipTZ;
    return validTZ(dev) ? dev : "America/Los_Angeles";
  }
  function readChoice() {
    var c = null;
    try { c = localStorage.getItem(TZ_CHOICE_KEY); } catch (e) {}
    return c && c !== "auto" && validTZ(c) ? c : "auto";
  }
  function writeChoice(c) { try { localStorage.setItem(TZ_CHOICE_KEY, c); } catch (e) {} }
  function resolveTZ(choice) { return choice === "auto" ? detectTZ() : choice; }
  function writeTZ(tz) { try { localStorage.setItem(TZ_KEY, tz); } catch (e) {} }
  function tzName(tz) {
    for (var i = 0; i < TZS.length; i++) if (TZS[i][0] === tz) return TZS[i][1];
    var city = tz.split("/").pop().replace(/_/g, " ");
    return city + " (" + (zoneAbbr(tz) || tz) + ")";
  }
  function zoneAbbr(tz) {
    try {
      return new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "short" })
        .formatToParts(new Date()).filter(function (p) { return p.type === "timeZoneName"; })[0].value;
    } catch (e) { return ""; }
  }

  function clockText(tz) {
    var d = new Date();
    var wd = new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "short" }).format(d);
    var t = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric",
      minute: "2-digit", second: "2-digit", hour12: true }).format(d);
    return { wd: wd, time: t, zone: zoneAbbr(tz) };
  }

  function currentLang() {
    var m = document.cookie.match(/(?:^|;\s*)googtrans=\/en\/([^;]+)/);
    return m && m[1] ? decodeURIComponent(m[1]) : "en";
  }
  function setTransCookie(lang) {
    var host = location.hostname, parts = [];
    if (lang === "en") {
      parts.push("googtrans=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/");
      if (host.indexOf(".") > -1) parts.push("googtrans=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=." + host);
    } else {
      parts.push("googtrans=/en/" + lang + ";path=/;SameSite=Lax");
      if (host.indexOf(".") > -1) parts.push("googtrans=/en/" + lang + ";path=/;domain=." + host + ";SameSite=Lax");
    }
    parts.forEach(function (c) { document.cookie = c; });
  }
  function loadTranslate() {
    if (document.querySelector("script[data-ft-google-translate]")) return;
    if (!document.getElementById("google_translate_element")) {
      var holder = document.createElement("div");
      holder.id = "google_translate_element";
      holder.style.cssText = "position:absolute;left:-9999px;top:-9999px;opacity:0;pointer-events:none;";
      document.body.appendChild(holder);
    }
    if (typeof window.googleTranslateElementInit !== "function") {
      window.googleTranslateElementInit = function () {
        if (!(window.google && google.translate && google.translate.TranslateElement)) return;
        new google.translate.TranslateElement({ pageLanguage: "en", autoDisplay: false,
          includedLanguages: LANGS.map(function (l) { return l[0]; }).join(",") }, "google_translate_element");
      };
    }
    var s = document.createElement("script");
    s.setAttribute("data-ft-google-translate", "1");
    s.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
    s.async = true;
    document.body.appendChild(s);
  }
  function applyLang(lang) {
    if (typeof window.setLang === "function") { window.setLang(lang); return; }
    setTransCookie(lang);
    if (lang === "en") { location.reload(); return; }
    loadTranslate();
    var tries = 0;
    (function go() {
      var combo = document.querySelector(".goog-te-combo");
      if (combo) { combo.value = lang; combo.dispatchEvent(new Event("change", { bubbles: true })); return; }
      if (++tries < 14) setTimeout(go, 350);
    })();
  }

  function buildMeta(root, data) {
    if (data && validTZ(data.ipTimeZone)) ipTZ = data.ipTimeZone;
    var choice = readChoice();
    var tz = resolveTZ(choice);
    writeTZ(tz);

    var covBtn = el("button", { class: "trigger", type: "button", title: "State Coverage Map" }, [
      el("span", { text: "🗺️" }), el("span", { class: "label-cov", text: "State Coverage" })
    ]);

    // One control: the live clock is the face, the zone list sits behind it.
    var tzSel = el("select", { "aria-label": "Time zone" });
    var autoOpt = el("option", { value: "auto" });
    tzSel.appendChild(autoOpt);
    TZS.forEach(function (t) { tzSel.appendChild(el("option", { value: t[0], text: t[1] })); });
    function labelAuto() { autoOpt.textContent = "Auto-detect: " + tzName(detectTZ()); }
    labelAuto();
    tzSel.value = choice;

    var wdEl = el("span", { class: "wd" });
    var timeEl = el("span", { class: "tm" });
    var zoneEl = el("span", { class: "zn" });
    var autoTag = el("span", { class: "auto", text: "Auto" });
    var tzBox = el("div", { class: "tzclock", tabindex: "0", role: "group", "aria-label": "Time zone" }, [
      el("span", { text: "🕒" }),
      el("div", { class: "tzpop" }, [
        el("div", { class: "tzpanel" }, [
          el("div", { class: "tzline" }, [wdEl, timeEl, zoneEl, autoTag]),
          tzSel
        ])
      ])
    ]);
    function tick() {
      var c = clockText(tz);
      wdEl.textContent = c.wd; timeEl.textContent = c.time; zoneEl.textContent = c.zone;
      autoTag.hidden = choice !== "auto";
      tzBox.title = (choice === "auto" ? "Time zone detected automatically: " : "Time zone: ") +
        tzName(tz) + " — click to change";
    }
    tick(); setInterval(tick, 1000);

    // Compact: flag + short code (full name on hover), parked at the far right of the bar.
    var langSel = el("select", { class: "msel lang notranslate", translate: "no", "aria-label": "Language", title: "Language" });
    LANGS.forEach(function (l) { langSel.appendChild(el("option", { value: l[0], text: l[1] + " " + l[0].toUpperCase(), title: l[2] })); });
    var lang = currentLang();
    langSel.value = LANGS.some(function (l) { return l[0] === lang; }) ? lang : "en";
    // A language picked on another tool carries over: Google reads the cookie.
    if (lang !== "en" && typeof window.setLang !== "function") loadTranslate();

    tzSel.addEventListener("change", function () {
      choice = tzSel.value; writeChoice(choice);
      tz = resolveTZ(choice); writeTZ(tz); labelAuto(); tick();
      if (typeof window.setDispTZ === "function") window.setDispTZ(tz);
      window.dispatchEvent(new CustomEvent("ft:tz", { detail: tz }));
    });
    langSel.addEventListener("change", function () { applyLang(langSel.value); });
    if (typeof window.setDispTZ === "function") window.setDispTZ(tz);

    // --- State Coverage pop-up: one map page (/state-coverage), framed. ---
    var frame = null;
    var closeBtn = el("button", { class: "cov-x", type: "button", "aria-label": "Close", text: "×" });
    var card = el("div", { class: "cov-card", role: "dialog", "aria-label": "State Coverage Map" }, [
      el("div", { class: "cov-head" }, [
        el("div", {}, [
          el("div", { class: "cov-title", text: "State Coverage Map" }),
          el("div", { class: "cov-sub", text: "Backend state rules for Level Debt, Elite Legal Practice, and Keystone Consumer Services." })
        ]),
        closeBtn
      ])
    ]);
    var veil = el("div", { class: "cov-veil", hidden: "" }, [card]);
    root.appendChild(veil);

    function openCov() {
      if (!frame) {
        frame = el("iframe", { class: "cov-frame", title: "State Coverage Map", src: "/state-coverage" });
        card.appendChild(frame);
      }
      veil.hidden = false;
    }
    function closeCov() { veil.hidden = true; }
    covBtn.addEventListener("click", function (e) { e.stopPropagation(); veil.hidden ? openCov() : closeCov(); });
    closeBtn.addEventListener("click", closeCov);
    veil.addEventListener("click", function (e) { if (e.target === veil) closeCov(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeCov(); });
    window.addEventListener("message", function (e) {
      var d = e.data;
      if (!d || d.type !== "ft-use-state" || !/^[A-Z]{2}$/.test(d.code || "")) return;
      if (frame && e.source !== frame.contentWindow) return;
      closeCov();
      if (typeof window.ftUseState === "function") window.ftUseState(d.code);
      else location.href = "/?state=" + d.code;
    });
    window.FTToolkit = window.FTToolkit || {};
    window.FTToolkit.openCoverage = openCov;
    window.FTToolkit.closeCoverage = closeCov;
    document.documentElement.classList.add("ft-toolkit-meta");

    var metaBox = el("div", { class: "meta" }, [covBtn, tzBox]);
    metaBox.langSel = langSel;
    return metaBox;
  }

  // ── AI Assistant widget ───────────────────────────────────────────────
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  // Small, safe markdown: escape first, then **bold**, _italic_, bullets.
  function md(text) {
    var lines = escapeHtml(text).split(/\n/), out = [], list = false;
    lines.forEach(function (l) {
      var b = l.match(/^\s*[-•*]\s+(.*)$/);
      if (b) { if (!list) { out.push("<ul>"); list = true; } out.push("<li>" + b[1] + "</li>"); return; }
      if (list) { out.push("</ul>"); list = false; }
      out.push(l.trim() ? l + "<br>" : "<br>");
    });
    if (list) out.push("</ul>");
    return out.join("").replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/(^|\W)_(.+?)_(?=\W|$)/g, "$1<em>$2</em>")
      .replace(/(<br>){3,}/g, "<br><br>");
  }

  // Color-coded creditor acceptance cards, built from the server's structured
  // verdicts (never from model text), so the colors always match the rules.
  var VC = {
    accepted: ["ok", "\u2713 Accepted"], conditional: ["cond", "\u26A0 Conditions"],
    not_accepted: ["no", "\u2715 Not accepted"], none: ["na", "No rule on file"]
  };
  var VC_NAME = { "Elite Legal Practice": "Elite Legal Practice (ELP)", general: "General classification" };
  function verdictCards(list) {
    return (list || []).map(function (v) {
      var rows = (v.backends || []).map(function (r) {
        var k = VC[r.status] || VC.none;
        var note = r.note || (r.status === "none" ? "Not listed for this backend \u2014 ask backend support." : "");
        var old = r.older ? '<div class="vc-old">Older list said: ' + escapeHtml((VC[r.older.status] || VC.none)[1].replace(/^\S+\s/, "")) +
          (r.older.note ? " \u2014 " + escapeHtml(r.older.note) : "") + " (newest list wins)</div>" : "";
        return '<div class="vc-r ' + k[0] + '"><div class="vc-top"><span class="vc-pill vc-' + k[0] + '">' + escapeHtml(r.label || k[1]) + "</span>" +
          '<span class="vc-b">' + escapeHtml(VC_NAME[r.backend] || r.backend) + "</span></div>" +
          (note ? '<div class="vc-n">' + escapeHtml(note) + "</div>" : "") + old + "</div>";
      }).join("");
      return '<div class="vc"><div class="vc-h">' + escapeHtml(v.name) + "</div>" + rows + "</div>";
    }).join("");
  }

  function buildAssistant(root, data) {
    var level = String(data.user.role || "agent");
    var onRouter = function () { return !!(window.FTRouter && window.FTRouter.getDeal); };
    var history = [];

    var fab = el("button", { class: "ai-fab", type: "button", title: "AI Assistant" }, [
      el("span", { text: "✦" }), el("span", { text: "AI Assistant" })
    ]);
    var closeBtn = el("button", { class: "ai-x", type: "button", "aria-label": "Close", text: "×" });
    var lvlTag = el("span", { class: "lvl", text: level });
    var head = el("div", { class: "ai-head" }, [
      el("div", {}, [
        el("div", { class: "t" }, [document.createTextNode("AI Assistant"), lvlTag]),
        el("div", { class: "s", text: "Creditors, states, program rules, scripts — ask anything." })
      ]),
      closeBtn
    ]);
    var log = el("div", { class: "ai-log", "aria-live": "polite" });
    var chips = el("div", { class: "ai-chips" });
    var input = el("textarea", { class: "ai-in", rows: "1", placeholder: "e.g. Is Mariner Finance accepted?" });
    var send = el("button", { class: "ai-send", type: "button", text: "Ask" });
    var form = el("div", { class: "ai-form" }, [input, send]);
    var panel = el("div", { class: "ai-panel", hidden: "", role: "dialog", "aria-label": "AI Assistant" }, [head, log, chips, form]);
    root.appendChild(fab);
    root.appendChild(panel);

    function say(role, html) {
      var m = el("div", { class: "ai-msg " + role });
      m.innerHTML = html;
      log.appendChild(m);
      log.scrollTop = log.scrollHeight;
      return m;
    }
    function chip(text, q) {
      var c = el("button", { class: "ai-chip", type: "button", text: text });
      c.addEventListener("click", function () {
        if (q) { input.value = q; ask(); } else { input.value = ""; input.placeholder = text; input.focus(); }
      });
      chips.appendChild(c);
    }
    function setChips() {
      chips.innerHTML = "";
      chip("Look up a creditor");
      if (onRouter()) {
        chip("Add creditors from my notes", null);
        chip("Check this deal", "Check this deal: any creditor, state or debt-type problems for each backend?");
      } else {
        chip("Which states are blacked out?", "Which states are blacked out for each backend?");
      }
    }

    function open() {
      panel.hidden = false; fab.hidden = true; setChips();
      if (!log.childNodes.length) {
        say("a", md("Hi " + (data.user.name ? data.user.name.split(" ")[0] : "there") + " — ask me about any creditor, debt type, state or program rule." +
          (onRouter() ? "\n\nOn the Router you can also paste call notes like _Capital One 5000, Discover 3,200, medical 800_ and I'll put those creditors on the deal." : "")));
      }
      setTimeout(function () { input.focus(); }, 30);
    }
    function close() { panel.hidden = true; fab.hidden = false; }
    fab.addEventListener("click", function (e) { e.stopPropagation(); open(); });
    closeBtn.addEventListener("click", close);

    function ask() {
      var q = input.value.trim();
      if (!q || send.disabled) return;
      input.value = "";
      say("u", escapeHtml(q).replace(/\n/g, "<br>"));
      history.push({ role: "user", content: q });
      var wait = say("a wait", "Thinking…");
      send.disabled = true;
      var ctx = { page: onRouter() ? "router" : "other", path: location.pathname };
      if (onRouter()) { try { ctx.deal = window.FTRouter.getDeal(); } catch (e) {} }
      fetch("/api/assistant", {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json", accept: "application/json" },
        body: JSON.stringify({ messages: history.slice(-10), context: ctx })
      }).then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
        .then(function (j) {
          wait.remove();
          if (!j || !j.ok) { say("a", md((j && j.error) || "Something went wrong — try again.")); return; }
          if (j.level && j.level !== level) { level = j.level; lvlTag.textContent = level; }
          var html = verdictCards(j.verdicts) + md(j.answer || "");
          if (j.sources && j.sources.length) {
            html += '<div class="src">Sources: ' + j.sources.map(function (s) {
              return s.url ? '<a href="' + escapeHtml(s.url) + '" target="_blank" rel="noopener">' + escapeHtml(s.title) + "</a>" : escapeHtml(s.title);
            }).join(" · ") + (j.mode === "lookup" ? " · <em>quick lookup</em>" : "") + "</div>";
          }
          say("a", html);
          history.push({ role: "assistant", content: j.answer || "" });
          if (j.actions && j.actions.length && onRouter() && window.FTRouter.applyActions) {
            try { window.FTRouter.applyActions(j.actions); } catch (e) { if (window.console) console.warn("[ft-assistant]", e); }
          }
        })
        .catch(function () { wait.remove(); say("a", "Couldn't reach the assistant — check your connection."); })
        .then(function () { send.disabled = false; input.focus(); });
    }
    send.addEventListener("click", ask);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(); }
    });

    window.FTToolkit = window.FTToolkit || {};
    window.FTToolkit.openAssistant = open;
    window.FTToolkit.askAssistant = function (q) { open(); input.value = q; ask(); };
    // A page can lift the button above its own floating buttons and/or open
    // it docked by default: window.FT_ASSISTANT = { bottom: 130, open: true }.
    var cfg = window.FT_ASSISTANT || {};
    if (cfg.bottom) root.host.style.setProperty("--ai-bottom", cfg.bottom + "px");
    if (cfg.width) panel.style.width = Math.max(320, Math.min(520, cfg.width)) + "px";
    if (cfg.open) open();
  }

  /* ─────────────────────────────────────────────────────────────────────────
     BACKEND HOURS — open / closed, judged in the backend's own time zone.
     hours = { tz, schedule: [{ days: [0-6], windows: [["HH:MM","HH:MM"]] }] }
     ───────────────────────────────────────────────────────────────────────── */
  var DAY_ABBR = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  function toMin(t) { var p = t.split(":"); return (+p[0]) * 60 + (+p[1]); }
  function fmtTime(t) {
    var p = t.split(":"), h = +p[0], m = p[1];
    return ((h % 12) || 12) + ":" + m + " " + (h < 12 ? "AM" : "PM");
  }
  function nowInZone(tz) {
    var parts = new Intl.DateTimeFormat("en-US", {
      timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date());
    var wd = "", h = 0, m = 0;
    parts.forEach(function (p) {
      if (p.type === "weekday") wd = p.value;
      if (p.type === "hour") h = +p.value % 24;
      if (p.type === "minute") m = +p.value;
    });
    return { day: DAY_ABBR.indexOf(wd), min: h * 60 + m };
  }
  function windowsFor(hours, day) {
    var out = [];
    (hours.schedule || []).forEach(function (r) {
      if (r.days.indexOf(day) > -1) out = out.concat(r.windows);
    });
    out.sort(function (a, b) { return toMin(a[0]) - toMin(b[0]); });
    return out;
  }
  /* "Mon–Fri 6:00 AM–6:30 PM · Sat 8:00 AM–4:30 PM · Sun Closed (PT)" */
  function hoursSummary(hours) {
    var rows = [], i = 0;
    var key = function (d) { return windowsFor(hours, d).map(function (w) { return w.join("-"); }).join("|"); };
    var order = [1, 2, 3, 4, 5, 6, 0];
    while (i < order.length) {
      var j = i;
      while (j + 1 < order.length && key(order[j + 1]) === key(order[i])) j++;
      var wins = windowsFor(hours, order[i]);
      var label = i === j ? DAY_ABBR[order[i]] : DAY_ABBR[order[i]] + "–" + DAY_ABBR[order[j]];
      rows.push(label + " " + (wins.length
        ? wins.map(function (w) { return fmtTime(w[0]) + "–" + fmtTime(w[1]); }).join(", ")
        : "Closed"));
      i = j + 1;
    }
    return rows.join(" · ") + " (" + (zoneAbbr(hours.tz) || hours.tz) + ")";
  }
  /* { open, text } — text is "Open now · until 6:30 PM" or "Closed · opens Mon 6:00 AM". */
  function hoursStatus(hours) {
    var n = nowInZone(hours.tz);
    var today = windowsFor(hours, n.day);
    for (var i = 0; i < today.length; i++) {
      if (n.min >= toMin(today[i][0]) && n.min < toMin(today[i][1])) {
        return { open: true, text: "Open now · until " + fmtTime(today[i][1]) };
      }
    }
    for (var k = 0; k < 8; k++) {
      var d = (n.day + k) % 7, wins = windowsFor(hours, d);
      for (var w = 0; w < wins.length; w++) {
        if (k === 0 && toMin(wins[w][0]) <= n.min) continue;
        var when = k === 0 ? "today" : k === 1 ? "tomorrow" : DAY_ABBR[d];
        return { open: false, text: "Closed · opens " + when + " " + fmtTime(wins[w][0]) };
      }
    }
    return { open: false, text: "Closed" };
  }
  var hoursTimer = null;
  function startHoursTimer(fn) {
    if (hoursTimer) clearInterval(hoursTimer);
    hoursTimer = setInterval(fn, 30000);
  }

  function mount(data) {
    var host = el("div", { id: "ft-toolkit" });
    document.body.appendChild(host);
    var root = host.attachShadow({ mode: "open" });
    root.appendChild(el("style", { text: CSS }));

    var groups = toGroups(data);

    // --- current tool name, for the bar ---
    var current = null;
    groups.forEach(function (g) {
      g.tools.forEach(function (t) { if (isHere(t.href)) current = t; });
    });
    // Reference pages hang off a Backend Support row rather than sitting in
    // the tool list, so name them here too — otherwise the bar goes blank on
    // a page the menu can plainly reach.
    (data.support || []).forEach(function (s) {
      if (s.page && isHere(s.page.href)) {
        current = { label: s.page.title || s.page.label };
      }
    });

    // --- tools popover ---
    var collapsed = readCollapsed();
    var pop = el("div", { class: "pop", role: "menu", hidden: "" });

    groups.forEach(function (g) {
      var holdsCurrent = g.tools.some(function (t) { return isHere(t.href); });
      // A group is open unless it was closed by hand — and the group holding
      // the current page is always open, so you can see where you are.
      var open = holdsCurrent || !collapsed[g.key];

      var list = el("div", { class: "glist", role: "group" });
      list.appendChild(el("div", { class: "thead", "aria-hidden": "true" }, [
        el("span", { text: "Tool" }), el("span", { text: "What It Does" }),
      ]));
      g.tools.forEach(function (t) {
        var titleKids = [];
        if (t.logo) {
          titleKids.push(el("span", {
            class: "logo-badge",
            style: "background:" + t.logo.color + ";",
            text: t.logo.initials,
          }));
        }
        titleKids.push(el("span", { text: t.label }));
        var title = el("div", { class: "t" }, titleKids);
        if (t.wip) title.appendChild(el("span", { class: "tag", text: "WIP" }));
        var itemClass = "item" + (t.flagship ? " flagship" : "");
        var itemStyle = t.flagship && t.logo ? "--flagship-color:" + t.logo.color + ";" : null;
        var item = el("a", {
          class: itemClass, href: t.href, role: "menuitem", style: itemStyle,
          "aria-current": isHere(t.href) ? "page" : null,
        }, [title]);
        if (t.blurb) item.appendChild(el("div", { class: "b", text: t.blurb }));
        list.appendChild(item);
      });
      if (!open) list.hidden = true;

      // Backend Support — a nested, collapsible sub-group inside Admins only.
      // Same collapsed/expanded persistence pattern as the top-level groups,
      // under its own storage key so opening one never touches the other.
      if (g.admin && data.support && data.support.length) {
        // Collapsed by default; opens only once someone has opened it by
        // hand, and then stays however they last left it.
        var subOpen = collapsed["backend-support"] === false;
        var slist = el("div", { class: "slist", role: "group" });
        var hoursRows = [];
        function paintHours() {
          hoursRows.forEach(function (h) {
            var st = hoursStatus(h.hours);
            h.nowEl.textContent = st.text;
            h.hrs.className = "shrs " + (st.open ? "open" : "closed");
            if (h.row) h.row.className = "sitem " + (st.open ? "is-open" : "is-closed");
          });
        }
        data.support.forEach(function (s) {
          var kids = [];
          if (s.logo) {
            kids.push(el("span", {
              class: "logo-badge",
              style: "background:" + s.logo.color + ";",
              text: s.logo.initials,
            }));
          }
          var info = el("span", { class: "sinfo" }, [el("span", { text: s.label })]);
          var chatClass = "sitem";
          if (s.hours && validTZ(s.hours.tz)) {
            var dot = el("span", { class: "sdot", "aria-hidden": "true" });
            var nowEl = el("span", { class: "snow" });
            var schEl = el("span", { class: "ssch", text: hoursSummary(s.hours) });
            var hrs = el("span", { class: "shrs" }, [dot, el("span", { class: "stxt" }, [nowEl, schEl])]);
            info.appendChild(hrs);
            hoursRows.push({ hours: s.hours, row: null, hrs: hrs, nowEl: nowEl });
          }
          kids.push(info);
          if (s.blurb) kids.push(el("span", { class: "sb", text: s.blurb }));
          var chat = el("a", {
            class: chatClass, href: s.href, role: "menuitem", target: "_blank", rel: "noopener",
          }, kids);
          if (s.hours && hoursRows.length) hoursRows[hoursRows.length - 1].row = chat;
          if (!s.page) { slist.appendChild(chat); return; }
          // Internal page, so it opens in place — nesting it inside the chat
          // anchor would be invalid markup, hence the wrapping row.
          var page = el("a", {
            class: "spage", href: s.page.href, role: "menuitem",
            title: s.page.title || s.page.label,
            "aria-label": s.label + " — " + (s.page.title || s.page.label),
            "aria-current": isHere(s.page.href) ? "page" : null,
            text: s.page.label,
          });
          slist.appendChild(el("div", { class: "srow" }, [chat, page]));
        });
        if (!subOpen) slist.hidden = true;
        paintHours();
        if (hoursRows.length) startHoursTimer(paintHours);

        var shead = el("button", {
          class: "shead", type: "button", "aria-expanded": subOpen ? "true" : "false",
        }, [
          icon("support"),
          el("span", { class: "sname", text: "Backend Support" }),
          el("span", { class: "scaret" }),
        ]);
        shead.addEventListener("click", function (e) {
          e.stopPropagation();
          var nowOpen = slist.hidden;
          slist.hidden = !nowOpen;
          shead.setAttribute("aria-expanded", nowOpen ? "true" : "false");
          collapsed["backend-support"] = !nowOpen;
          writeCollapsed(collapsed);
        });

        list.appendChild(el("div", { class: "subgroup" }, [shead, slist]));
      }

      var head = el("button", {
        class: "ghead", type: "button", "aria-expanded": open ? "true" : "false",
      }, [
        icon(g.admin ? "admins" : "agents"),
        el("span", { class: "gname", text: g.name }),
        el("span", { class: "gcount", text: String(g.tools.length) }),
        el("span", { class: "grule" }),
        el("span", { class: "gcaret" }),
      ]);

      head.addEventListener("click", function (e) {
        e.stopPropagation();
        var nowOpen = list.hidden;
        list.hidden = !nowOpen;
        head.setAttribute("aria-expanded", nowOpen ? "true" : "false");
        collapsed[g.key] = !nowOpen;
        writeCollapsed(collapsed);
      });

      pop.appendChild(el("div", { class: "group" + (g.admin ? " admin" : " agent") }, [head, list]));
    });

    var toolsBtn = el("button", {
      class: "trigger hl", type: "button", "aria-expanded": "false", "aria-haspopup": "menu",
    }, [el("span", { text: "Tools" }), el("span", { class: "caret" })]);

    // --- account popover ---
    var who = el("div", { class: "who" }, [
      el("div", { class: "n", text: data.user.name || data.user.email }),
      el("div", { class: "e", text: data.user.email }),
      el("span", { class: "role", text: data.user.role }),
    ]);
    var signout = el("button", { class: "signout", type: "button", text: "Sign out" });
    var accPop = el("div", { class: "pop", hidden: "" }, [who, signout]);

    var accBtn = el("button", {
      class: "trigger", type: "button", "aria-expanded": "false", "aria-haspopup": "menu",
      "aria-label": "Account",
    }, [
      el("span", { class: "avatar", text: initials(data.user.name, data.user.email) }),
      el("span", { class: "caret" }),
    ]);

    // --- bar ---
    var crmLink = el("a", {
      class: "chip crm", href: data.crm.href, target: "_blank", rel: "noopener",
      title: "Open " + data.crm.label,
    }, [el("span", { class: "ico" }), el("span", { class: "label-crm", text: "CRM" })]);
    // Static, trusted SVG (never API data): a phone handset.
    crmLink.firstChild.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>';
    var metaBox = buildMeta(root, data);
    var bar = el("div", { class: "bar" }, [
      // Brand always returns to "/" — the Router, which is where signing in
      // lands you too. One home, reachable from every tool.
      el("a", { class: "brand", href: "/", title: "Funding Tier Tools — Router" }, [
        el("img", { class: "logo", src: "https://assets.cdn.filesafe.space/S4ztIlDxBovAboldwbOR/media/68783cf82035bab4d790ae7e.png", alt: "Funding Tier" }),
        el("span", { class: "bsep" }),
        el("span", { class: "wordmark", text: "Tools" }),
      ]),
      el("div", { class: "sep" }),
      el("div", { class: "here", text: current ? current.label : "" }),
      el("div", { class: "spacer" }),
      metaBox,
      toolsBtn,
      crmLink,
      accBtn,
      metaBox.langSel,
    ]);

    root.appendChild(bar);
    root.appendChild(pop);
    root.appendChild(accPop);
    try { buildAssistant(root, data); }
    catch (e) { if (window.console) console.warn("[ft-toolkit] assistant:", e); }

    // --- open/close ---
    function place(popup, trigger) {
      // Narrow screens get the full-width treatment from CSS. Setting inline
      // positions here would beat the media query and pin it to one side.
      if (window.innerWidth <= 640) {
        popup.style.left = "";
        popup.style.right = "";
        return;
      }
      var r = trigger.getBoundingClientRect();
      popup.style.left = "auto";
      popup.style.right = Math.max(8, window.innerWidth - r.right) + "px";
    }
    function close(popup, trigger) {
      popup.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
    }
    function closeAll() { close(pop, toolsBtn); close(accPop, accBtn); }
    function toggle(popup, trigger) {
      var open = popup.hidden;
      closeAll();
      if (open) {
        place(popup, trigger);
        popup.hidden = false;
        trigger.setAttribute("aria-expanded", "true");
      }
    }

    toolsBtn.addEventListener("click", function (e) { e.stopPropagation(); toggle(pop, toolsBtn); });
    accBtn.addEventListener("click", function (e) { e.stopPropagation(); toggle(accPop, accBtn); });
    root.addEventListener("click", function (e) { e.stopPropagation(); });
    document.addEventListener("click", closeAll);
    window.addEventListener("resize", closeAll);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeAll();
    });

    signout.addEventListener("click", function () {
      signout.textContent = "Signing out…";
      fetch("/api/auth/signout", { headers: { accept: "application/json" } })
        .catch(function () {})
        .then(function () { location.href = "/login"; });
    });

    // Push the page down rather than sitting on top of it. Tools that already
    // have their own fixed header will need their offset nudged by HEIGHT.
    document.documentElement.style.setProperty("--ft-toolkit-height", HEIGHT + "px");
    var pad = parseFloat(getComputedStyle(document.body).paddingTop) || 0;
    document.body.style.paddingTop = pad + HEIGHT + "px";
  }


  /* ─────────────────────────────────────────────────────────────────────────
     HERO BAND
     The same band ToolShell renders in the two Next apps, for the pages that
     are plain HTML. Shadow DOM again, so a page's own CSS cannot reach in and
     the band's cannot leak out — but the host sits in normal flow rather than
     fixed, so it pushes content rather than covering it.

     A page opts in by declaring, before this script loads:

       window.FT_TOOL = {
         eyebrow: "ADMIN · PAYOUT TIMING",
         title:   "Billable Payout Simulator",
         subtitle:"…",
         badge:   { text: "ADMIN ONLY" },        // optional; style defaults to mode
         metrics: [{ label, value, accent }],    // optional
         slotSelector: "#hero-controls"          // optional: an existing element
       };                                        // is projected into the band

     `mode` is never declared by the page — it comes from the same /api/me role
     this script already reads for the tool menu, so the chrome cannot disagree
     with itself about who is looking.
     ───────────────────────────────────────────────────────────────────────── */

  var HERO_CSS = `
    /* flow-root, not block: a slotted element's own margin would otherwise
       collapse out through the host and push the whole band down the page. */
    :host { display: flow-root; }
    .hero {
      position: relative; overflow: hidden;
      font-family: -apple-system, "Inter", Segoe UI, Helvetica, Arial, sans-serif;
      background:
        radial-gradient(120% 140% at 88% -20%, #17435a 0%, transparent 58%),
        radial-gradient(90% 110% at -10% 115%, rgba(20,184,166,0.22) 0%, transparent 62%),
        linear-gradient(150deg, #0b1622 0%, #0e1e2b 60%, #0e1e2b 100%);
      padding: 30px 28px 26px;
      border-bottom: 1px solid rgba(255,255,255,0.09);
    }
    .hero::before {
      content: ""; position: absolute; pointer-events: none;
      top: -45%; right: -20%; width: 65%; height: 170%;
      background: radial-gradient(closest-side, #3d7f9c, transparent);
      opacity: 0.16; filter: blur(60px);
    }
    .top { position: relative; display: flex; align-items: center; justify-content: space-between;
           gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
    .eyebrow { display: flex; align-items: center; gap: 8px; }
    .eyebrowIcon { width: 20px; height: 20px; border-radius: 6px; background: rgba(255,255,255,0.08);
                   display: flex; align-items: center; justify-content: center; font-size: 11px; }
    .eyebrowText { font-size: 11.5px; font-weight: 700; letter-spacing: 0.02em;
                   color: rgba(245,248,247,0.86); text-shadow: 0 1px 2px rgba(0,0,0,0.35); }
    .badge { font-size: 10.5px; font-weight: 700; padding: 4px 10px; border-radius: 999px; letter-spacing: 0.02em; }
    .badge.admin { background: rgba(61,220,111,0.16); color: #3ddc6f; border: 1px solid rgba(61,220,111,0.4); }
    .badge.agent { background: rgba(61,157,255,0.16); color: #3d9dff; border: 1px solid rgba(61,157,255,0.4); }
    .badge.wip   { background: rgba(245,165,36,0.15); color: #f5a524; border: 1px solid rgba(245,165,36,0.3); }
    h1 { position: relative; font-size: 25px; font-weight: 700; color: #f5f8f7; margin: 0 0 6px; letter-spacing: -0.01em; }
    p  { position: relative; font-size: 13.5px; color: rgba(245,248,247,0.86); max-width: 600px;
         line-height: 1.5; margin: 0 0 18px; text-shadow: 0 1px 2px rgba(0,0,0,0.3); }
    .slot { position: relative; margin-top: 4px; }
    .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; }
    .metric { background: rgba(255,255,255,0.045); border: 1px solid rgba(255,255,255,0.1);
              border-radius: 8px; padding: 12px 14px; border-left: 2px solid #3d7f9c; }
    .mlabel { font-size: 10px; font-weight: 800; letter-spacing: 0.04em; color: rgba(245,248,247,0.68);
              margin-bottom: 6px; text-shadow: 0 1px 2px rgba(0,0,0,0.4); }
    .mvalue { font-size: 19px; font-weight: 700; color: #f5f8f7; }
    .hero[data-mode="admin"] .eyebrowIcon, .hero[data-mode="admin"] .accent { color: #3ddc6f; }
    .hero[data-mode="agent"] .eyebrowIcon, .hero[data-mode="agent"] .accent { color: #3d9dff; }
    .hero[data-mode="admin"] .metric { border-left-color: #3ddc6f; }
    .hero[data-mode="agent"] .metric { border-left-color: #3d9dff; }
    @media (max-width: 640px) { .hero { padding: 22px 16px 20px; } }
  `;

  function mountHero(data) {
    var cfg = window.FT_TOOL;
    if (!cfg || !cfg.title) return;   // pages opt in; silence otherwise

    var mode = isAdminish(data.user && data.user.role) ? "admin" : "agent";

    var host = el("div", { id: "ft-hero" });
    // First child of body, so it lands directly under the fixed bar. The
    // inline style is belt and braces for the same margin-collapse problem:
    // the shadow root's :host rule cannot contain a margin that escapes
    // before the shadow tree is attached.
    host.style.display = "flow-root";
    document.body.insertBefore(host, document.body.firstChild);
    var root = host.attachShadow({ mode: "open" });
    root.appendChild(el("style", { text: HERO_CSS }));

    var hero = el("div", { class: "hero" });
    hero.setAttribute("data-mode", mode);

    var top = el("div", { class: "top" });
    var eye = el("div", { class: "eyebrow" });
    eye.appendChild(el("div", { class: "eyebrowIcon", text: "\u25C6" }));
    eye.appendChild(el("span", { class: "eyebrowText", text: cfg.eyebrow || "" }));
    top.appendChild(eye);
    if (cfg.badge && cfg.badge.text) {
      top.appendChild(el("span", {
        class: "badge " + (cfg.badge.style || mode),
        text: cfg.badge.text,
      }));
    }
    hero.appendChild(top);

    hero.appendChild(el("h1", { text: cfg.title }));
    if (cfg.subtitle) hero.appendChild(el("p", { text: cfg.subtitle }));

    if (cfg.metrics && cfg.metrics.length) {
      var grid = el("div", { class: "metrics" });
      cfg.metrics.forEach(function (m) {
        var c = el("div", { class: "metric" });
        c.appendChild(el("div", { class: "mlabel", text: m.label }));
        c.appendChild(el("div", { class: "mvalue" + (m.accent ? " accent" : ""), text: m.value }));
        grid.appendChild(c);
      });
      hero.appendChild(el("div", { class: "slot" })).appendChild(grid);
    }

    /* A page with live controls keeps them: the existing element is projected
       into the band through a slot, so its own scripts and event listeners
       carry on working against the same nodes. Nothing is cloned or rebuilt. */
    if (cfg.slotSelector) {
      var live = document.querySelector(cfg.slotSelector);
      if (live) {
        live.setAttribute("slot", "live");
        var wrap = el("div", { class: "slot" });
        wrap.appendChild(el("slot", { name: "live" }));
        hero.appendChild(wrap);
        host.appendChild(live);
      }
    }

    root.appendChild(hero);
  }

  function start() {
    fetch("/api/me", { headers: { accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        // Not signed in, or the endpoint is unavailable — show nothing rather
        // than an empty shell. Middleware will have redirected anyone who
        // needed a session to reach this page in the first place.
        if (data && data.ok && data.user) {
          mount(data);
          // The band is decoration; a page that misconfigures it should still
          // render. The outer catch would swallow this silently otherwise.
          try { mountHero(data); }
          catch (e) { if (window.console) console.warn("[ft-toolkit] hero:", e); }
        }
      })
      .catch(function (e) {
        // Was silent. A header that fails to render is worth a console line —
        // it is the difference between "the API is down" and "we shipped a bug".
        if (window.console) console.warn("[ft-toolkit]", e);
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();

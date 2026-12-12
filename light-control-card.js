/*
 * Light Control Card for Home Assistant
 * Compact lights in sections (tiles or list) with a down arrow that opens
 * brightness, color temperature and color controls for lights that support
 * them, plus optional select / input_select dropdowns.
 * Single file, no build step, no dependencies.
 */
const CARD_VERSION = '1.0.0';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
const COLOR_MODES = ['hs', 'xy', 'rgb', 'rgbw', 'rgbww'];
const DEFAULT_COLORS = ['#ffd7a1', '#ef4444', '#fb923c', '#22c55e', '#3b82f6', '#a78bfa', '#ec4899'];
const hexToRgb = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(h); return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null; };
const rgbToHex = (c) => `#${c.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('')}`;

const BULB = '<svg viewBox="0 0 24 24"><path class="g" d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/><path d="M9.5 18.5h5M10.5 21h3"/></svg>';
const ARROW = '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>';

const STYLE = `
:host{display:block}
ha-card{overflow:hidden;container-type:inline-size;background:var(--ha-card-background,var(--card-background-color,transparent));color:var(--primary-text-color);line-height:1.4}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;padding:0}
.sec{--chip:var(--secondary-background-color,rgba(127,127,127,.15));--t:var(--primary-color,#03a9f4)}
.bright .sec{--t:#03a9f4}
.sec+.sec{border-top:1px solid var(--divider-color)}
.sh{display:flex;align-items:center;justify-content:space-between;padding:8px 12px 2px}
.sh small{color:var(--secondary-text-color);font-size:10px;line-height:12px;text-transform:uppercase;letter-spacing:.04em}
.tab{background:var(--chip);color:var(--secondary-text-color);border-radius:999px;padding:2px 10px;font-size:10px;line-height:12px;text-transform:uppercase;letter-spacing:.04em}
.L{--c:var(--state-light-active-color,#f6b94a)}
.bright .L{--c:#fbbf24}
.L.off,.L.na{--c:var(--disabled-text-color,#9a9da6)}
.bright .L.off,.bright .L.na{--c:#9a9da6}
.bd{width:32px;height:32px;border-radius:50%;background:var(--c);display:grid;place-items:center;flex:none;color:#111;transition:background .3s}
.bd svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.L.on .bd svg .g{fill:currentColor;fill-opacity:.25}
.name{font-size:14px;font-weight:700;line-height:1.1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pill{display:inline-block;max-width:100%;white-space:nowrap;padding:0 8px;border-radius:999px;font-size:11px;line-height:17px;background:color-mix(in srgb,var(--c) 20%,transparent);color:var(--c)}
.bright .pill{background:var(--c);color:#111;font-weight:600}
.chev{width:26px;height:26px;flex:none;border-radius:50%;display:grid;place-items:center}
.chev svg{width:18px;height:18px;stroke:var(--secondary-text-color);fill:none;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;transition:transform .25s}
.chev.open svg{transform:rotate(180deg)}
.chev:disabled{opacity:.3;cursor:default}
.sp{width:26px;flex:none}
.tiles{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:4px 12px 8px}
.tile{display:flex;align-items:center;gap:8px;background:var(--chip);border-radius:12px;padding:6px 4px 6px 8px;min-width:0;cursor:pointer}
.tile .t{min-width:0;flex:1;display:flex;flex-direction:column;align-items:flex-start;gap:2px}
.tile.off .name,.tile.na .name{opacity:.8}
.rows{padding:2px 0 4px}
.lr{display:flex;align-items:center;gap:10px;padding:5px 8px 5px 12px;cursor:pointer}
.lr .name{flex:1;min-width:0;font-size:15px}
.sw{width:44px;height:26px;border-radius:13px;background:var(--switch-unchecked-track-color,var(--chip));position:relative;flex:none;transition:background .25s}
.sw::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0004;transition:transform .25s,background .25s}
.L.on .sw{background:color-mix(in srgb,var(--t) 32%,transparent)}
.L.on .sw::after{transform:translateX(18px);background:var(--t)}
.bright .L.on .sw{background:var(--t)}
.bright .L.on .sw::after{background:#fff}
.xp{background:var(--chip);border-radius:12px;padding:8px 10px;display:flex;flex-direction:column;gap:6px;animation:pop .2s ease}
@keyframes pop{from{opacity:0;transform:translateY(-4px)}}
.rows .xp{margin:0 12px 6px}.tiles .xp{grid-column:1/-1}
.xr{display:grid;grid-template-columns:76px 1fr 44px;gap:8px;align-items:center}
.xr small{color:var(--secondary-text-color);font-size:10px;line-height:12px;text-transform:uppercase;letter-spacing:.04em;white-space:nowrap}
.xr b{font-size:13px;font-weight:500;text-align:right;white-space:nowrap}
.xr input{display:block;width:100%;height:22px;margin:0;cursor:pointer;-webkit-appearance:none;appearance:none;background:transparent}
.xr input::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:linear-gradient(to right,var(--c) var(--p,100%),var(--card-background-color,#fff) var(--p,100%))}
.xr input::-webkit-slider-thumb{-webkit-appearance:none;width:20px;height:20px;border-radius:50%;background:var(--c);margin-top:-7px;box-shadow:0 1px 3px #0004}
.xr input.ct::-webkit-slider-runnable-track{background:linear-gradient(90deg,#ffb25b,#fff3dc,#cfe3ff)}
.xr input.ct::-webkit-slider-thumb{background:#fff;border:2px solid #888}
.xr input::-moz-range-track{height:6px;border-radius:3px;background:var(--card-background-color,#fff)}
.xr input::-moz-range-progress{height:6px;border-radius:3px;background:var(--c)}
.xr input::-moz-range-thumb{width:20px;height:20px;border:0;border-radius:50%;background:var(--c)}
.xr input.ct::-moz-range-track{background:linear-gradient(90deg,#ffb25b,#fff3dc,#cfe3ff)}
.sws{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.swc{width:22px;height:22px;border-radius:50%;border:2px solid transparent;box-shadow:0 0 0 1px #0002}
.swc.act{border-color:var(--card-background-color,#fff);box-shadow:0 0 0 2px var(--primary-text-color)}
.xs{padding:0 12px 8px;display:flex;flex-direction:column;gap:6px}
.sel{display:block;background:var(--chip);border-radius:12px;padding:6px 10px}
.sel small{display:block;color:var(--secondary-text-color);font-size:10px;line-height:1.4;text-transform:uppercase;letter-spacing:.04em}
.sel select{width:100%;background:none;border:0;color:var(--primary-text-color);font:inherit;font-weight:500;padding:0;appearance:none;-webkit-appearance:none;cursor:pointer;outline:none}
.sel select option{background:var(--card-background-color,#fff);color:var(--primary-text-color)}
.empty{padding:12px;color:var(--secondary-text-color);text-align:center}
@container (max-width:410px){.sh,.tiles,.xs{padding-left:10px;padding-right:10px}.lr{padding-left:10px}.rows .xp{margin:0 10px 6px}.xr{grid-template-columns:68px 1fr 40px}}
`;

class LightControlCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._open = null;
    this._pend = {};
    this._timers = {};
    this._drag = false;
    this._dirty = false;
    const r = this.shadowRoot;
    r.addEventListener('click', (e) => this._onClick(e));
    r.addEventListener('input', (e) => this._onInput(e));
    r.addEventListener('change', (e) => this._onChange(e));
    r.addEventListener('focusout', () => setTimeout(() => this._flush(), 150));
  }

  static getStubConfig(_hass, entities) {
    return { sections: [{ title: 'Lights', lights: (entities || []).filter((e) => e.startsWith('light.')).slice(0, 2) }] };
  }

  static getConfigForm() {
    return {
      schema: [
        { name: 'layout', selector: { select: { mode: 'dropdown', options: [{ value: 'tiles', label: 'Tiles' }, { value: 'list', label: 'List' }] } } },
        { name: 'pill_style', selector: { select: { mode: 'dropdown', options: [{ value: 'bright', label: 'Bright' }, { value: 'soft', label: 'Soft' }] } } },
        { name: 'show_all_button', selector: { boolean: {} } },
        {
          name: 'sections',
          selector: {
            object: {
              multiple: true,
              label_field: 'title',
              fields: {
                title: { label: 'Title', selector: { text: {} } },
                lights: { label: 'Lights', selector: { entity: { multiple: true, domain: 'light' } } },
                selects: { label: 'Dropdowns', selector: { entity: { multiple: true, domain: ['select', 'input_select'] } } },
              },
            },
          },
        },
      ],
      computeLabel: (s) => s.label || s.name.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()),
    };
  }

  setConfig(config) {
    if (!config) throw new Error('Invalid configuration');
    let sections = config.sections;
    if (!sections && config.lights) sections = [{ lights: config.lights, selects: config.selects }];
    if (!Array.isArray(sections) || !sections.length) throw new Error('Specify "sections" (or a "lights" list).');
    const norm = (list, what) => (list || []).map((e, i) => {
      const o = typeof e === 'string' ? { entity: e } : e;
      if (!o || !o.entity) throw new Error(`${what}[${i}] needs an "entity".`);
      return o;
    });
    sections = sections.map((s, i) => {
      const lights = norm(s.lights, `sections[${i}].lights`);
      const selects = norm(s.selects, `sections[${i}].selects`);
      if (!lights.length && !selects.length) throw new Error(`sections[${i}] needs "lights" or "selects".`);
      return { ...s, lights, selects };
    });
    this._config = { layout: 'tiles', pill_style: 'bright', show_all_button: true, colors: DEFAULT_COLORS, ...config, sections };
    this._open = null;
    this._render();
  }

  getCardSize() { return this._config ? this._config.sections.reduce((n, s) => n + Math.ceil(s.lights.length / 2) + (s.selects.length ? 1 : 0) + 1, 0) : 1; }

  _ids() { return this._config.sections.flatMap((s) => [...s.lights, ...s.selects].map((e) => e.entity)); }

  set hass(hass) {
    const old = this._hass;
    this._hass = hass;
    if (!this._config) return;
    let changed = !old;
    this._ids().forEach((id) => {
      if (old && old.states[id] === hass.states[id]) return;
      changed = true;
      delete this._pend[id];
    });
    if (changed) this._render();
  }

  /* ---------- state helpers ---------- */
  _view(entityId) {
    const st = this._hass.states[entityId];
    if (!st) return null;
    const a = st.attributes || {};
    const p = this._pend[entityId] || {};
    const na = ['unavailable', 'unknown'].includes(st.state);
    const modes = a.supported_color_modes || [];
    const isLight = entityId.startsWith('light.');
    const dim = isLight && modes.some((m) => m !== 'onoff');
    const hasCt = isLight && modes.includes('color_temp');
    const hasColor = isLight && modes.some((m) => COLOR_MODES.includes(m));
    const on = !na && (p.on !== undefined ? p.on : st.state === 'on');
    const bRaw = num(a.brightness);
    const b = p.b !== undefined ? p.b : bRaw === null ? 100 : Math.max(1, Math.round((bRaw / 255) * 100));
    const minK = num(a.min_color_temp_kelvin) ?? (num(a.max_mireds) ? Math.round(1e6 / a.max_mireds) : 2000);
    const maxK = num(a.max_color_temp_kelvin) ?? (num(a.min_mireds) ? Math.round(1e6 / a.min_mireds) : 6500);
    const kRaw = num(a.color_temp_kelvin) ?? (num(a.color_temp) ? Math.round(1e6 / a.color_temp) : null);
    const k = p.ct !== undefined ? p.ct : Math.min(maxK, Math.max(minK, kRaw ?? Math.round((minK + maxK) / 2)));
    const rgb = p.rgb || (Array.isArray(a.rgb_color) ? a.rgb_color : null);
    const colorMode = COLOR_MODES.includes(a.color_mode);
    return { st, a, na, on, dim, hasCt, hasColor, b, minK, maxK, k, rgb, tint: on && colorMode && rgb ? rgbToHex(rgb) : null, expandable: dim && on };
  }

  _pending(id, patch) {
    this._pend[id] = { ...(this._pend[id] || {}), ...patch };
    clearTimeout(this._timers[id]);
    this._timers[id] = setTimeout(() => { delete this._pend[id]; this._render(); }, 6000);
  }

  _call(domain, service, data) { this._hass.callService(domain, service, data); }

  /* ---------- events ---------- */
  _onClick(e) {
    if (!this._hass) return;
    const t = e.target;
    const all = t.closest('[data-all]');
    if (all) {
      const s = this._config.sections[Number(all.dataset.all)];
      const ids = s.lights.map((l) => l.entity).filter((id) => this._hass.states[id] && !['unavailable', 'unknown'].includes(this._hass.states[id].state));
      const anyOn = ids.some((id) => this._view(id).on);
      const byDomain = {};
      ids.forEach((id) => { (byDomain[id.split('.')[0]] ||= []).push(id); });
      Object.entries(byDomain).forEach(([d, list]) => this._call(d, anyOn ? 'turn_off' : 'turn_on', { entity_id: list }));
      ids.forEach((id) => this._pending(id, { on: !anyOn }));
      if (s.lights.some((l) => l.entity === this._open)) this._open = null;
      this._render();
      return;
    }
    const x = t.closest('[data-x]');
    if (x) { e.stopPropagation(); const id = x.dataset.x; this._open = this._open === id ? null : id; this._render(); return; }
    const sw = t.closest('[data-c]');
    if (sw) {
      const id = sw.dataset.id;
      const rgb = hexToRgb(sw.dataset.c);
      this._call('light', 'turn_on', { entity_id: id, rgb_color: rgb });
      this._pending(id, { on: true, rgb });
      this._render();
      return;
    }
    if (t.closest('input,select,.xp')) return;
    const tile = t.closest('[data-t]');
    if (tile) {
      const id = tile.dataset.t;
      const v = this._view(id);
      if (!v || v.na) return;
      this._call(id.split('.')[0], v.on ? 'turn_off' : 'turn_on', { entity_id: id });
      this._pending(id, { on: !v.on });
      if (v.on && this._open === id) this._open = null;
      this._render();
    }
  }

  _onInput(e) {
    const i = e.target.closest('input[type=range]');
    if (!i) return;
    this._drag = true;
    const v = Number(i.value);
    if (i.dataset.k === 'b') {
      i.style.setProperty('--p', `${v}%`);
      i.parentNode.querySelector('b').textContent = `${v}%`;
      this.shadowRoot.querySelectorAll(`[data-t="${CSS.escape(i.dataset.id)}"] .pill`).forEach((p) => { p.textContent = `${v}%`; });
    } else {
      i.parentNode.querySelector('b').textContent = `${v}K`;
    }
  }

  _onChange(e) {
    if (!this._hass) return;
    const i = e.target.closest('input[type=range]');
    if (i) {
      this._drag = false;
      const id = i.dataset.id;
      const v = Number(i.value);
      if (i.dataset.k === 'b') { this._call('light', 'turn_on', { entity_id: id, brightness_pct: v }); this._pending(id, { on: true, b: v }); }
      else { this._call('light', 'turn_on', { entity_id: id, color_temp_kelvin: v }); this._pending(id, { on: true, ct: v }); }
      this._render();
      return;
    }
    const sel = e.target.closest('select');
    if (sel) this._call(sel.dataset.id.split('.')[0], 'select_option', { entity_id: sel.dataset.id, option: sel.value });
  }

  _busy() {
    const a = this.shadowRoot.activeElement;
    return this._drag || (a && a.tagName === 'SELECT');
  }

  _flush() { if (this._dirty && !this._busy()) { this._dirty = false; this._render(); } }

  /* ---------- rendering ---------- */
  _panel(id, v) {
    const k = `data-id="${esc(id)}"`;
    const rows = [`<div class="xr"><small>Brightness</small><input type="range" min="1" max="100" value="${v.b}" style="--p:${v.b}%" ${k} data-k="b"><b>${v.b}%</b></div>`];
    if (v.hasCt) rows.push(`<div class="xr"><small>Color temp</small><input class="ct" type="range" min="${v.minK}" max="${v.maxK}" step="50" value="${v.k}" ${k} data-k="ct"><b>${Math.round(v.k)}K</b></div>`);
    if (v.hasColor) {
      const cur = v.rgb;
      const near = (hex) => { const c = hexToRgb(hex); return cur && Math.hypot(c[0] - cur[0], c[1] - cur[1], c[2] - cur[2]) < 14; };
      rows.push(`<div class="xr"><small>Color</small><div class="sws">${this._config.colors.map((c) => `<button class="swc ${near(c) ? 'act' : ''}" style="background:${esc(c)}" ${k} data-c="${esc(c)}" aria-label="${esc(c)}"></button>`).join('')}</div><span></span></div>`);
    }
    return `<div class="xp L on"${v.tint ? ` style="--c:${v.tint}"` : ''}>${rows.join('')}</div>`;
  }

  _render() {
    const c = this._config;
    if (!c || !this._hass) return;
    if (this._busy()) { this._dirty = true; return; }
    const list = c.layout === 'list';
    const sections = c.sections.map((s, si) => {
      const views = s.lights.map((l) => ({ l, v: this._view(l.entity) }));
      const anyOn = views.some(({ v }) => v && v.on);
      const lightHtml = (l, v) => {
        if (!v) return `<div class="tile L na"><div class="empty">${esc(l.entity)} not found</div></div>`;
        const name = l.name || v.st.attributes.friendly_name || l.entity;
        const tone = v.na ? 'na' : v.on ? 'on' : 'off';
        const label = v.na ? 'Unavailable' : v.on ? (v.dim ? `${v.b}%` : 'On') : 'Off';
        const pill = `<span class="pill">${esc(label)}</span>`;
        const arrow = v.dim ? `<button class="chev ${this._open === l.entity && v.on ? 'open' : ''}" data-x="${esc(l.entity)}" ${v.on ? '' : 'disabled'} aria-label="More controls">${ARROW}</button>` : '<span class="sp"></span>';
        const sty = v.tint ? ` style="--c:${v.tint}"` : '';
        if (list) {
          return `<div class="L ${tone}"${sty}><div class="lr" data-t="${esc(l.entity)}"><div class="bd">${BULB}</div><div class="name">${esc(name)}</div>${pill}<div class="sw"></div>${arrow}</div>${this._open === l.entity && v.expandable ? this._panel(l.entity, v) : ''}</div>`;
        }
        return `<div class="tile L ${tone}"${sty} data-t="${esc(l.entity)}"><div class="bd">${BULB}</div><div class="t"><div class="name">${esc(name)}</div>${pill}</div>${arrow}</div>`;
      };
      let body;
      if (list) {
        body = `<div class="rows">${views.map(({ l, v }) => lightHtml(l, v)).join('')}</div>`;
      } else {
        const out = [];
        views.forEach(({ l, v }, i) => {
          out.push(lightHtml(l, v));
          if (i % 2 === 1 || i === views.length - 1) {
            const open = views.slice(i - (i % 2), i + 1).find(({ l: x, v: y }) => y && this._open === x.entity && y.expandable);
            if (open) out.push(this._panel(open.l.entity, open.v));
          }
        });
        body = `<div class="tiles">${out.join('')}</div>`;
      }
      const showAll = s.show_all_button ?? c.show_all_button;
      const header = s.title || showAll
        ? `<div class="sh"><small>${esc(s.title || '')}</small>${showAll && s.lights.length > 1 ? `<button class="tab" data-all="${si}">${anyOn ? 'All off' : 'All on'}</button>` : ''}</div>` : '';
      const selects = s.selects.map((e) => {
        const st = this._hass.states[e.entity];
        const opts = st?.attributes?.options;
        if (!st || !Array.isArray(opts)) return '';
        return `<label class="sel"><small>${esc(e.name || st.attributes.friendly_name || e.entity)}</small><select data-id="${esc(e.entity)}">${opts.map((o) => `<option value="${esc(o)}" ${o === st.state ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
      }).join('');
      return `<div class="sec">${header}${s.lights.length ? body : ''}${selects ? `<div class="xs">${selects}</div>` : ''}</div>`;
    });
    this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card class="${c.pill_style === 'soft' ? '' : 'bright'}">${sections.join('')}</ha-card>`;
  }
}

if (!customElements.get('light-control-card')) customElements.define('light-control-card', LightControlCard);

window.customCards = window.customCards || [];
window.customCards.push({
  type: 'light-control-card',
  name: 'Light Control Card',
  description: 'Compact lights in sections with brightness, color temperature and color controls and optional dropdowns.',
  preview: true,
});

console.info(`%c LIGHT-CONTROL-CARD %c ${CARD_VERSION}`, 'color:white;background:blue;font-weight:700', 'color:blue;background:white;font-weight:700');

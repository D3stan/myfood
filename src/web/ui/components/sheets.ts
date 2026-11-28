import { html } from '../../html.ts';
import { isoDate } from '../../../shared/dates.ts';
import { eventNutrition } from '../../../shared/nutrition.ts';
import { levelParts, portionCount, shown } from '../../../shared/stock.ts';
import { currencySymbol, fmtCost, fmtNum } from '../../../shared/text.ts';
import { CATEGORIES, UNITS } from '../../../shared/types.ts';
import type { Item, ItemDeal, Unit } from '../../../shared/types.ts';
import { qOf } from '../../store.ts';
import type { Sheet } from '../../store.ts';
import { VERB, clock, hourToTime, levelName, stepOf, unitOf, userOf } from './bits.ts';
import type { V } from './bits.ts';
import { stepper } from './stepper.ts';

const field = (f: Record<string, string>, id: string, label: string, dec = false, rerender = false) =>
  html`<label class="field" for="f-${id}">${label}</label><input id="f-${id}" type="text" inputmode="${dec ? 'decimal' : 'text'}" data-f="${id}" ${rerender ? html`data-c="rerender"` : ''} value="${f[id] ?? ''}" autocomplete="off">`;

const select = (f: Record<string, string>, id: string, label: string, options: readonly (string | readonly [string, string])[], changeAction?: string) =>
  html`<label class="field" for="f-${id}">${label}</label><select id="f-${id}" data-f="${id}" ${changeAction ? html`data-c="${changeAction}"` : ''}>${options.map(o => {
    const [val, text] = typeof o === 'string' ? [o, o] : o;
    return html`<option value="${val}" ${f[id] === val ? 'selected' : ''}>${text}</option>`;
  })}</select>`;

/** What macro fields are "per": 100 g/ml, else 100 g when grams-per-unit is known, else one unit. Price passes no unit_g. */
export const macroBasis = (unit: Unit, unit_g?: number | null): { mult: number; label: string } =>
  unit === 'g' || unit === 'ml' ? { mult: 100, label: `100${unit}` }
  : unit_g != null && unit_g > 0 ? { mult: 100 / unit_g, label: '100g' }
  : { mult: 1, label: unit === 'level' ? '1 full container' : `1 ${unit}` };

const gramsLabel = (unit: Unit) => unit === 'level' ? 'Grams in a full container' : `Grams per ${unit}`;

export const itemFields = (f: Record<string, string>, isNew: boolean) => {
  const unit = (UNITS.includes(f.unit as Unit) ? f.unit : 'pc') as Unit;
  const { label } = macroBasis(unit, Number((f.itemUnitG ?? '').replace(',', '.')));
  const { label: priceLabel } = macroBasis(unit);
  return html`
    ${field(f, 'name', 'Name')}${field(f, 'emoji', 'Emoji')}${select(f, 'category', 'Category', CATEGORIES)}${select(f, 'unit', 'Unit', UNITS, 'rerender')}
    ${select(f, 'itemOwner', 'Who owns this?', [['shared', 'Shared (household)'], ['mine', 'Mine (personal)']])}
    <label class="field" for="f-itemExpiry">Expires</label><input id="f-itemExpiry" type="date" data-f="itemExpiry" value="${f.itemExpiry ?? ''}">
    ${field(f, 'step', 'One tap changes by', true)}${field(f, 'pack', 'Units in a pack', true)}
    ${field(f, 'low', 'Running low at (empty = only when out)', true)}
    ${unit === 'g' || unit === 'ml' ? '' : field(f, 'itemUnitG', `${gramsLabel(unit)} (optional)`, true, true)}
    ${field(f, 'itemKcal', `Calories (kcal / ${label})`, true)}${field(f, 'itemProtein', `Protein (g / ${label})`, true)}${field(f, 'itemFat', `Fat (g / ${label})`, true)}${field(f, 'itemCarbs', `Carbs (g / ${label})`, true)}
    ${field(f, 'itemPrice', `Price (per ${priceLabel}, empty = unknown)`, true)}
    ${isNew ? field(f, 'start', 'How much is there now? (optional)', true) : ''}`;
};

export const itemToFields = (i: Item): Record<string, string> => {
  const { mult } = macroBasis(i.unit, i.unit_g), { mult: priceMult } = macroBasis(i.unit);
  return {
    name: i.name, emoji: i.emoji, category: i.category, unit: i.unit,
    step: fmtNum(i.step), pack: fmtNum(i.pack_size), low: i.low_at == null ? '' : fmtNum(i.low_at),
    itemUnitG: i.unit_g == null ? '' : fmtNum(i.unit_g),
    itemOwner: i.owner_id == null ? 'shared' : 'mine',
    itemExpiry: i.expires_at ?? '',
    itemKcal: i.kcal_per_unit == null ? '' : fmtNum(i.kcal_per_unit * mult),
    itemProtein: i.protein_per_unit == null ? '' : fmtNum(i.protein_per_unit * mult),
    itemFat: i.fat_per_unit == null ? '' : fmtNum(i.fat_per_unit * mult),
    itemCarbs: i.carbs_per_unit == null ? '' : fmtNum(i.carbs_per_unit * mult),
    itemPrice: i.cost_per_unit_cents == null ? '' : fmtCost(i.cost_per_unit_cents * priceMult, ''),
    buyCost: '',
  };
};

const level = (n: number) => {
  const { open, sealed } = levelParts(n);
  return html`<span class="level" role="img" aria-label="${levelName(open)}">${[1, 2, 3, 4].map(i => html`<i class="${i <= Math.ceil(open * 4) ? 'on' : ''}"></i>`)}</span>${sealed ? html` <span class="small muted">+${sealed}</span>` : ''}`;
};

/** Typed "set exact amount": replaces the stock with what you type. */
const exactForm = (ui: V['ui'], unit: string, placeholder: string) => html`<form class="row" style="gap:8px;margin-top:10px;align-items:flex-end" data-submit="setExact">
    <div class="grow"><label class="field" for="f-exact">Exact amount (${unit})</label>
      <input id="f-exact" type="text" inputmode="decimal" autofocus placeholder="${placeholder}" data-f="exact" value="${ui.f.exact ?? ''}" autocomplete="off"></div>
    <button class="btn" type="submit">Set</button>
  </form>`;

export function itemSheet(v: V, sh: Sheet) {
  const it = v.st.items.find(i => i.id === sh.id);
  if (!it) return html``;
  const { st, ui } = v, off = ui.online ? '' : 'disabled', n = shown(it.stock);
  const owed = it.unit !== 'level' && it.stock < 0 ? shown(-it.stock) : 0;
  const canPortion = !!(it.is_cooked && it.portion_g != null);
  const usePortions = !!(canPortion && sh.portionMode);
  const ports = canPortion ? portionCount(it, n) : null;
  const rawQ = qOf(sh, 'main');
  const eatQty = usePortions ? Math.round(rawQ * it.portion_g! * 1000) / 1000 : rawQ;
  const overdraw = it.unit !== 'level' && eatQty > n;
  const owner = it.owner_id == null ? null : st.users.find(u => u.id === it.owner_id);
  const { mult, label } = macroBasis(it.unit, it.unit_g), { mult: priceMult, label: priceLabel } = macroBasis(it.unit);
  const metaBits: string[] = [
    owner ? `${owner.emoji} ${owner.name}'s` : 'Shared',
    ...(it.expires_at ? [`Expires ${it.expires_at}`] : []),
    ...(it.kcal_per_unit != null || it.protein_per_unit != null || it.fat_per_unit != null || it.carbs_per_unit != null
      ? [`${[
          it.kcal_per_unit != null ? `${fmtNum(it.kcal_per_unit * mult)} kcal` : '',
          it.protein_per_unit != null ? `${fmtNum(it.protein_per_unit * mult)}g P` : '',
          it.fat_per_unit != null ? `${fmtNum(it.fat_per_unit * mult)}g F` : '',
          it.carbs_per_unit != null ? `${fmtNum(it.carbs_per_unit * mult)}g C` : '',
        ].filter(Boolean).join(' · ')} / ${label}`]
      : []),
    ...(it.cost_per_unit_cents != null ? [`${fmtCost(it.cost_per_unit_cents * priceMult, st.currency)} / ${priceLabel}`] : []),
  ];
  return html`<h2 id="sheet-title">${it.emoji} ${it.name}</h2>
    <p class="stock center">${it.unit === 'level' ? html`${level(n)} ${levelName(levelParts(n).open)}`
      : ports != null ? `${fmtNum(ports)} port · ${fmtNum(n)} g` : `${fmtNum(n)} ${it.unit}`}${owed > 0 ? html` <span class="debt-badge">${fmtNum(owed)} owed</span>` : ''}</p>
    <p class="small muted center" style="margin:-2px 0 10px">${metaBits.join(' · ')}</p>
    ${(ui.prices[it.id] ?? []).length ? html`<div id="price-history" style="margin:0 0 10px"><p class="small muted center" style="margin:0 0 2px">Price history</p>
      ${ui.prices[it.id]!.map(p => html`<div class="row small"><span class="grow">${isoDate(p.at)}</span><span>${fmtCost(p.unit_cents * priceMult, st.currency)} / ${priceLabel}</span></div>`)}</div>` : ''}
    ${(() => {
      const d = (ui.deals[it.id]?.offers ?? []).reduce<ItemDeal | null>((b, o) => (!b || o.unit_cents < b.unit_cents ? o : b), null);
      if (!d) return '';
      const when = d.valid_from > isoDate(st.now) ? `from ${new Date(`${d.valid_from}T12:00`).toLocaleDateString('en', { weekday: 'short' })}` : 'now';
      return html`<p id="deal" class="small center" style="margin:0 0 10px">🏷️ ${d.store_name} ${fmtCost(d.price_cents, st.currency)}${d.pct_off != null && d.pct_off > 0 ? ` · −${d.pct_off}%` : ''} · ${when}</p>`;
    })()}
    ${owed > 0 ? html`<p class="debt-note">${fmtNum(owed)} ${it.unit} owed from earlier eats — Set exact amount to clear</p>` : ''}
    ${canPortion ? html`<div class="seg" role="group" aria-label="Unit mode" style="margin-bottom:10px">
      <button class="${usePortions ? 'on' : ''}" data-a="portionMode" data-v="1">Portions (${fmtNum(it.portion_g!)}g)</button>
      <button class="${!usePortions ? 'on' : ''}" data-a="portionMode" data-v="0">Grams</button>
    </div>` : ''}
    ${it.unit === 'level'
      ? html`<div class="row wrap">${([['Full', 1], ['¾', 0.75], ['Half', 0.5], ['Low', 0.25], ['Out', 0]] as const).map(([l, x]) => html`<button class="btn alt grow" data-a="level" data-v="${x}" aria-label="${x === 0.75 ? 'Three quarters' : l}">${l}</button>`)}</div>
        <div class="row wrap" style="margin-top:12px"><button class="btn alt grow" data-a="pack">+1 bought</button>
          ${sh.exact ? '' : html`<button class="linkbtn grow" data-a="exactOpen">Set exact count</button>`}</div>
        <label class="field" for="f-buyCost">Cost when buying (optional, ${currencySymbol(st.currency)})</label>
        <input id="f-buyCost" type="text" inputmode="decimal" placeholder="e.g. 29.50" data-f="buyCost" value="${ui.f.buyCost ?? ''}" autocomplete="off">
        ${sh.exact ? exactForm(ui, 'containers, e.g. 2.5 = 2 sealed + half', 'e.g. 2.5') : ''}`
      : html`${stepper(ui, 'main', rawQ, usePortions ? 0.5 : it.step, usePortions ? 'portion' : it.unit)}
        ${overdraw ? html`<p class="overdraw-warn">⚠️ Only ${fmtNum(n)} ${it.unit} in stock — eating ${fmtNum(eatQty)} ${it.unit} will leave ${fmtNum(shown(eatQty - it.stock))} ${it.unit} owed</p>` : ''}
        <div class="row"><button class="btn grow" data-a="eat">Eat</button><button class="btn grow" data-a="add">Add</button></div>
        <div class="row wrap" style="margin-top:12px"><button class="btn alt grow" data-a="pack">Add a pack (+${fmtNum(it.pack_size)})</button>
          ${sh.exact ? '' : html`<button class="linkbtn grow" data-a="exactOpen">Set exact amount</button>`}</div>
        <label class="field" for="f-buyCost">Cost when buying (optional, ${currencySymbol(st.currency)})</label>
        <input id="f-buyCost" type="text" inputmode="decimal" placeholder="e.g. 29.50" data-f="buyCost" value="${ui.f.buyCost ?? ''}" autocomplete="off">
        ${sh.exact ? exactForm(ui, it.unit, '') : ''}`}
    ${it.is_cooked ? html`<div class="row" style="margin-top:10px"><button class="btn alt grow" data-a="open" data-s="cook" data-id="${it.id}">🍲 Cook another batch</button></div>` : ''}
    <div class="row" style="margin-top:8px"><button class="linkbtn" data-a="more" aria-expanded="${!!sh.more}">Edit item ${sh.more ? '▴' : '▾'}</button></div>
    ${sh.more ? html`${itemFields(ui.f, false)}
      <div class="row" style="margin-top:14px"><button class="btn red" data-a="archive" ${off}>Archive</button><button class="btn right" data-a="saveItem" ${off}>Save</button></div>` : ''}`;
}

export const itemFormSheet = ({ ui }: V) => html`<h2 id="sheet-title">New item</h2>${itemFields(ui.f, true)}
  <div class="row" style="margin-top:14px"><button class="btn alt" data-a="close">Cancel</button><button class="btn right" data-a="saveItem" ${ui.online ? '' : 'disabled'}>Add item</button></div>`;

const qLine = (v: V, sh: Sheet, it: Item | undefined, k: string, remove = false) => html`
  <div class="line" id="ln-${k}"><span class="emoji">${it?.emoji ?? '❔'}</span><span class="n">${it?.name ?? 'Unknown'} <span class="muted small">${it ? unitOf(it) : ''}</span></span>
    ${it ? stepper(v.ui, k, qOf(sh, k), stepOf(it), '', true) : ''}
    ${remove ? html`<button class="btn alt icon" data-a="rmLine" data-k="${k}" aria-label="Remove ${it?.name ?? 'line'}">×</button>` : ''}</div>`;

export function presetSheet(v: V, sh: Sheet) {
  const p = v.st.presets.find(x => x.id === sh.id);
  if (!p) return html``;
  return html`<h2 id="sheet-title">${p.emoji} ${p.name}</h2>
    ${p.lines.map(l => qLine(v, sh, v.st.items.find(i => i.id === l.item_id), String(l.item_id)))}
    <button class="btn big" style="margin-top:16px" data-a="logPreset">Log it</button>`;
}

export function presetEditSheet(v: V, sh: Sheet) {
  const { st, ui } = v, ids = sh.lines ?? [];
  const free = st.items.filter(i => !ids.includes(i.id));
  return html`<h2 id="sheet-title">${sh.id == null ? 'New preset' : 'Edit preset'}</h2>
    ${field(ui.f, 'name', 'Name')}${field(ui.f, 'emoji', 'Emoji')}
    <label class="field" for="f-time">Usually around</label><input id="f-time" type="time" data-f="time" value="${ui.f.time ?? hourToTime(8)}">
    <label class="field">What goes in</label>
    ${ids.map(id => qLine(v, sh, st.items.find(i => i.id === id), String(id), true))}
    ${free.length ? html`<select id="preset-add" data-c="presetAdd" aria-label="Add an item" style="margin-top:10px"><option value="">+ Add an item…</option>${free.map(i => html`<option value="${i.id}">${i.emoji} ${i.name}</option>`)}</select>` : ''}
    <div class="row" style="margin-top:16px"><button class="btn alt" data-a="close">Cancel</button><button class="btn right" data-a="savePreset" ${ui.online ? '' : 'disabled'}>Save</button></div>`;
}

export function eventSheet(v: V, sh: Sheet) {
  const { st, ui } = v, e = st.events.find(x => x.cid === sh.id);
  if (!e) return html``;
  const levelReading = e.kind === 'eat' && e.lines.some(l => l.is_set && st.items.find(i => i.id === l.item_id)?.unit === 'level');
  const nut = e.kind === 'eat' && e.counts_nutrition ? eventNutrition(e, st.items) : null;
  const info = [
    clock(e.at),
    ...(e.cost_cents != null ? [fmtCost(e.cost_cents, st.currency)] : []),
    ...(nut && (nut.kcal > 0 || nut.protein_g > 0 || nut.fat_g > 0 || (nut.carbs_g ?? 0) > 0) ? [`${nut.kcal} kcal · ${fmtNum(nut.protein_g)}g P · ${fmtNum(nut.fat_g)}g F${nut.carbs_g != null ? ` · ${fmtNum(nut.carbs_g)}g C` : ''}`] : []),
    ...(e.note ? [e.note] : []),
  ];
  return html`<h2 id="sheet-title">${userOf(st, e)?.emoji ?? '🙂'} ${userOf(st, e)?.name ?? ''} ${levelReading ? 'set' : e.source === 'cook' ? 'cooked' : VERB[e.kind]}</h2>
    <p class="muted small">${info.join(' · ')}</p>
    ${e.lines.map(l => qLine(v, sh, st.items.find(i => i.id === l.item_id), String(l.item_id)))}
    <div class="row" style="margin-top:16px"><button class="btn alt" data-a="undoEvent">Undo</button><button class="btn right" data-a="saveEvent" ${ui.online ? '' : 'disabled'}>Save changes</button></div>
    ${e.kind === 'eat' ? html`<div class="row"><button class="linkbtn" data-a="saveAsPreset">Save as preset</button></div>` : ''}`;
}

export const eatOutSheet = ({ ui }: V, sh: Sheet) => html`<h2 id="sheet-title">🃏 Eat out</h2>
  <p class="muted small">An estimate is fine. Nothing is added to the pantry.</p>
  <label class="field" for="f-eoNote">What did you have?</label>
  <input id="f-eoNote" type="text" maxlength="80" autofocus placeholder="e.g. Pizza margherita, Gino's" data-f="eoNote" value="${ui.f.eoNote ?? ''}" autocomplete="off">
  ${field(ui.f, 'eoKcal', 'Calories (kcal)', true)}
  <div class="row">${[['eoP', 'Protein g'], ['eoF', 'Fat g'], ['eoC', 'Carbs g']].map(([id, label]) => html`<div class="grow">${field(ui.f, id!, label!, true)}</div>`)}</div>
  <div class="row" style="margin-top:16px">${sh.id ? html`<button class="btn alt" data-a="undoEvent">Undo</button>` : html`<button class="btn alt" data-a="close">Cancel</button>`}
    <button class="btn right" data-a="saveEatOut" ${ui.online || !sh.id ? '' : 'disabled'}>Save</button></div>`;

export function expenseSheet({ st, ui }: V, _sh: Sheet) {
  return html`<h2 id="sheet-title">Log expense</h2>
    <label class="field" for="f-expCost">Amount (${currencySymbol(st.currency)})</label>
    <input id="f-expCost" type="text" inputmode="decimal" autofocus placeholder="e.g. 125.50" data-f="expCost" value="${ui.f.expCost ?? ''}" autocomplete="off">
    <label class="field" for="f-expNote">Note (optional)</label>
    <input id="f-expNote" type="text" maxlength="200" placeholder="e.g. REMA 1000, takeout" data-f="expNote" value="${ui.f.expNote ?? ''}" autocomplete="off">
    <label class="field" for="f-expDate">Date</label>
    <input id="f-expDate" type="date" data-f="expDate" value="${ui.f.expDate ?? isoDate(st.now)}">
    <div class="row" style="margin-top:16px"><button class="btn alt" data-a="close">Cancel</button>
      <button class="btn right" data-a="saveExpense" ${ui.online ? '' : 'disabled'}>Save</button></div>`;
}

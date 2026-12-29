import { useState } from 'preact/hooks';
import { copyIncomes, monthBudget, potTotal } from '../logic/budget';
import { addMonths, type Day, dayText, lastDayOf, type Month, monthOf } from '../logic/days';
import { saveItem } from '../logic/edit';
import { euro, monthName, parseNumber } from '../logic/format';
import type { App } from '../state';
import { THEMES } from '../theme';
import { read, submit } from '../ui/events';
import { Pencil } from '../ui/Icons';

const QUICK = [10, 50, 100];
const byDate = (a: { date: Day; id: number }, b: { date: Day; id: number }) => b.date.localeCompare(a.date) || b.id - a.id;

/** The day given to what is added while another month is shown. */
const dayIn = (month: Month, today: Day) => {
  if (month === monthOf(today)) return today;
  return month < monthOf(today) ? lastDayOf(month) : `${month}-01`;
};

export const Budget = ({ app }: { app: App }) => {
  const { data, today, view, change, edit } = app;
  const [exName, setExName] = useState('');
  const [exAmount, setExAmount] = useState('');
  const [catId, setCatId] = useState('');
  const [potId, setPotId] = useState(0);
  const [error, setError] = useState('');

  const month = view.budgetMonth ?? monthOf(today);
  const isNow = month === monthOf(today);
  const newDay = dayIn(month, today);
  const budget = monthBudget(data, month, today);
  const pot = data.pots.find((p) => p.id === potId) ?? data.pots.at(-1);
  const saved = pot ? potTotal(pot) : 0;
  const goal = pot?.goal ?? 0;
  const [b1, b2, w1, w2] = THEMES[data.settings.theme].bottle;
  const look = THEMES[data.settings.theme];
  const cat = data.cats.find((c) => String(c.id) === catId) ?? data.cats.find((c) => c.name === 'Courses') ?? data.cats[0];
  const expenses = data.expenses.filter((x) => monthOf(x.date) === month).sort(byDate);
  const incomes = data.incomes.filter((x) => monthOf(x.date) === month).sort(byDate);

  const perDay = () => {
    if (!isNow) return budget.left < 0 ? 'Budget du mois dépassé' : '';
    if (!incomes.length) return "Ajoute tes entrées d'argent pour suivre ton budget";
    return budget.left > 0 ? `Soit ${budget.perDay} € par jour jusqu'au ${dayText(lastDayOf(month))}` : 'Budget du mois dépassé';
  };

  const ui = {
    leftTitle: isNow ? 'Il te reste ce mois-ci' : `Reste de ${monthName(month)}`,
    leftText: euro(budget.left),
    leftColor: budget.left < 0 ? 'var(--bad)' : 'var(--ink)',
    perDay: perDay(),
    incomeText: euro(budget.income),
    spentText: euro(budget.spent),
    savedMonthText: euro(budget.saved),
    cats: data.cats.map((c) => {
      const { spent, over } = budget.cats.find((x) => x.id === c.id) ?? { spent: 0, over: 0 };
      return {
        id: c.id,
        name: c.name,
        color: c.color,
        spentText: euro(spent),
        text: over ? `Dépassé de ${euro(over)}` : c.max === null ? 'sans limite' : `sur ${euro(c.max)}`,
        fg: over ? 'var(--bad)' : 'var(--mut)',
        pct: `${c.max === null ? 0 : c.max ? Math.min(100, (spent / c.max) * 100) : 100}%`,
        edit: () => edit('cats', c.id),
        editLabel: `Modifier ${c.name}`,
      };
    }),
    newCat: () => edit('cats'),
    newIncome: () => edit('incomes', null, newDay),
    newPot: () => {
      edit('pots');
      setPotId(0);
    },
    hasPot: Boolean(pot),
    pot: { edit: () => edit('pots', pot?.id), editLabel: `Modifier ${pot?.name}` },
    potName: pot?.name,
    goalText: euro(goal),
    savedText: euro(saved),
    savedMsg: saved >= goal ? 'Objectif atteint, bravo.' : `encore ${euro(goal - saved)}`,
    waterY: `${Math.round(172 - (goal ? Math.max(0, Math.min(1, saved / goal)) : 0) * 100)}px`,
    quick: QUICK.map((amount) => ({
      label: `+ ${amount} €`,
      add: () => change((d) => ({ ...d, pots: d.pots.map((p) => (p.id === pot?.id ? { ...p, moves: [...p.moves, { date: today, amount }] } : p)) })),
    })),
    potTabs:
      data.pots.length > 1
        ? data.pots.map((p) => ({ name: p.name, on: p === pot, bg: p === pot ? '#FFFFFF' : 'var(--deep2)', fg: p === pot ? '#0C0F1A' : '#FFFFFF', pick: () => setPotId(p.id) }))
        : [],
    b1,
    b2,
    w1,
    w2,
    acc: look.acc,
    sunC: look.sun,
    base: look.base,
    expenses: expenses.map((x) => {
      const c = data.cats.find((y) => y.id === x.cat);
      return {
        name: x.name,
        cat: `${c?.name ?? 'Sans catégorie'}, ${dayText(x.date)}`,
        color: c?.color ?? '#8A90A0',
        text: euro(x.amount),
        edit: () => edit('expenses', x.id),
        editLabel: `Modifier ${x.name}`,
      };
    }),
    noExpense: !expenses.length,
    exName,
    exAmount,
    exCat: cat?.id,
    setExName: read(setExName),
    setExAmount: read((v) => {
      setExAmount(v);
      setError('');
    }),
    setExCat: read(setCatId),
    error,
    addExpense: submit(() => {
      if (!(parseNumber(exAmount) > 0)) return setError('Indique un montant.');
      change((d) => saveItem(d, 'expenses', null, { name: exName.trim() || (cat?.name ?? 'Dépense'), amount: exAmount, date: newDay, cat: String(cat?.id ?? '') }, today));
      setExName('');
      setExAmount('');
    }),
    incomes: incomes.map((x) => ({ name: x.name, text: euro(x.amount), edit: () => edit('incomes', x.id), editLabel: `Modifier ${x.name}` })),
    noIncome: !incomes.length,
    canCopy: copyIncomes(data, month).nextId > data.nextId,
    copyText: `Reprendre celles de ${monthName(addMonths(month, -1))}`,
    copy: () => change((d) => copyIncomes(d, month)),
  };

  return (
    <main class="cards">
      <section class="card" style="flex: 999 1 560px; gap: 24px">
        <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 16px">
          <div>
            <h2 style="margin: 0; font-weight: 400; font-size: 16px; color: var(--mut)">{ui.leftTitle}</h2>
            <div style={`font-weight: 600; font-size: 76px; line-height: 1; letter-spacing: -0.055em; color: ${ui.leftColor}`}>{ui.leftText}</div>
            <p style="margin: 8px 0 0; font-weight: 500">{ui.perDay}</p>
          </div>
          <dl style="margin: 0; display: flex; flex-wrap: wrap; gap: 8px 28px">
            <div>
              <dt style="color: var(--mut); font-size: 14px">Entrées</dt>
              <dd class="title">{ui.incomeText}</dd>
            </div>
            <div>
              <dt style="color: var(--mut); font-size: 14px">Dépensé</dt>
              <dd class="title">{ui.spentText}</dd>
            </div>
            <div>
              <dt style="color: var(--mut); font-size: 14px">Mis de côté</dt>
              <dd class="title">{ui.savedMonthText}</dd>
            </div>
          </dl>
        </div>
        <div style="display: flex; flex-wrap: wrap; gap: 8px">
          {ui.cats.map((c, i) => (
            <div
              key={i}
              style="position: relative; flex: 1 1 210px; box-sizing: border-box; background: var(--soft); border-radius: 18px; padding: 16px; display: flex; flex-direction: column; gap: 10px"
            >
              <Pencil of={c} corner />
              <span style="font-weight: 500">{c.name}</span>
              <span style="font-weight: 600; font-size: 26px; letter-spacing: -0.03em; line-height: 1.1">{c.spentText}</span>
              <div style="height: 8px; border-radius: 4px; background: var(--track); overflow: hidden">
                <div class="mv" style={`height: 8px; border-radius: 4px; width: ${c.pct}; background: ${c.color}`}></div>
              </div>
              <span style={`font-size: 14px; color: ${c.fg}`}>{c.text}</span>
            </div>
          ))}
          <button
            type="button"
            onClick={ui.newCat}
            style="flex: 1 1 210px; min-height: 120px; box-sizing: border-box; border: 2px dashed var(--line); border-radius: 18px; background: transparent; font-weight: 600"
          >
            Nouvelle catégorie
          </button>
        </div>
      </section>
      <section class="card on-dark" style="flex: 1 1 380px; background: var(--deep); color: #FFFFFF; gap: 14px">
        {ui.hasPot && (
          <>
            <div class="between">
              <h2 class="title">{ui.potName}</h2>
              <span style="display: flex; align-items: center; color: var(--ondeep); margin: -10px -12px -10px 0">
                Objectif&nbsp;{ui.goalText}
                <button
                  type="button"
                  onClick={ui.pot.edit}
                  aria-label={ui.pot.editLabel}
                  style="flex: none; width: 44px; height: 44px; border: 0; background: transparent; border-radius: 14px; display: grid; place-items: center"
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3" />
                  </svg>
                </button>
              </span>
            </div>
            <svg viewBox="0 0 320 196" role="img" aria-label="Bouteille qui se remplit avec ton épargne" style="width: 100%; max-height: 230px; display: block; margin: auto 0">
              <defs>
                <clipPath id="bouteille">
                  <path d="M62 14h126c26 0 34 30 52 36h36v72h-36c-18 6-26 60-52 60H62c-28 0-44-38-44-84S34 14 62 14z" />
                </clipPath>
              </defs>
              <g clip-path="url(#bouteille)">
                <rect width="320" height="196" fill={ui.b1} />
                <rect y="70" width="320" height="126" fill={ui.b2} />
                <circle cx="72" cy="66" r="20" fill={ui.sunC} />
                <g class="mv" style={`transform: translateY(${ui.waterY})`}>
                  <path d="M126-64v54H96z" fill="#FFFFFF" />
                  <path d="M130-50l24 40h-24z" fill={ui.acc} />
                  <path d="M92-6h68L148 8H104z" fill="#FFFFFF" />
                  <path d="M0 4h320v220H0z" fill={ui.w1} />
                  <path d="M0 28h320v200H0z" fill={ui.w2} />
                </g>
              </g>
              <path d="M62 14h126c26 0 34 30 52 36h36v72h-36c-18 6-26 60-52 60H62c-28 0-44-38-44-84S34 14 62 14z" fill="none" stroke="#FFFFFF" stroke-width="3" />
              <rect x="278" y="54" width="28" height="64" rx="6" fill={ui.sunC} />
            </svg>
            <div style="display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px">
              <span style="font-weight: 600; font-size: 44px; line-height: 1; letter-spacing: -0.04em">{ui.savedText}</span>
              <span style="color: var(--ondeep)">{ui.savedMsg}</span>
            </div>
            <div class="row tight">
              {ui.quick.map((q, i) => (
                <button type="button" key={i} onClick={q.add} style="flex: 1; min-height: 48px; border: 0; border-radius: 14px; background: #FFFFFF; color: #0C0F1A; font-weight: 600">
                  {q.label}
                </button>
              ))}
            </div>
          </>
        )}
        <div class="row tight wrap">
          {ui.potTabs.map((p, i) => (
            <button
              type="button"
              key={i}
              onClick={p.pick}
              aria-pressed={p.on}
              style={`min-height: 44px; border: 0; border-radius: 14px; padding: 0 14px; font-weight: 500; font-size: 15px; background: ${p.bg}; color: ${p.fg}`}
            >
              {p.name}
            </button>
          ))}
          <button
            type="button"
            onClick={ui.newPot}
            style="min-height: 44px; border: 0; border-radius: 14px; padding: 0 14px; font-weight: 500; font-size: 15px; background: var(--deep2); color: #FFFFFF"
          >
            Nouvelle épargne
          </button>
        </div>
      </section>
      <section class="card" style="flex: 999 1 560px; gap: 8px">
        <h2 class="title">Dépenses du mois</h2>
        <div style="max-height: 292px; overflow-y: auto">
          {ui.expenses.map((x, i) => (
            <div key={i} style="display: flex; align-items: center; gap: 14px; min-height: 56px">
              <span aria-hidden="true" style={`width: 10px; height: 10px; border-radius: 50%; background: ${x.color}`}></span>
              <span style="flex: 1; min-width: 0; display: flex; flex-wrap: wrap; justify-content: space-between; column-gap: 14px">
                <span style="font-weight: 500">{x.name}</span>
                <span class="muted">{x.cat}</span>
              </span>
              <span style="font-weight: 600; min-width: 80px; text-align: right">{x.text}</span>
              <Pencil of={x} color="var(--mut)" />
            </div>
          ))}
        </div>
        {ui.noExpense && <p class="muted flat">Aucune dépense ce mois-ci.</p>}
      </section>
      <form class="card" onSubmit={ui.addExpense} style="flex: 1 1 380px; gap: 12px">
        <h2 class="title">Noter une dépense</h2>
        <label class="label">
          Quoi
          <input
            placeholder="Ex. boulangerie"
            value={ui.exName}
            onInput={ui.setExName}
            style="min-height: 48px; box-sizing: border-box; border: 0; border-radius: 14px; background: var(--soft); padding: 0 16px; font-size: 16px; font-weight: 400; color: var(--ink)"
          />
        </label>
        <div class="row">
          <label class="label grow">
            Montant en €<input class="field" inputMode="decimal" placeholder="0" value={ui.exAmount} onInput={ui.setExAmount} />
          </label>
          <label class="label grow">
            Catégorie
            <select class="field" value={ui.exCat} onChange={ui.setExCat}>
              {ui.cats.map((c, i) => (
                <option key={i} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        {ui.error && (
          <p class="warning" role="alert">
            {ui.error}
          </p>
        )}
        <button type="submit" style="min-height: 48px; border: 0; border-radius: 14px; background: var(--ink); color: var(--onink); padding: 0 20px; font-weight: 600; margin-top: auto">
          Ajouter la dépense
        </button>
      </form>
      <section class="card" style="flex: 1 1 100%; gap: 16px">
        <div class="between wrap">
          <h2 class="title">Entrées du mois</h2>
          <button type="button" onClick={ui.newIncome} style="min-height: 44px; border: 0; border-radius: 14px; background: var(--soft); padding: 0 16px; font-weight: 500; font-size: 15px">
            Nouvelle entrée
          </button>
        </div>
        <div style="display: flex; flex-wrap: wrap; gap: 8px">
          {ui.incomes.map((x, i) => (
            <div
              key={i}
              style="position: relative; flex: 1 1 210px; box-sizing: border-box; background: var(--p3); border-radius: 18px; padding: 16px; display: flex; flex-direction: column; gap: 4px"
            >
              <Pencil of={x} corner />
              <span style="font-weight: 500; padding-right: 32px">{x.name}</span>
              <span style="font-weight: 600; font-size: 26px; letter-spacing: -0.03em; line-height: 1.1">{x.text}</span>
            </div>
          ))}
          {ui.noIncome && <p class="muted flat">Aucune entrée ce mois-ci. Ajoute une bourse, un salaire ou une aide.</p>}
          {ui.canCopy && (
            <button type="button" class="button" style="align-self: flex-start" onClick={ui.copy}>
              {ui.copyText}
            </button>
          )}
        </div>
      </section>
    </main>
  );
};

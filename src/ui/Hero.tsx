import { addMonths, monthOf } from '../logic/days';
import { longDay, monthName, ofMonth } from '../logic/format';
import { activeDays, levelOf, streakOf } from '../logic/progress';
import type { Voyage } from '../logic/voyage';
import { capitalize } from '../logic/text';
import type { App, Screen } from '../state';
import { NOTE_KINDS, THEMES } from '../theme';
import { linkedNotes, matches } from '../logic/notes';
import { read } from './events';

const TABS: [Screen, string][] = [
  ['jour', "Aujourd'hui"],
  ['memoire', 'Mémoire'],
  ['etudes', 'Études'],
  ['calendrier', 'Calendrier'],
  ['budget', 'Budget'],
  ['sante', 'Santé et objectifs'],
];
const HEIGHTS: Partial<Record<Screen, string>> = { jour: '460px', memoire: '520px' };

const voyageText = ({ total, done }: Voyage) => {
  if (!total) return 'Ajoute une première étape pour larguer les amarres.';
  if (done === total) return "Phare atteint. Belle journée, tu peux jeter l'ancre.";
  if (!done) return 'Coche une première étape pour larguer les amarres.';
  return total - done === 1 ? "Plus qu'une étape avant le phare." : `Encore ${total - done} étapes avant le phare.`;
};

export const Hero = ({ app, voyage }: { app: App; voyage: Voyage }) => {
  const { data, today, view, show } = app;
  const { screen } = view;
  const look = THEMES[data.settings.theme];
  const { total, done } = voyage;
  const progress = total ? done / total : 0;
  const allDone = total > 0 && done === total;
  const sky = progress < 0.2 ? look.dawn : progress < 0.35 ? look.day : allDone ? look.night : look.gold;
  const at = (i: number) => `${7 + (total ? i / total : 0) * 70}%`;
  const sunX = Math.round(560 + progress * 260);

  const thisMonth = monthOf(today);
  const onBudget = screen === 'budget';
  const month = (onBudget ? view.budgetMonth : view.month) ?? thisMonth;
  const goMonth = (to: string | null) => show(onBudget ? { budgetMonth: to } : { month: to, picked: to && `${to}-01` });
  const year = month.slice(0, 4);
  const titles: Partial<Record<Screen, string>> = {
    compte: 'Mon compte',
    etudes: 'Études',
    sante: 'Santé et objectifs',
    budget: `Budget ${ofMonth(month)}${year === today.slice(0, 4) ? '' : ` ${year}`}`,
    calendrier: `${capitalize(monthName(month))} ${year}`,
  };

  const open = data.notes.find((n) => n.id === view.openNote);
  const near = open ? linkedNotes(data.notes, open).map((n) => n.id) : [];
  const { name, color } = data.profile;

  const ui = {
    isJour: screen === 'jour',
    isMem: screen === 'memoire',
    isBande: screen !== 'jour' && screen !== 'memoire',
    isCal: onBudget || screen === 'calendrier',
    heroH: HEIGHTS[screen] ?? '196px',
    title: titles[screen] ?? '',
    prevMonth: () => goMonth(addMonths(month, -1)),
    nextMonth: () => goMonth(addMonths(month, 1)),
    goToday: () => goMonth(null),
    todayLabel: onBudget ? 'Ce mois-ci' : "Aujourd'hui",
    nav: TABS.map(([id, label]) => ({
      label,
      go: () => show({ screen: id }),
      current: screen === id ? ('page' as const) : undefined,
      bg: screen === id ? '#FFFFFF' : 'transparent',
      fg: screen === id ? '#0C0F1A' : '#FFFFFF',
    })),
    goAccount: () => show({ screen: 'compte' }),
    accountCurrent: screen === 'compte' ? ('page' as const) : undefined,
    accountRing: screen === 'compte' ? '0 0 0 3px #FFFFFF' : 'none',
    me: { color, initial: (name.trim()[0] ?? '?').toUpperCase() },
    hello: name.trim() ? `Bonjour ${name.trim()} !` : 'Bonjour !',
    dayLabel: longDay(today),
    voyage: voyageText(voyage),
    streak: streakOf(activeDays(data), today),
    miles: levelOf(data).points.toLocaleString('fr-FR'),
    acc: look.acc,
    base: look.base,
    hill: look.hill,
    n1: look.n[0],
    n2: look.n[1],
    n3: look.n[2],
    skyA: sky[0],
    skyB: sky[1],
    skyC: sky[2],
    starOp: allDone ? 0.9 : 0,
    sunOp: allDone ? 0 : 1,
    sunX,
    sunY: Math.round(196 + progress * 70),
    sunColor: progress < 0.35 ? '#FFE3A3' : look.sun,
    r1: sunX - 48,
    r2: sunX - 30,
    r3: sunX - 46,
    allDone,
    lamp: allDone ? '#FFE08A' : '#8D95BD',
    boatLeft: at(done),
    buoys: Array.from({ length: total }, (_, i) => ({ left: at(i + 1), bg: i < done ? '#FFFFFF' : 'transparent' })),
    query: view.query,
    setQuery: read((query) => show({ query })),
    lines: data.notes.flatMap((n) =>
      n.links
        .flatMap((id) => data.notes.filter((m) => m.id === id))
        .map((m) => {
          const on = n.id === open?.id || m.id === open?.id;
          return { d: `M${n.x} ${n.y}L${m.x} ${m.y}`, color: on ? '#FFFFFF' : '#7C82C4', w: on ? 2 : 1.2 };
        }),
    ),
    stars: data.notes.map((n) => {
      const on = n.id === open?.id;
      const { star } = NOTE_KINDS[n.kind];
      return {
        title: n.title || 'Sans titre',
        on,
        left: `${n.x}%`,
        top: `${n.y}%`,
        size: `${12 + Math.min(linkedNotes(data.notes, n).length, 4) * 4}px`,
        color: star,
        halo: on ? `0 0 0 4px ${look.n[1]}, 0 0 0 7px #FFFFFF` : `0 0 0 6px ${star}33`,
        weight: on || near.includes(n.id) ? 600 : 400,
        op: matches(n, view) ? 1 : 0.35,
        open: () => show({ openNote: n.id }),
      };
    }),
  };

  return (
    <section
      class="on-dark"
      aria-label="Astrolabe"
      style={`position: relative; min-height: ${ui.heroH}; border-radius: 28px; overflow: hidden; background: ${ui.base}; color: #FFFFFF; display: flex; flex-direction: column`}
    >
      {ui.isJour && (
        <>
          <svg width="100%" height="100%" viewBox="0 0 1256 460" preserveAspectRatio="xMidYMax slice" aria-hidden="true" style="position: absolute; inset: 0; display: block">
            <defs>
              <linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1">
                <stop class="sky" offset="0" stop-color={ui.skyA} />
                <stop class="sky" offset=".7" stop-color={ui.skyB} />
                <stop class="sky" offset="1" stop-color={ui.skyC} />
              </linearGradient>
              <linearGradient id="mer" x1="0" y1="0" x2="0" y2="1">
                <stop class="sky" offset="0" stop-color={ui.skyC} />
                <stop class="sky" offset=".32" stop-color={ui.skyB} />
                <stop offset="1" stop-color={ui.base} />
              </linearGradient>
            </defs>
            <rect width="1256" height="318" fill="url(#ciel)" />
            <g fill="#FFFFFF" style={`opacity: ${ui.starOp}`}>
              <circle cx="520" cy="110" r="1.6" />
              <circle cx="610" cy="170" r="1.2" />
              <circle cx="700" cy="96" r="1.8" />
              <circle cx="790" cy="150" r="1.2" />
              <circle cx="860" cy="104" r="1.6" />
              <circle cx="960" cy="140" r="1.3" />
              <circle cx="1040" cy="98" r="1.8" />
              <circle cx="1180" cy="130" r="1.4" />
              <circle cx="430" cy="160" r="1.3" />
            </g>
            <g class="astre" style={`opacity: ${ui.sunOp}`}>
              <circle cx={ui.sunX} cy={ui.sunY} r="118" fill={ui.sunColor} opacity=".12" />
              <circle cx={ui.sunX} cy={ui.sunY} r="82" fill={ui.sunColor} opacity=".18" />
              <circle cx={ui.sunX} cy={ui.sunY} r="50" fill={ui.sunColor} />
            </g>
            <g fill={ui.hill}>
              <path d="M0 318V262L120 236L230 258L372 206L470 246L560 226L690 268L800 232L920 262L1050 214L1150 246L1256 222V318Z" opacity=".34" />
              <path d="M0 318V280L90 258L210 288L330 250L440 290L600 262L720 296L860 268L990 294L1110 262L1256 284V318Z" opacity=".5" />
              <path d="M0 318V292L70 278L160 300L250 286L360 310L470 304L560 318ZM880 318L1000 304L1100 308L1256 296V318Z" opacity=".85" />
            </g>
            <rect y="318" width="1256" height="142" fill="url(#mer)" />
            <g style={`opacity: ${ui.sunOp}`} fill={ui.sunColor}>
              <rect x={ui.r1} y="324" width="96" height="4" rx="2" opacity=".85" />
              <rect x={ui.r2} y="336" width="70" height="4" rx="2" opacity=".65" />
              <rect x={ui.r3} y="350" width="84" height="4" rx="2" opacity=".45" />
              <rect x={ui.r2} y="366" width="48" height="4" rx="2" opacity=".3" />
            </g>
            <g fill="#FFFFFF" opacity=".16">
              <rect x="90" y="346" width="120" height="3" rx="1.5" />
              <rect x="300" y="372" width="70" height="3" rx="1.5" />
              <rect x="520" y="352" width="90" height="3" rx="1.5" />
              <rect x="900" y="378" width="110" height="3" rx="1.5" />
              <rect x="180" y="440" width="140" height="3" rx="1.5" />
              <rect x="700" y="438" width="100" height="3" rx="1.5" />
            </g>
          </svg>
          <div class="phare" aria-hidden="true" style="position: absolute; right: 2%; bottom: 74px; width: 320px; height: 250px">
            <svg width="320" height="250" viewBox="0 0 320 250">
              {ui.allDone && <path d="M226 49L0 0V112Z" fill="#FFE9A8" opacity=".4" />}
              <path d="M112 250L158 218L212 204L262 212L320 250Z" fill={ui.base} />
              <path d="M216 208l6-142h20l6 142z" fill="#FFFFFF" />
              <path d="M232 66h10l6 142h-16z" fill="#C9CEE4" />
              <path d="M220.600 100h22.800l1.300 30h-25.400zM218.500 152h27l1.300 30h-29.600z" fill={ui.acc} />
              <path d="M214 60h36v6h-36z" fill={ui.base} />
              <path d="M221 38h22v22h-22z" fill={ui.lamp} />
              <path d="M217 38l15-14 15 14z" fill={ui.base} />
            </svg>
          </div>
          {ui.buoys.map((b, i) => (
            <span
              key={i}
              aria-hidden="true"
              style={`position: absolute; left: ${b.left}; bottom: 44px; width: 12px; height: 12px; margin-left: -6px; box-sizing: border-box; border-radius: 50%; border: 2px solid #FFFFFF; background: ${b.bg}`}
            ></span>
          ))}
          <div class="mv" aria-hidden="true" style={`position: absolute; left: ${ui.boatLeft}; bottom: 62px; width: 120px; height: 136px; margin-left: -60px`}>
            <svg width="120" height="136" viewBox="0 0 120 136">
              <path d="M57 4v98H8z" fill="#FFFFFF" />
              <path d="M57 54v48H33z" fill="#D5DAEF" />
              <path d="M64 26l42 76H64z" fill={ui.acc} />
              <path d="M2 110h116l-18 24H22z" fill="#FFFFFF" />
              <path d="M2 110h116l-5 7H7z" fill={ui.base} />
            </svg>
          </div>
        </>
      )}
      {ui.isBande && (
        <svg width="100%" height="100%" viewBox="0 0 1256 196" preserveAspectRatio="xMidYMax slice" aria-hidden="true" style="position: absolute; inset: 0; display: block">
          <defs>
            <linearGradient id="bande" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color={ui.skyA} />
              <stop offset="1" stop-color={ui.skyB} />
            </linearGradient>
          </defs>
          <rect width="1256" height="196" fill="url(#bande)" />
          <g fill={ui.base}>
            <path d="M0 196V170L160 142L300 166L460 118L590 158L720 128L860 162L1010 108L1130 146L1256 120V196Z" opacity=".25" />
            <path d="M0 196V186L200 164L380 184L560 150L720 184L900 156L1060 180L1256 154V196Z" opacity=".4" />
          </g>
        </svg>
      )}

      {ui.isMem && (
        <svg width="100%" height="100%" viewBox="0 0 1256 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true" style="position: absolute; inset: 0; display: block">
          <defs>
            <linearGradient id="nuit" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color={ui.n1} />
              <stop offset=".75" stop-color={ui.n2} />
              <stop offset="1" stop-color={ui.n3} />
            </linearGradient>
          </defs>
          <rect width="1256" height="520" fill="url(#nuit)" />
          <g fill="#FFFFFF" opacity=".45">
            <circle cx="60" cy="330" r="1.4" />
            <circle cx="180" cy="110" r="1.2" />
            <circle cx="330" cy="390" r="1.5" />
            <circle cx="410" cy="100" r="1.2" />
            <circle cx="470" cy="300" r="1.3" />
            <circle cx="640" cy="120" r="1.2" />
            <circle cx="760" cy="420" r="1.4" />
            <circle cx="880" cy="180" r="1.2" />
            <circle cx="990" cy="330" r="1.5" />
            <circle cx="1130" cy="240" r="1.2" />
            <circle cx="1220" cy="400" r="1.4" />
          </g>
          <g fill={ui.n1}>
            <path d="M0 520V484L140 456L280 488L430 446L560 490L720 462L860 494L1010 452L1130 484L1256 460V520Z" opacity=".55" />
            <path d="M0 520V506L200 488L380 508L560 482L740 508L920 490L1080 508L1256 494V520Z" opacity=".9" />
          </g>
        </svg>
      )}

      <header style="position: relative; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 24px; padding: 16px 16px 0 24px">
        <div style="display: flex; align-items: center; gap: 10px; font-weight: 600; font-size: 18px; letter-spacing: -0.02em; white-space: nowrap; flex: 1 1 110px">
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M11 2v14H3z" fill="#FFFFFF" />
            <path d="M13 6l7 10h-7z" fill={ui.acc} />
            <path d="M2 18h20l-4 4H6z" fill="#FFFFFF" />
          </svg>
          <span>Astrolabe</span>
        </div>
        <nav aria-label="Rubriques" style="display: flex; flex-wrap: wrap; gap: 2px; padding: 4px; border-radius: 18px; background: rgba(8,12,40,.45)">
          {ui.nav.map((n, i) => (
            <button
              type="button"
              key={i}
              onClick={n.go}
              aria-current={n.current}
              style={`min-height: 44px; padding: 0 16px; border: 0; border-radius: 14px; font-weight: 500; font-size: 15px; background: ${n.bg}; color: ${n.fg}`}
            >
              {n.label}
            </button>
          ))}
        </nav>
        <div style="flex: 1 1 110px; white-space: nowrap; display: flex; justify-content: flex-end; align-items: center; gap: 14px; font-size: 15px; padding-right: 4px">
          <span>
            <strong style="font-weight: 600">{ui.streak}</strong> j de suite
          </span>
          <span>
            <strong style="font-weight: 600">{ui.miles}</strong> milles
          </span>
          <button
            type="button"
            onClick={ui.goAccount}
            aria-label="Mon compte"
            aria-current={ui.accountCurrent}
            style={`flex: none; width: 44px; height: 44px; border: 0; border-radius: 50%; display: grid; place-items: center; font-weight: 600; background: ${ui.me.color}; color: var(--ink); font-size: 18px; box-shadow: ${ui.accountRing}`}
          >
            {ui.me.initial}
          </button>
        </div>
      </header>

      {ui.isJour && (
        <div style="position: relative; padding: 28px 28px 230px">
          <p style="margin: 0; font-size: 16px; font-weight: 500">{ui.dayLabel}</p>
          <h1 style="margin: 0 0 6px; font-weight: 600; font-size: 68px; line-height: 1.05; letter-spacing: -0.045em">{ui.hello}</h1>
          <p aria-live="polite" style="margin: 0; font-size: 18px">
            {ui.voyage}
          </p>
        </div>
      )}
      {ui.isBande && (
        <div style="position: relative; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 12px; padding: 40px 24px 24px 28px; margin-top: auto">
          <h1 style="margin: 0; font-weight: 600; font-size: 56px; line-height: 1.05; letter-spacing: -0.045em">{ui.title}</h1>
          {ui.isCal && (
            <div class="row tight">
              <button
                type="button"
                onClick={ui.prevMonth}
                aria-label="Mois précédent"
                style="width: 48px; height: 48px; border: 0; border-radius: 14px; background: rgba(8,12,40,.45); color: #FFFFFF; display: grid; place-items: center"
              >
                <svg width="10" height="16" viewBox="0 0 10 16" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M8 2L2 8l6 6" />
                </svg>
              </button>
              <button type="button" onClick={ui.goToday} style="min-height: 48px; padding: 0 18px; font-weight: 500; border: 0; border-radius: 14px; background: rgba(8,12,40,.45); color: #FFFFFF">
                {ui.todayLabel}
              </button>
              <button
                type="button"
                onClick={ui.nextMonth}
                aria-label="Mois suivant"
                style="width: 48px; height: 48px; border: 0; border-radius: 14px; background: rgba(8,12,40,.45); color: #FFFFFF; display: grid; place-items: center"
              >
                <svg width="10" height="16" viewBox="0 0 10 16" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M2 2l6 6-6 6" />
                </svg>
              </button>
            </div>
          )}
        </div>
      )}
      {ui.isMem && (
        <div style="position: relative; flex: 1; display: flex; flex-wrap: wrap; gap: 16px 24px; padding: 28px 24px 44px 28px">
          <div style="flex: 1 1 300px; min-width: 0; display: flex; flex-direction: column; justify-content: space-between; gap: 24px">
            <div>
              <h1 style="margin: 0 0 8px; font-weight: 600; font-size: 68px; line-height: 1.05; letter-spacing: -0.045em">Mémoire</h1>
              <p style="margin: 0; font-size: 18px; max-width: 320px">Chaque note est une étoile. Les traits montrent ce qui va ensemble.</p>
            </div>
            <label style="display: flex; flex-direction: column; gap: 8px; font-weight: 500; font-size: 15px">
              Retrouver quelque chose
              <input
                type="search"
                placeholder="Un mot, un nom, un lieu"
                value={ui.query}
                onInput={ui.setQuery}
                style="min-height: 52px; box-sizing: border-box; width: 100%; border: 0; border-radius: 16px; background: #FFFFFF; color: #0C0F1A; padding: 0 18px; font-size: 16px; font-weight: 400"
              />
            </label>
          </div>
          <div role="group" aria-label="Carte de tes notes" style="position: relative; flex: 999 1 620px; min-width: 0; min-height: 370px">
            <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" style="position: absolute; inset: 0; overflow: visible">
              {ui.lines.map((l, i) => (
                <path key={i} d={l.d} stroke={l.color} stroke-width={l.w} fill="none" vector-effect="non-scaling-stroke" />
              ))}
            </svg>
            {ui.stars.map((n, i) => (
              <button
                type="button"
                key={i}
                class="tile"
                onClick={n.open}
                aria-pressed={n.on}
                style={`position: absolute; left: ${n.left}; top: ${n.top}; transform: translate(-50%, -22px); width: 124px; min-height: 60px; padding: 0; border: 0; background: transparent; color: #FFFFFF; opacity: ${n.op}; display: flex; flex-direction: column; align-items: center`}
              >
                <span style="width: 44px; height: 44px; display: grid; place-items: center">
                  <span style={`width: ${n.size}; height: ${n.size}; border-radius: 50%; background: ${n.color}; box-shadow: ${n.halo}`}></span>
                </span>
                <span style={`margin-top: -5px; padding: 1px 7px; border-radius: 8px; background: var(--n1); font-size: 14px; font-weight: ${n.weight}; line-height: 1.2; text-align: center`}>
                  {n.title}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

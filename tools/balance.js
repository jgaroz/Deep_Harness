/* Shows how tight each puzzle is: npm run balance [-- dive ...]
   Read it when you tune a level. Few winning answers make a puzzle hard, one makes it brittle, none makes it impossible. */
for (const f of ['../js/levels', './solver']) require(f);
const { LEVELS, ZONES, Rules, Solver } = globalThis;
const MAX = 5000,
  only = process.argv.slice(2),
  plural = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`,
  many = (n, what) => `${n >= MAX ? `${MAX} or more` : n} winning ${what}${n === 1 ? '' : 's'}`;

const describe = {
  sort: s => `${s.items.length} cards, ${s.bins.length} ports${s.time ? `, ${s.time} s each` : ''}`,
  loop: s => `${s.order.length} slots, ${s.parts.length} parts`,
  pick: s => plural(s.rounds.length, 'round'),
  trace: s => `${plural(s.cases.length, 'recording')}, ${s.cases.map(c => c.steps.length).join(' + ')} steps`,
  gate: s => `${s.items.length} calls, ${s.time} s each, patience ${s.patience}`,
  loadout: s =>
    `${many(Solver.count(Solver.loadout(s), MAX), 'set')} of ${2 ** s.modules.length}, for example ${Solver.first(Solver.loadout(s))?.join(' ')}`,
  tank: s => `${many(Solver.count(Solver.tank(s), MAX), 'way')} without going back`,
  crew: s => {
    const plan = Solver.first(Solver.crew(s)),
      r = plan && Rules.crew(s, plan);
    return `${many(Solver.count(Solver.crew(s), MAX), 'plan')}${plan ? `, for example ${r.end} of ${s.deadline} hours and ${r.tokens} of ${s.tokens}k tokens` : ''}`;
  },
  odds: s =>
    s.rounds
      .map(
        r =>
          `${many(Solver.count(Solver.odds(r), MAX), 'choice')} (${Rules.clean(r.steps, [])} without any, target ${r.target})`,
      )
      .join('; '),
  judge: s =>
    s.rounds
      .map(r =>
        r.rubrics
          .map((x, i) => {
            const marks = [...Solver.judge(r)].filter(a => a.rubric === i).map(a => a.mark);
            return `"${x.n}" ${marks.length ? `works from ${marks[0]} to ${marks.at(-1)}` : 'never works'}`;
          })
          .join(', '),
      )
      .join('; '),
};

ZONES.forEach((zone, z) => {
  const levels = LEVELS.filter(l => l.zone === z && (!only.length || only.includes(l.id)));
  if (!levels.length) return;
  console.log(
    `\n${zone.name}: opens with ${zone.need} of the ${LEVELS.filter(l => l.zone < z).length * 3} pearls above it`,
  );
  for (const l of levels) {
    console.log(`  ${l.id} (${l.name}): hull ${l.hull}, three pearls allow ${l.par || 0} damage`);
    for (const s of l.stages) console.log(`    ${s.type}: ${describe[s.type](s)}`);
  }
});

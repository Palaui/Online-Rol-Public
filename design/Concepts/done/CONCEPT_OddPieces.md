# Concept: Odd Pieces

Status: `Accepted` · Started: 2026-10-31 · Went into [Mechanics 5](../../GDD/GDD_Mechanics_Combat.md)

## Idea
Marc, before a flight: «aprofita el temps per generar nous mapes que puguin ser interessants i gemmes que, encara que no siguin molt poderoses, tinguin algun efecte únic; pensa en alguna cosa que pogués ser divertida per als jugadors… no cal que ho lliguis al món encara».

So far every gem adds numbers: more health, more damage, a heal, a push. These pieces are weak on numbers but each does one thing nothing else does, so a player who finds one plays a little differently. None of them is in a shop or in random loot yet; they wait in the *Curiositats* family for the master to give them or place them.

## The pieces

| Piece | Kind | What it does | Fun in play |
|---|---|---|---|
| *Canvi de lloc* | skill, white | swap places with a mate within 4 and in sight, no roll (answer 659 A: never a foe) | pull a fallen friend out of a ring of wolves; step the archer to safety |
| *Marca del caçador* | skill, white | roll against CA; a marked foe takes 1 more damage from every blow until the fight ends | the party agrees on a target; the bow marks, the sword finishes |
| *Bengala* | skill, green | lights a 2-square blast within 6: hidden foes there show and secrets there are found, no roll; 2 uses per short rest | the scout's answer to the cave: «tiro una bengala al passadís» |
| *Provocació* | skill, white | roll against CA; the foe's next turn goes for whoever taunted it, if it can reach them | the tank keeps the wolves off the healer; the bot really obeys it |
| *Impacte vampíric* (was *Set*) | weapon passive, green | a blow with that weapon that hurts heals its wielder 1, at most once a round (answer 659 A; 2 in blue and 3 in purple, answer 664 A) | a slow, steady weapon for whoever stands in front |
| *Coratge desesperat* | character passive, green | +2 damage while at a third of health or less | the comeback; risky, loud, memorable |

Rarities follow the power the skill creator works out (swap, mark and taunt come out white, the flare green); the two passives are green because what they do is new.

## Rules
- New skill effects: `swap`, `mark`, `flare`, `taunt`. They have names and help texts, power values (swap 2, mark and taunt 1.5, flare 1), lines in the fight (*Llop: marcat*, *La zona s'il·lumina*…), and the gem editor lists them with the others.
- New gem **traits**, for character and weapon passives: `drain` and `lastStand`. The gem editor has *Tret* (*Cap*, *Impacte vampíric*, *Coratge desesperat*) and the piece card shows it.
- A marked foe keeps the mark until the fight ends; a taunt lasts until the end of the taunted foe's next turn; the bot gives an attack that reaches its taunter 100 extra, and walks towards it.
- The bot uses them (answer 653 A): it marks an unmarked foe when the party is big enough for the extra blows to add up, lights up a spot where it knows a foe is hidden, taunts a foe standing beside a mate more hurt than itself, and swaps places with a mate below 40% health who stands beside a foe while it does not.

## Maps
See *Maps* in the GDD Content once they are made: a few maps to try these pieces in, not tied to any place yet.

## Decisions
- All six are accepted (answer 659 A, 2026-11-03), with two changes: *Set* becomes *Impacte vampíric* and heals at most 1 a round (higher rarities may heal more), and *Canvi de lloc* only works with mates in sight.
- They come from the *Quincallaire de nit*, met at night on the roads (two of the six each meeting), and from the first wins of arena challenges 2 to 7 ([Content 5 and 7](../../GDD/GDD_Content.md#7-meetings-on-the-roads)); the bot learns to use them (answer 653 A).

## Open questions for Marc
1. Should monsters learn some (a goblin that taunts, a bandit chief who swaps)?
2. More of them? Ideas left out: a decoy that draws foes, a shield an ally can share, a blow that echoes on the next turn, footprints that show where a foe walked.

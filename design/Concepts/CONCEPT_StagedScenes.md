# Concept: Staged Scenes

Status: `Exploring` · Started: 2026-11-10

## Idea
S 28 changes plans (answer 916 A): before chapter 2's content, the game learns to stage moments. Marc: «per a la 28, crec que podem fer un canvi de plans i fer "escenes", aquestes són moments on alguna cosa ocorre, els personatges es mouen, parlen, l'escenari potser canvia». The first one is the council of Estanyol played out in the square; then the way through the Weavers' door into chapter 2, and other moments of chapter 1 that introduce the world or a mechanic. Chapter 2's content moves to S 29.

## Answered
- **909 A, the scenes we have grow**: a scene's step can also stage things on the place's map while its text shows, so dialogue and movement stay one tool, and the council of Estanyol moves into the square of Estanyol.
- **910 A, on the place's battle map**: with the real scenery, the camera following the action, the interface hidden and the text in a box at the bottom.
- **911 A, a first set of beats, plus effects** (Marc: «podem afegir un efecte de partícules (o sprite), per fer un canvi d'escenari: una roca cau, l'efecte aixeca pols, la roca està al terra»): someone walks to a square and turns; speaks, with a bubble and the text; appears or goes away; makes a gesture (❗, ❓, 💢); the camera moves or zooms; a wait; the scenery changes (a door opens, decor appears or goes); and a particle or sprite effect that covers a change, such as dust raised by a falling rock that then lies on the ground.
- **912 A**: a scene can place and turn the players' characters (to face whoever speaks), but never makes them say anything: the party speaks through its choices.
- **913 A, beat by beat**: each step plays by itself and then waits for *Següent*, as now; in the *Videojoc* it can go faster, and the master can move on for everyone or skip it.
- **914 A, in the world's JSON first**: written by Claude with Marc; the master's editor comes later.
- **915 A, first scenes**: the council of Estanyol staged (the three tables in the square, Oriol's chair falling, Ferran's fist on the table, the people stepping back), then the way through the Weavers' door into chapter 2.
- **916 A**: S 28 is staged scenes, the system and the council; chapter 2's content moves to S 29.
- **917 A, six moments of chapter 1, and the world map** (Marc: «per si de cas, fem que una escena pugui mostrar el mapamundi, una altra de les accions possibles»): the arrival at Estanyol after the characters are made (Tomàs runs into the square for help, people step aside, Gener looks at the pond, lower than ever); the goats of the Prat (a goat lowers its head, stamps and charges a fence that breaks in dust: foes warn before they strike); Fra Simó's hermitage when the letter is handed in (he walks to the Weavers' mural and tells of the Veins, the Drinkers and the Weavers); the Font Negra's well (the black water clears for a moment and the Weavers' door glows below); the Mina Vella's entrance (a rock falls in dust, Ferran's people bar the way, his deal); and the Engolidor rising as the lake drains. A beat can also show the world map.
- **918 A, mechanics that have a place and a person**: the Mestra dels gremis pinning the first mission on the board, the jeweller merging two gems in front of the party, Quim telling a rumour in the tavern that puts a place on the map, and the first rest room's fire lighting up. First-time hints stay for controls and screens.
- **919 A, the groups' first appearance staged**: Oriol in the market among Order soldiers nailing up an edict; Fra Simó at the hermitage (the scene above); Ferran at the mine (the scene above).
- **920 A**: a scene plays when its moment comes; the master can start any scene from the place editor. There are no campaigns to care for yet (Marc: «no estem ni en alpha, no hi ha campanyes encara»).
- **921 A, short as a rule**: 20 to 60 seconds and 4 to 10 beats, as a general idea; some can be shorter, and a very important one much, much longer.

## The dialogues
After the first scenes were merged, Marc: «crec que els diàlegs poden ser més macos».

- **922 A, both**: how the dialogues look and how they are written.
- **923 A, a visual novel's box**: the speaker's portrait large beside the text, their name on a plate in their group's colour (blue for the Order, green for the Equilibri, red for the Rupturistes, a neutral brown for the village), a dark parchment box, and the text appearing letter by letter (touching it shows it all).
- **924 A, comic bubbles**: round bubbles with a tail pointing at the speaker, popping in with a small jump; a shout gets a larger, spiky bubble.
- **925 A, voice apart from narration**: what a character says goes in the box with their face, short and lively; narration goes in italics with no face, as the narrator's voice. Every scene is reviewed so each character speaks their own way: Oriol curt and soldierly, Fra Simó calm and wise, Ferran direct and bitter, Gener a man of the village, Tomàs frightened.

## After the first playtest
Marc tried the scenes on the server and listed what to improve; the clear ones were fixed at once (the camera, the party, the end, Enter), and four went to questions.

- **926 A, an automatic mode**: a *▶ Automàtic* button in the box, remembered on each device: once the beats and the text are done it waits a reading time (about 2 seconds plus 50 ms a letter) and goes on by itself; steps of the same speaker follow on without moving the camera; it stops at answers, rolls and decisions; at a table only the master can turn it on.
- **927 A, a speaking mark instead of a bubble**: over whoever speaks, only a clear mark (a bubble with moving dots), larger and red for a shout; the words are only in the box below.
- **928 A, the interface's own colours** (Marc: «podem afegir sens dubte un color del grup (o reputació) de la persona que està parlant de forma subtil en algun punt»): the box uses the interface's dark blue panel, the portrait's frame a touch of gold, and the speaker's group colour shows subtly on the box's top edge and glow.
- **929 A, a text size** (Marc: «si cal reorganitzar el menú d'opcions perquè s'està fent gran, està bé, apuntem que en un futur hem d'augmentar-lo com a mínim (més sons, gràfics...) però encara no toca»): *Mida del text* in *Opcions*: Petita, Normal, Gran or Molt gran (90 %, 100 %, 120 %, 140 %), for the whole interface, kept on each device.

All questions are answered.

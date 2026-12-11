// "Informações Gerais" tab in English (same structure as guide.js; used when descriptions are in English).

export const BP = {
  steps: [
    { p: "P1", min: 1.0, max: 1.2, unlock: "The character's 3 unique perks unlock at Tier I for every character on the same side." },
    { p: "P2", min: 1.0, max: 1.2, unlock: "The 3 unique perks go up to Tier II for everyone." },
    { p: "P3", min: 1.0, max: 1.2, unlock: "The 3 unique perks go up to Tier III (max) for everyone." },
  ],
  notes: [
    "Values in millions of Bloodpoints: the big number is the total from level 1 with no prestige; below it, the cost of that step alone. The 20,000 prestige node of each step is included. The range comes from the rarity of the nodes that show up and how many the Entity consumes.",
    "After P3 nothing changes for perks: P4 to P6 give the 3 bloodstained pieces, P7 to P9 the 3 charms, P25 the prestige badge and P50/P75/P100 the silver, gold and iridescent frames.",
    "Prestiging no longer wipes the inventory (since patch 6.1.0): items, add-ons and offerings you bought stay with you.",
  ],
};

export const BP_TIPS = [
  { t: "The wallet caps at 5 million", d: "BP from trials and Tome challenges stop coming in above 5,000,000. Spend before double-BP events or the bonus is lost. Codes and login rewards ignore this cap." },
  { t: "Auto Bloodweb in blocks under 50 levels", d: "The auto button appears after your first prestige on any character. In patch 10.3.0 BHVR itself listed as a known issue an error when levelling 50 or more levels at once: go up 49 at a time." },
  { t: "Prioritize who gives the perks you use", d: "P3 is what matters for perks. Before pouring BP into a favourite-looking character, take to P3 whoever unlocks the perks you put in every build (each character's list is in the Survivors and Killers tabs)." },
  { t: "Buying from the Shrine is a real shortcut", d: "A perk bought with Shards at the Shrine of Secrets goes straight to Tier III for everyone. Check the Shrine every week before prestiging someone just for one perk." },
  { t: "BP offerings pay more in long trials", d: "Offerings like Bloody Party Streamers add up for everyone in the trial. Use them when you expect a long match (strong killer, big map); in a quick loss the bonus yields almost nothing." },
  { t: "Queue incentive", d: "When one side has a long queue, the game gives a BP bonus to the other side (icon on the Play button). Switching sides at those times speeds up P3 a lot." },
  { t: "Daily rituals pay 5,000", d: "Since 9.0.0 each daily ritual gives 5,000 BP. Take all three every day even if you won't play much." },
];

export const SURVIVOR = [
  { g: "Chase", icon: "chase", tips: [
    { t: "Plan the next tile before leaving the current one", d: "The costliest mistake is dropping a pallet with nowhere to go. While looping, look around and pick the next strong spot; only drop the pallet when the killer is committed to going around." },
    { t: "A pallet dropped too early is a wasted pallet", d: "Drop it when the killer is close enough to be stunned or forced to break it. A pallet dropped 10 metres away only costs you the resource and gives the killer time to kick it." },
    { t: "Run in a straight line only when it pays", d: "Against a 4.6 m/s killer you lose about 0.6 m per second in a straight line. Only cross open ground when the gap is already big enough to reach the next tile." },
    { t: "Bloodlust is your cue", d: "After 15, 25 and 35 seconds of continuous chase the killer gets faster. If he hasn't caught you by ~15 s, make him break a pallet (that resets Bloodlust) or break line of sight instead of dragging the loop. Out of chase it drains 20% per second." },
    { t: "Window mind game: stop looking back as he arrives", d: "A good killer reads where the survivor's camera points. Near the vault, turn the camera forward and decide by the terror radius sound and the red stain." },
    { t: "Use Exhaustion at the right time", d: "Exhaustion doesn't recover while you run. Walk or stand still (crouching counts) when you have room to recover Sprint Burst and the like." },
    { t: "Breaking line of sight beats speed", d: "If the killer loses sight of you, he depends on scratch marks and blood. Turn behind tall walls, crouch right after the corner and change direction: many killers follow the last direction they saw." },
  ]},
  { g: "Generators and objectives", icon: "generators", tips: [
    { t: "A generator takes 90 s alone", d: "With two survivors it doesn't halve: each adds less (cooperation penalty). Four on the same generator is almost always a waste: spread out over generators far from each other." },
    { t: "Don't leave the last 3 generators together", d: "If the remaining generators are close, the killer defends all three at once (3-gen) and the trial stalls. Start with the middle generators that are close to each other and leave the spread-out ones for last." },
    { t: "Stop the kicked generator's regression", d: "A quick tap is no longer enough: since patch 7.5.0 you must repair 5% of the generator (about 4.5 s alone) to stop regression. Go back once the killer leaves and stay until you pass the 5%." },
    { t: "Failed a skill check? Leave if it's dangerous", d: "The failure makes noise and notifies the killer. If he's close, it's better to let go of the generator and hide than to try to finish it." },
    { t: "Totems: only cleanse the ones that matter", d: "There are up to 5 totems per map. Cleansing them all without knowing if there's a hex eats time that should go to generators. Prioritize when the killer is clearly using a Hex or when you have nothing better to do near one." },
  ]},
  { g: "Hooks, healing and rescues", icon: "unhook", tips: [
    { t: "Each hook stage lasts 70 s", d: "Don't rush the unhook in the first second with the killer next to the hook: it just hands over the trade. Wait for him to leave or for the save to be safe, but before the stage ends." },
    { t: "Unhooking with the killer near: protect the rescued", d: "When saving near the killer, stand between him and the unhooked survivor and take the hit. Since patch 10.1.0 the unhooked survivor gets 10% Haste, Endurance and Elusive for 10 s (no Elusive once all generators are powered): use it to run far, not to heal right there." },
    { t: "Healing isn't always worth it", d: "A full heal takes 16 s (alone, no bonuses). Against a killer who injures from range or applies an effect (Legion, Plague, Nemesis), it's often better to play injured and do generators." },
    { t: "Don't unhook when anti-camp is almost full", d: "If the killer is camping, the anti-camp meter fills and the survivor frees themself. Since 9.3.0 it fills 1x in the first 10 s, 2x between 10 and 20 s and 4x after that, within 16 m of the hook." },
    { t: "Don't let dying-state recovery pin you down", d: "Since 9.2.0 recovery in the dying state is automatic. Crawl away from the killer and toward teammates while it rises." },
  ]},
  { g: "Stealth and information", icon: "stealth", tips: [
    { t: "The heartbeat isn't the only warning", d: "Listen for crows taking off, birds, the red stain on the ground and the sound of pallets breaking. A silent (Undetectable) killer still startles crows." },
    { t: "Crouching behind something tall beats a locker", d: "Lockers are a trap: perks and powers reveal or check lockers. Prefer crouching behind walls and moving when he gets close." },
    { t: "Scratch marks fade, blood doesn't", d: "Injured, you leave blood and groan. If you hide while injured, walk (walking leaves no scratch marks) and pick spots with loud ambient noise (generators, water)." },
    { t: "Tell the team where the killer is", d: "In a group with friends, call the direction and who is in chase. In solo, use the HUD icons: each teammate's chase and hook icons say who is busy." },
  ]},
  { g: "Endgame", icon: "exit", tips: [
    { t: "A gate takes 20 s to open", d: "Start opening when the killer is far away or chasing someone else. Don't stay mid-gate with the killer coming: he can interrupt you." },
    { t: "The Endgame Collapse lasts 120 s", d: "The timer slows while someone is hooked. If teammates are in danger, use the collapse time to save with the gate already open." },
    { t: "Hatch with two alive", d: "The hatch only appears, already open, when one survivor remains: with two alive there's no point in looking for it. Keep doing generators and, once alone, walk the map listening for its wind. If the killer closes it, a key (uncommon or better) opens it again." },
    { t: "Leave: don't taunt at the exit", d: "Standing in the gate taunting gives the killer a chance to get you with a ranged hit or power. Extra points aren't worth dying." },
  ]},
  { g: "Common mistakes", icon: "dying", tips: [
    { t: "Following the teammate who is being chased", d: "Running toward the one being chased brings the killer to you too. Unless it's to save or take a hit, move away." },
    { t: "All survivors in the same corner", d: "A grouped team makes life easy for killers that hit several at once (Plague, Legion, Nurse, Huntress)." },
    { t: "Healing in the middle of open ground", d: "Heal behind a wall, away from generators the killer patrols." },
  ]},
];

export const KILLER = [
  { g: "Pressure and generators", icon: "breakgen", tips: [
    { t: "Pick the 3 generators you will defend", d: "At the start, see which generators are close to each other and leave them for last. Patrolling 3 generators together wins many trials even without many downs." },
    { t: "Kick generators with intent", d: "Kicking removes a percentage and starts regression, but there is a kick limit per generator. Kick when the generator is high and you can't stay; don't waste time kicking a generator with little progress." },
    { t: "A chase that's too long is a loss", d: "If a survivor holds you for more than 30-40 s on a strong tile, break the pallet or switch targets. On average each survivor does a whole generator every 90 s." },
    { t: "Use Bloodlust to your advantage", d: "After 15, 25 and 35 s of chase you gain speed. It's lost when you break a pallet, land a hit or use your power: on short loops it's sometimes better to just go around and let Bloodlust build." },
  ]},
  { g: "Chase", icon: "slash", tips: [
    { t: "Cut them off: don't follow, anticipate", d: "A looping survivor runs in a circle. Walk toward where they'll come out, not where they are. On tiles with a window, stand on the side that forces them to choose." },
    { t: "Watch where the survivor looks", d: "Someone who constantly looks back is deciding their next move by what they see. Faking one way and coming back (mind game) only works if they are watching you." },
    { t: "Pallet: break it or go around?", d: "If the tile has a pallet and a window together, break it: otherwise the survivor will alternate forever. If the pallet is weak (you go around in 2 s), don't break it and keep Bloodlust." },
    { t: "Release the lunge at the last moment", d: "The lunge (holding attack) covers more distance. Releasing too early makes you miss and slows you down. Wait until the survivor stops gaining distance." },
  ]},
  { g: "Hooks and decisions", icon: "hook", tips: [
    { t: "Spreading hooks pays more than killing one", d: "Hooks on different survivors put everyone close to death and force risky saves. Scourge Hook and regression perks also like spread hooks." },
    { t: "Don't stand at the hook", d: "Anti-camp is active within 16 m of the hook and fills faster the longer you stay (9.3.0). Go to nearby generators and come back, or look for whoever came to save." },
    { t: "The rescuer is usually injured or nearby", d: "After a save, the rescuer is the easiest target: the unhooked survivor has Haste, Endurance and Elusive for 10 s (10.1.0)." },
    { t: "The basement hook is the last option", d: "Taking someone to the basement is safe against saves, but costs a lot of walking time. Only worth it when it's close." },
  ]},
  { g: "Endgame", icon: "endgame", tips: [
    { t: "Hatch: close it when you can", d: "If you find the hatch with the last survivor alive, close it: that starts the collapse and they have to open a gate (20 s)." },
    { t: "Two gates far apart: stand in the middle", d: "At the end, position yourself between the gates and use the lever sound. A survivor opening a gate is stuck there for 20 s." },
  ]},
  { g: "Common mistakes", icon: "dying", tips: [
    { t: "Chasing someone on a strong pallet", d: "Switch targets when the tile is too strong; nothing forces you to win that chase." },
    { t: "Ignoring the map", d: "Generators and terrain decide the trial before the first chase. Spend the first 20 s reading the map." },
  ]},
];

export const NUMBERS = [
  { t: "Speeds", d: "Running survivor: 4.0 m/s. Killers: most 4.6 m/s (115%); some 4.4 m/s (110%); the Nurse walks at 3.85 m/s and the Shape at 4.2 m/s in Stalker Mode. Crouching and walking are much slower." },
  { t: "Bloodlust", d: "Tiers 1, 2 and 3 after 15, 25 and 35 s of continuous chase: +0.2 m/s per tier. Lost at once on a hit, a pallet break or using the power; after losing the chase it drains 20% per second." },
  { t: "Generator", d: "90 s for one survivor alone, no bonuses. A kick removes 5% progress and starts regression, which only stops once a survivor repairs 5% (7.5.0). Each generator takes at most 8 regression events." },
  { t: "Hook", d: "3 hooks kill (the third kills outright). Each stage lasts 70 s (8.2.0). Anti-camp at 16 m (9.3.0): fills 1x from 0 to 10 s, 2x from 10 to 20 s and 4x after." },
  { t: "Unhook", d: "The unhooked survivor gets 10% Haste, Endurance and Elusive for 10 s (10.1.0; it used to be 15 s without Elusive). No Elusive once all generators are powered. Endurance absorbs a hit that would down you; after that you get Deep Wound." },
  { t: "Simultaneous hooks", d: "If all remaining survivors are hooked at the same time, all are sacrificed (9.1.0). With two alive, if both fail the hook struggle, the game skips to the sacrifice." },
  { t: "Healing", d: "A full heal takes 16 s with one survivor healing another. Med-kits and perks speed it up." },
  { t: "Totems", d: "Up to 5 per map. Many Hexes don't start lit: a dull totem ignites mid-trial once the perk's condition is met (10.1.0 and 10.2.0)." },
  { t: "Endgame", d: "Gate: 20 s to open. Collapse: 120 s, slower while someone is hooked." },
  { t: "Terror radius", d: "Most killers have 32 m. At 24 m: Wraith (since 10/12/2026), Hag, Pig, Spirit, Ghost Face, Trickster, Onryō, Skull Merchant and Animatronic. At 40 m: Hillbilly, Blight, Mastermind and Ghoul. Huntress has 20 m, and some change it with their power (e.g. Krasue: 32 m in body form and 40 m in head form)." },
  { t: "Crows", d: "A survivor idle for too long gets crows that reveal their position: 80, 100 and 120 s (9.3.0)." },
];

export const EFFECTS = [
  { k: "se-exposed", t: "Exposed", d: "A basic hit downs you straight from healthy. When it shows up, don't let the killer get close: use the strongest resource in the area now.", fix: "No action removes it: it ends when its timer or source condition ends. If it comes from Hex: Devour Hope, cleansing the lit totem removes it at once. Beware of Hex: Haunted Ground: cleansing or blessing its totem is what makes everyone Exposed." },
  { k: "se-broken", t: "Broken", d: "You can't be healed until it ends. Stop looking for heals and do objectives; healing you is wasted time.", fix: "Ends when the timer runs out or the source goes away: remove the Animatronic's axe, cleanse the Plague's infection at a pool, cleanse the Hex applying it. Until then, don't waste time looking for heals." },
  { k: "se-deepWound", t: "Deep Wound", d: "You must mend before the meter runs out or you go down. Mend away from the killer, but don't wait: running with a low meter is one step from the ground.", fix: "Mend: hold the action button alone, away from the killer. Mending doesn't heal, it only stops the meter; if you're hit again before finishing, you go down." },
  { k: "se-enduranceSurvivor", t: "Endurance", d: "Absorbs a hit that would down you and turns into Deep Wound. Using Endurance to protect a teammate is one of the strongest plays in the game." },
  { k: "se-haste", t: "Haste", d: "Extra speed for a while. Use it to reach a strong tile, not to run aimlessly in a straight line." },
  { k: "se-hindered", t: "Hindered", d: "Slower. If the killer makes you Hindered, chase around short obstacles; in the open you lose.", fix: "Ends over time; leave the area causing it (the Clown's gas, the killer's power) so it doesn't renew." },
  { k: "se-exhausted", t: "Exhausted", d: "Blocks exhaustion perks. Only recovers while walking or standing still.", fix: "Only recovers while walking or standing still (crouching counts); running freezes recovery. The Vigil perk speeds it up." },
  { k: "se-oblivious", t: "Oblivious", d: "You don't hear the terror radius. Look around more and rely on footsteps and the red stain.", fix: "Ends over time or when the source goes away (e.g. removing the Animatronic's axe, cleansing the Hex applying it)." },
  { k: "se-undetectable", t: "Undetectable", d: "The killer has no terror radius and no aura. Startled crows and footsteps are the warning left." },
  { k: "se-mangled", t: "Mangled", d: "Healing is slower. With Mangled, only heal if you have time to spare.", fix: "Ends over time. While it lasts healing still works, just slower: wait it out if you're not in a hurry." },
  { k: "se-vision", t: "Blindness", d: "You don't see auras. Aura perks stop helping until it wears off.", fix: "Ends over time or when its source goes away (killer perk or add-on); cleansing the Hex applying it removes it." },
  { k: "se-incapacitated", t: "Incapacitated", d: "You can't do actions like generators, healing and totems. Do whatever removes it (each killer has its own way) before anything else.", fix: "Do the action the killer requires: crush the Twins' Victor with Remove, for example. While it lasts, help teammates with information and distraction." },
  { k: "se-madness", t: "Madness (Doctor)", d: "Tier 3 blocks actions until you snap out. Leave the Doctor's area before snapping out.", fix: "Snap out by holding the action button, ideally away from the Doctor; at tier 3 it's mandatory before any action." },
  { k: "se-cursed", t: "Cursed", d: "Sign of an active Hex on you. Look for the lit totem: cleansing it removes the effect.", fix: "Cleanse the lit Hex totem: the effect is removed from everyone at once." },
  { k: "se-blessed", t: "Blessed", d: "A boon totem is active. Killers can snuff the boon by kicking the totem; a survivor can bless another totem." },
  { k: "se-revealed", t: "Revealed", d: "The killer sees your aura. Change direction when the reveal ends: he'll go where he saw you.", fix: "Ends over time; no action removes it. Change direction when it ends: the killer goes where he saw you." },
  { k: "se-bleeding", t: "Haemorrhage", d: "You bleed more and half-finished healing regresses. It makes hiding harder.", fix: "Heal or get healed: once healthy, the bleeding stops. Meanwhile, your healing progress regresses if you stop halfway." },
  { k: "se-sleepPenalty", t: "Dream State (Nightmare)", d: "Asleep, you see the Nightmare's powers and he sees you better; dream pallets may be fake.", fix: "Wake up: use an alarm clock on the map, fail a skill check on purpose, or have a teammate wake you." },
];

export const DELISTED = {
  "Good Guy": "Removed from the store since 24/11/2026 (Chucky chapter): only those who already bought him can play him. The chapter had no map.",
  Shape: "Removed from the store since 19/01/2026 (HALLOWEEN chapter): only those who already bought him can play him. The Lampkin Lane map left the game.",
  Cenobite: "Removed from the store since April 2025 (Hellraiser chapter): only those who already bought him can play him. The chapter had no map.",
  "Laurie Strode": "Removed from the store since 19/01/2026 (HALLOWEEN chapter): only those who already bought her can play her; her perks stay with whoever unlocked them.",
};

export const KILLERS = {
  Trapper: {
    with: ["A trap pays most in tall grass right at the exit of a strong pallet or where the survivor lands after a window: they can't see it and are looking back.", "Bag add-ons (start with more traps) change the killer: fetching traps on foot is what slows the Trapper the most.", "Before the last generator, trap the final 3 generators and the routes between them; in the endgame, a trap in front of the gate holds the opening."],
    vs: ["In chase, don't repeat the loop path: the trap is usually in the grass you've already passed twice.", "Disarming a trap near a strong tile costs you a few seconds and him a whole walk.", "When caught, only try to escape with the killer far away: each attempt makes noise and teammates free you much faster."],
  },
  Wraith: {
    with: ["Cloak far from the survivor: the bell is heard up to 24 m away.", "Start uncloaking before reaching the tile: leaving invisibility gives a 1.1 s speed burst that catches whoever is still deciding on the pallet.", "Invisible, you see survivors on generators without being seen: use it to pick who to go for first."],
    vs: ["A flashlight on the cloaked Wraith forces him to uncloak and slows him for a moment.", "Heard the bell close and see no one? Look for the shimmer in the air and head to the nearest strong tile.", "When he uncloaks mid-loop, drop the pallet right away: he lost the burst."],
  },
  Hillbilly: {
    with: ["The chainsaw is also transport: cross the map with it between a hook and a generator.", "Overheat locks the chainsaw: don't rev for nothing in a short chase.", "In a loop, don't force the chainsaw: walk normally and only rev when the survivor leaves for open ground."],
    vs: ["In the open you lose: hug obstacles and take tight turns, the chainsaw turns poorly.", "The engine roar warns of the sprint: the moment he revs, switch sides of the obstacle.", "Make him bump into walls: a collision leaves the Hillbilly stuck for a while."],
  },
  Nurse: {
    with: ["Count the blink charges: after the last one she is fatigued and slow; missing the last one is what gives the survivor distance.", "Listen more than you look: groans and footsteps tell where the survivor is behind the wall.", "On indoor maps with floors, practise blink distance: a slightly short blink beats one that's too long."],
    vs: ["Break line of sight and stay quiet: she goes through walls, so what matters is that she doesn't know where you are.", "Change height (stairs, drops): aiming the blink becomes much harder.", "After a missed blink, run away in the opposite direction: that's your window."],
  },
  Shape: {
    with: ["Stalk idle survivors from afar (generators, healing): it fills Evil Within without starting a chase.", "Tier 3 downs in one hit for a limited time: save it for when survivors are grouped or someone is unhooking.", "At tier 1 he is slow and has no terror radius: chasing at that tier is almost never worth it."],
    vs: ["No terror radius at tier 1: the warning is seeing his head behind something; leave his line of sight to deny stalk.", "At tier 3 treat it like Exposed: play safe from the start of the chase.", "When he is stalking you, go somewhere enclosed: he needs to see you to fill up."],
  },
  Hag: {
    with: ["Traps at pallet exits and on the route to the hook punish both the runner and the rescuer.", "Teleporting to a triggered trap is the power: place marks where you can get to quickly.", "Lock the hook with traps around it after hooking."],
    vs: ["Crouch and walk over the mark to not trigger it.", "A flashlight destroys the trap: clear the ones near generators and the hook.", "If you triggered it, run away from the phantom: she appears at the mark."],
  },
  Doctor: {
    with: ["Shock cancels pallets and windows: use it as the survivor reaches the vault.", "Static Blast reveals everyone in range: use it when you arrive near a group of generators.", "Madness tier 3 pulls the survivor off the generator to snap out: that's generator time lost for them."],
    vs: ["Snap out away from the Doctor: close by he catches you mid-action.", "Don't drop the pallet at the exact moment he expects: delay or rush it by half a second.", "Static Blast has a warning: when you hear it, get behind something and don't run into the open."],
  },
  Huntress: {
    with: ["Aim a bit ahead and above: the hatchet drops with distance.", "Reload at lockers when you're down to 1 or 2: no hatchets in a chase means losing the chase.", "Hatchet after a pallet: the survivor relaxes after dropping it and runs in a straight line."],
    vs: ["While winding up she's slow: break line of sight with tall obstacles or change direction.", "Don't run straight across open ground: zigzag near obstacles.", "The louder the lullaby, the closer she is: use the sound to know when to leave the generator."],
  },
  Cannibal: {
    with: ["The chainsaw catches on short tiles: use it when the survivor waits next to the pallet.", "Hitting an obstacle causes a tantrum: manage the charges.", "Very strong in the basement and near the hook: grouped survivors are easy targets."],
    vs: ["Drop the pallet earlier than against other killers: the chainsaw reaches.", "Never group up with him nearby.", "Move away in a straight line while he charges: the range is short."],
  },
  Nightmare: {
    with: ["Dream Snares on windows and Dream Pallets on already-dropped pallets.", "Teleport to generators: use it to defend the last 3.", "Sleeping survivors see fake pallets: force them into tiles with dream pallets."],
    vs: ["Alarm clocks on the map wake you up: use one before a chase.", "A failed skill check on a generator also wakes you up (at a cost).", "Dream pallets glow differently: look before dropping."],
  },
  Pig: {
    with: ["Traps only activate after a generator is completed: put them on early.", "Ambush (crouched) gives a long dash: use it on short tiles.", "Crouched she has no terror radius: use it to get close to generators."],
    vs: ["With a trap, go to the nearest box right away: every wrong box is lost time.", "No terror radius when crouched: look around.", "The dash roar is a warning: switch sides."],
  },
  Clown: {
    with: ["The purple bottle (Afterpiece Tonic) slows the survivor: throw it where they'll come out.", "The yellow bottle (Antidote) gives speed: use it to catch up.", "Bottles on pallets make it harder for the survivor to use them."],
    vs: ["Get out of the purple gas: you're slowed and skill checks get harder.", "Use his yellow bottle when it lands near you.", "Avoid small tiles where the gas covers everything."],
  },
  Spirit: {
    with: ["During phase you don't see the survivor: use sound (footsteps, breathing) and moving grass.", "Phase toward where they'll come out, not where they are.", "Very strong at punishing hook saves."],
    vs: ["Stand still or walk when she phases: she hears you run.", "A husk standing still means phase: leave in an unpredictable direction.", "Crouch in tall grass: she relies on what she hears."],
  },
  Legion: {
    with: ["Feral Frenzy hits several survivors and applies Deep Wound: spread damage.", "Frenzy can't down anyone alone: finish with a basic attack.", "Vault windows in Frenzy to reach whoever thinks they're safe."],
    vs: ["Mend away from him: Deep Wound downs you if the meter runs out.", "In Frenzy he vaults windows fast: run to pallets, not windows.", "Groups are bad: he hits several in a row."],
  },
  Plague: {
    with: ["Vomit infects: infected survivors become easy to injure.", "When they cleanse at pools, you get Corrupt Purge (ranged damaging vomit).", "Against those who don't cleanse, full infection keeps them always injured."],
    vs: ["Only cleanse when necessary: each cleanse gives her the damaging vomit.", "Use obstacles to block the vomit.", "Don't group up: the vomit hits several."],
  },
  "Ghost Face": {
    with: ["Night Shroud: no terror radius; use it to get close to generators.", "Stalking crouched behind an obstacle is harder to spot.", "Once marked, the survivor goes down in one hit."],
    vs: ["Looking at him for a while reveals him and breaks Night Shroud.", "Stay in a group to reveal him faster.", "Move when you suspect him: he needs to see you to mark you."],
  },
  Demogorgon: {
    with: ["Portals speed you up a lot: place them near the generators you defend.", "Shred (lunge) catches survivors at the pallet.", "Leaving a portal gives speed to catch someone on a generator."],
    vs: ["Seal portals: it takes away his mobility.", "Shred has a charge-up: switch sides of the obstacle when you hear it.", "Avoid generators near an active portal."],
  },
  Oni: {
    with: ["Injured survivors drop blood orbs: collect them to fill the power.", "Blood Fury: Demon Strike downs in one hit.", "Demon Dash crosses the map fast."],
    vs: ["Heal up: injured, you drop orbs that fill his power.", "In Blood Fury, go to a strong tile and don't let him catch you in the open.", "Demon Dash is loud: listen and hide."],
  },
  Deathslinger: {
    with: ["Aim a bit ahead: the spear has travel time.", "Reel the survivor against obstacles: they can't escape.", "Reloading takes time: do it outside the chase."],
    vs: ["Break line of sight: without aim he's a slow killer.", "When speared, pull against obstacles to break the chain.", "Change direction the moment he aims."],
  },
  Executioner: {
    with: ["Rites of Judgment draws trails: carve the ground around the generators you defend and at strong tile exits; whoever steps on it gets Torment and shows up to you.", "Punishment of the Damned goes through walls and obstacles: on a tile with a wall, attack through it instead of going around.", "A downed survivor with Torment can go to a Cage of Atonement instead of a hook: the cage spawns away from you, so use it when the nearest hook is far."],
    vs: ["Torment only goes away when you're rescued from a cage or rescue someone from one: with Torment, avoid going down near him.", "Punishment is a straight wave: get out of its line, sideways to him, not behind the wall hoping for cover.", "Walk around the edges of the trails: nobody gets Torment without stepping on them."],
  },
  Blight: {
    with: ["Rushing and bumping into walls lets you change direction: use it to follow the survivor around the loop.", "Use rushes to cross the map between generators.", "Lethal Rush only after a wall bump: use it in the open."],
    vs: ["Stay near short obstacles and switch sides after the bump.", "Pallets and windows work: he can't vault while rushing.", "Don't run in the open."],
  },
  Twins: {
    with: ["Victor left alone reveals with Killer Instinct whoever walks or runs near him: leave him at a key generator while Charlotte patrols another.", "A pounce on a healthy survivor makes Victor latch on: they're Broken, Oblivious and Incapacitated, can't enter lockers or leave through the gate.", "Protect Victor: while you control Charlotte, survivors can crush him if he's idle."],
    vs: ["An idle Victor while Charlotte is controlled can be crushed: stomp him and he takes a while to regrow.", "With Victor latched on, do the Remove action to crush him; don't wait, you're Incapacitated.", "Victor's shrieks tell where he is: get out of range before the pounce."],
  },
  Trickster: {
    with: ["Blades build laceration: a fast sequence injures.", "Hits fill the Main Event; once active, you have unlimited blades for a while.", "Throw in straight lines in the open, not on tiles full of obstacles."],
    vs: ["Use tall obstacles to block the blades.", "The laceration meter drains over time: break line of sight to let it drop.", "During Main Event, hide behind something tall until it ends."],
  },
  Nemesis: {
    with: ["The tentacle infects and injures already-infected survivors.", "Levelling up makes the tentacle go through pallets.", "Zombies help find and slow survivors."],
    vs: ["Use vaccines to clear contamination.", "Stay away from zombies.", "The tentacle has limited range: keep your distance."],
  },
  Cenobite: {
    with: ["A chain stuck in a survivor slows and pulls them: use it in the open.", "A chained survivor hit by more chains gets fully bound.", "The Lament Configuration appears on the map: keep it near you."],
    vs: ["Solve the Lament Configuration: it stops the chain hunt for a while.", "Break the chain by turning against obstacles.", "The chain flies straight: switch sides of the obstacle when he aims."],
  },
  Artist: {
    with: ["A crow only damages along its flight path; after that it passes through obstacles and reveals nearby survivors: launch across the map to find who's on a generator.", "A swarmed survivor hit by a second crow takes damage: launch two in a row at the same target.", "In chase, leave idle crows covering the tile exit and launch when they come out."],
    vs: ["With a swarm on you, do the Repel action or enter a locker: she stops seeing your aura.", "A crow only hurts at the start of its flight: tall obstacles between you and her block it.", "An idle crow near the tile warns of the trap: leave through another side."],
  },
  "Onryō": {
    with: ["Project to a TV near the generators you defend: it raises Condemned for those nearby.", "Full Condemned makes the survivor ready to be killed by you: prioritize whoever already has a lot of Condemned.", "Demanifested you get close without warning; manifest near the survivor to attack."],
    vs: ["Take the tape from a TV and bring it to another active TV: that lowers your Condemned.", "The TV she used turns off for a while: use that time to go get the tape there.", "With high Condemned, stop everything and lower it before going down."],
  },
  Dredge: {
    with: ["Teleport between lockers: leave the Remnant near a key generator to return to it when needed.", "Nightfall fills when someone is injured, hooked or when you teleport: spread damage to reach darkness sooner.", "During Nightfall your teleports are faster with less cooldown: that's the time to pressure generators."],
    vs: ["Lock the lockers near generators and the hook: he's slow to exit a locked locker (each locker can only be locked once).", "Touching his Remnant disables it.", "In Nightfall, stay near teammates and tiles you know: the darkness is for everyone."],
  },
  Mastermind: {
    with: ["Virulent Bound is a grabbing lunge: use it to catch survivors at the window and slam them into walls.", "Each grab raises Uroboros infection; fully infected, the survivor is slowed.", "Also use the bounds to cross the map between generators."],
    vs: ["Use the first aid spray (in the cases) to clear the infection.", "When he charges the bound, switch sides of the obstacle: the grab goes straight.", "Full infection slows you: clear it before reaching the limit."],
  },
  Knight: {
    with: ["A longer patrol path gives the guard more hunt time: draw the path through the generators you want to protect.", "In summon mode, aim at a generator, dropped pallet or breakable wall: the guard goes there and kicks or breaks it.", "Carnifex breaks faster, Assassin runs faster in the hunt and Jailer hunts longer and detects better: pick by situation."],
    vs: ["When a guard detects you, he drops a standard and hunts you for a set time: run from the guard and the Knight until time runs out.", "Dropped pallets can become guard targets: don't count on them on a tile the Knight already marked.", "Stay away from the drawn patrol path: the guard follows that exact route."],
  },
  "Skull Merchant": {
    with: ["Place drones rotating over generators and strong tiles: scanned survivors fill the Lock On meter.", "A full meter gives a Claw Trap: the survivor is injured, Broken and broadcasts their location.", "Recalling a drone grants Undetectable for 8 s: use it to approach someone on a generator. A disabled drone can no longer be recalled (10/12/2026)."],
    vs: ["Hacking a drone takes at most 10 s and disables it for 20 s; failing fills part of your meter. That's short: hack only to cross the area right after.", "After being scanned you're immune to other scans for a few seconds: cross the area during that window.", "With a Claw Trap your position is broadcast: don't stay near teammates on generators."],
  },
  Singularity: {
    with: ["Biopods stick to vertical surfaces: spread them around generators to tag survivors with Slipstream without being near.", "A Slipstreamed survivor can get you teleporting next to them; Slipstream spreads to whoever is close.", "After a teleport you enter Overclock: you can't be stunned and break pallets/vault windows faster."],
    vs: ["Grab EMPs from the supply cases: they disable biopods and remove Slipstream.", "Stunning during Overclock doesn't work: trying only removes Overclock and leaves him 50% Hindered for 3 s.", "Stay away from teammates while Slipstreamed: it spreads."],
  },
  Xenomorph: {
    with: ["In the tunnels you cross the map and see survivors near the exits.", "In Crawler mode the tail attacks at range: use it on short tiles.", "Avoid survivors' flame turrets: they knock you out of Crawler mode."],
    vs: ["Place flame turrets on strong tiles and near generators: they knock the Xenomorph out of Crawler mode.", "Stay away from tunnel exits.", "The tail has a tell: switch sides when he pulls the tail back."],
  },
  "Good Guy": {
    with: ["Hidey-Ho Mode makes you Undetectable and spreads fake footsteps across the map: use it to reach generators unannounced.", "Slice & Dice is the charged dash of Hidey-Ho; chain it with Scamper to vault a window or slide under a dropped pallet.", "Scamper under pallets got faster in 10.2.2b (0.8 s): a dropped pallet doesn't protect much."],
    vs: ["Footsteps coming from everywhere mean Hidey-Ho: look around, don't trust the sound.", "He slides under dropped pallets: after dropping one, keep running.", "No terror radius in Hidey-Ho: watch for crows and movement on the ground."],
  },
  Unknown: {
    with: ["UVX bounces and creates a blast area: aim at walls to hit behind obstacles.", "A Weakened survivor loses health if they touch another blast area.", "Teleporting to hallucinations leaves a decoy: use it to shortcut to generators."],
    vs: ["Staring Down the Unknown removes Weakened.", "Remove hallucinations with Dispel; if you don't finish, you become Weakened and revealed.", "Airborne UVX makes you 6% Hindered: get out of the projectile's line."],
  },
  Lich: { with: ["Mage Hand lifts dropped pallets or holds an upright pallet for 4 s: use it when the survivor depends on that pallet.", "Dispelling Sphere reveals survivors and disables Magic Items for a while.", "Fly ignores windows and pallets: use it to reach the survivor after a vault."], vs: ["Open chests: Magic Items give defences against the spells.", "Archivist boots show the sphere; Skyguard ones show his aura during Fly.", "Change tiles when Mage Hand holds the pallet."] },
  "Dark Lord": { with: ["Hellfire (vampire form) passes over low obstacles: use it on tiles with short walls.", "Wolf form tracks blood and scratch marks and collects scent orbs for Haste; the pounce breaks pallets and walls.", "Bat form is Undetectable and teleports to vault points within 32 m."], vs: ["Against wolf form, don't run in a straight line leaving a trail of orbs.", "Against bat form, watch the windows near you.", "Get out of the line of Hellfire's flame pillars."] },
  Houndmaster: { with: ["Use the Search command to reveal and gain speed by following the dog's path.", "Chase makes the dog grab and pull the survivor; redirect it mid-run.", "Houndsense gives healthy survivors Deep Wound when injured."], vs: ["Stun the dog to break free; teammates can also rescue you.", "Endurance shortens the grab.", "Leave the Houndsense radius."] },
  Ghoul: { with: ["Kagune Leap latches onto vertical surfaces and pulls you forward; two leaps in a row with the second on a survivor grab them.", "Enraged Mode allows 3 leaps and a faster special vault.", "A perfectly timed grab-attack extends Enraged."], vs: ["Marked survivors lose the mark if fully mended or downed.", "He can't grab someone already marked: use that to protect teammates.", "Stay away from the vertical surfaces he uses."] },
  Animatronic: { with: ["Throw the axe: on a hit, Broken and Oblivious until the survivor removes it.", "Security doors: enter and exit from any other; exiting at a door in use grabs the survivor.", "Gains Undetectable for 20 s after exiting a door."], vs: ["Use the cameras to reveal his aura.", "Battery is limited: don't waste it.", "Remove the axe as soon as you can."] },
  Krasue: { with: ["Body form has a 32 m terror radius; head form 40 m and a special vault.", "Regurgitate (body) fills the Leech meter; Intestinal Whip (head) fills part of it.", "Headlong Flight crosses the map fast."], vs: ["Eat Glowing Fungus to lower the Leech meter; getting hit cancels it.", "In head form she can't break pallets: use pallets.", "Mind the larger terror radius."] },
  First: { with: ["Vine Attack and Undergate give Worldbreaker tokens.", "In the Upside Down you cross the map fast.", "With Worldbreaker active, the attacks injure."], vs: ["Use the Grandfather Clocks to speed up the end of Worldbreaker.", "Leave the vine attack area.", "Keep away when he comes out of the Upside Down."] },
  Slasher: { with: ["Omnipresent Evil makes you invisible and Undetectable, but unable to see survivors.", "Jump Scare moves you to a pallet, wall or window and breaks/vaults it.", "Throwing Spikes injure and pin to walls."], vs: ["Mist reveals idle survivors; footprints reveal those who move.", "Watch for Jump Scare at pallets.", "A hook spike prevents healing beyond injured."] },
  Judgment: { with: ["Control Divine Light longer to make the cast stronger. Zealous lasts only 30 s: use it right away.", "Hit survivors gain Heresy and lose generator progress on good skill checks.", "Exile or kill those with Heresy on their second hook."], vs: ["Repent at a Shrine of Judgment to lower Heresy.", "Free exiled teammates.", "Get out of Divine Light's path: after it the killer goes 8 s without the power."] },
  Terrifier: { with: ["Open the Bag of Toys and pick one of two toys.", "Toys injure healthy survivors and apply Torture to injured ones.", "A different Torture effect downs."], vs: ["Avoid taking two different Torture types: since 10.3.2 Endurance blocks the damage, but not the Torture.", "Bike Horn reveals and applies Oblivious.", "Taunting Terrified survivors gives Deadliness."] },
};

export const MAPS_GENERAL = [
  { t: "Indoor maps (Lery's, The Game, Midwich, RPD, Underground Complex, Hartshorne Mall, Nostromo)", d: "Sound and line of sight matter more than speed. Survivor: stairs and floor changes break chases; stealth pays a lot. Killer: aura and information perks are worth more here; straight-line mobility killers (Blight, Hillbilly) do less." },
  { t: "Maps with corn or tall grass (Coldwind, Red Forest)", d: "Survivor: crouch in the corn and change direction: the killer loses sight of you easily. Killer: follow scratch marks and blood, not what you see; the corn hides idle survivors." },
  { t: "Main building", d: "Almost every map has a main building with a strong window (God window). Survivor: take the chase there when the outside pallets run out. Killer: don't accept a long chase inside; block the window with a perk or switch targets." },
  { t: "Killer Shack", d: "It has a window and a pallet and shows up on almost every outdoor map. Survivor: a safe tile to hold 20-30 s. Killer: break the Shack pallet in the first chase there." },
  { t: "Realm offerings", d: "A realm offering picks the realm, not the map (since realm repeat prevention, 8.5.0). Only some offerings pick a specific map." },
];

export const MAPS = [
  { realm: "The MacMillan Estate", maps: [
    { n: "Coal Tower", d: ["S: small map full of short-wall tiles; hold chases by chaining nearby tiles, not on a single one.", "K: the central tower gives a high view; patrol the generators around it and break pallets early, since the map lost pallets in 9.3.0."] },
    { n: "Groaning Storehouse", d: ["S: the big central barn has a strong window and pallets; it's your place when the outside ones run out.", "K: the barn is long: instead of following inside, wait at the exit on the side the survivor will vault."] },
    { n: "Ironworks of Misery", d: ["S: the long main building is one of the strongest in the realm; use both floors.", "K: the map is long and narrow: defend generators close to the main building and avoid chasing inside it."] },
    { n: "Shelter Woods", d: ["S: there's no main building, only tiles and the Killer Shack: spend pallets carefully, they run out early.", "K: one of the most killer-favoured maps; short chases and many early downs."] },
    { n: "Suffocation Pit", d: ["S: the mine (main building) has a strong window; stay near it in chase.", "K: generators near the mine are the hardest to defend; leave them for last with kicks, not chases."] },
  ]},
  { realm: "Autohaven Wreckers", maps: [
    { n: "Azarov's Resting Place", d: ["S: car stacks make long tiles; use the view over the stacks to see the killer coming.", "K: the office is the main building; the realm's lighting was reworked in 9.3.0 and survivors are easier to see."] },
    { n: "Blood Lodge", d: ["S: the main lodge (reworked in 6.7.0) has strong loops; a long chase inside is viable.", "K: approach the lodge from the window side and force the survivor outside."] },
    { n: "Gas Heaven", d: ["S: the gas station and the diner are close: alternate between them.", "K: the diner has a strong window; break the gas station pallet to break the pair."] },
    { n: "Wreckers' Yard", d: ["S: lots of cars in a row; don't trust a single-car tile against a ranged killer.", "K: the map is open between the stacks: ranged killers (Huntress, Deathslinger, Trickster) do well."] },
    { n: "Wretched Shop", d: ["S: the big garage in the middle is strong; take chases there.", "K: the garages and generators are near the centre: protect the centre and don't chase to the edges."] },
  ]},
  { realm: "Coldwind Farm", maps: [
    { n: "Fractured Cowshed", d: ["S: the main barn has a strong window; the corn around helps you vanish.", "K: small rectangular map: patrol through the middle."] },
    { n: "Rancid Abattoir", d: ["S: the slaughterhouse has a window and a pallet; tile chains around it.", "K: lots of corn: use scratch marks and aura perks."] },
    { n: "Rotten Fields", d: ["S: a cornfield with no main building: stealth and direction changes are everything.", "K: few strong tiles; one of the most killer-favoured maps."] },
    { n: "The Thompson House", d: ["S: the house has a strong window and an upper floor; use it before the outside pallets.", "K: the basement may spawn in the house; the generators around it are easy to defend."] },
    { n: "Torment Creek", d: ["S: the silo complex is strong; corn all around.", "K: long map: pick one side to defend."] },
  ]},
  { realm: "Crotus Prenn Asylum", maps: [
    { n: "Disturbed Ward", d: ["S: the two-storey main building is big and strong; change floors to break the chase.", "K: greenhouse walls let you hit through thin geometry (official wiki); the realm lost pallets in 9.3.0."] },
    { n: "Father Campbell's Chapel", d: ["S: the chapel has an upper floor and a drop; heavy fog helps you vanish.", "K: patrol the centre and use sound: the fog hurts vision for both sides."] },
  ]},
  { realm: "Backwater Swamp", maps: [
    { n: "The Pale Rose", d: ["S: the boat is the main building with windows; water and brush hide you.", "K: water doesn't change anyone's speed, but its noise covers footsteps and groans: trust scratch marks more."] },
    { n: "Grim Pantry", d: ["S: the main house has a strong window.", "K: generators near the house come last; defend the centre."] },
  ]},
  { realm: "Léry's Memorial Institute", maps: [
    { n: "Treatment Theatre", d: ["S: indoor, corridors and rooms with windows; stealth pays a lot.", "K: the smallest map by area: patrol the central generators; straight-line mobility killers do less."] },
  ]},
  { realm: "Red Forest", maps: [
    { n: "Mother's Dwelling", d: ["S: big, with a strong main house; shrunk in 7.4.0 but still big.", "K: pick a side and defend 3 generators; the realm lost pallets in 9.3.0."] },
    { n: "The Temple of Purgation", d: ["S: the central temple has several entrances; use it to break line of sight.", "K: the temple in the centre makes patrolling easy; shrunk in 7.4.0."] },
  ]},
  { realm: "Springwood", maps: [
    { n: "Badham Preschool", d: ["S: the preschool is the main building; there are 5 map variations (I to V) with different houses.", "K: the houses change between variations: read the map in the first seconds before choosing the 3-gen."] },
  ]},
  { realm: "Gideon Meat Plant", maps: [
    { n: "The Game", d: ["S: indoor, two floors and holes to drop down: use the drops to escape.", "K: defend the upstairs generators; a chase downstairs is long."] },
  ]},
  { realm: "Yamaoka Estate", maps: [
    { n: "Family Residence", d: ["S: the mansion is big and strong.", "K: lost pallets in 9.3.0 and 9.3.2; chasing earlier pays off."] },
    { n: "Sanctum of Wrath", d: ["S: the two-storey shrine has a strong window.", "K: lost pallets in 9.3.0 and 9.3.2."] },
  ]},
  { realm: "Ormond", maps: [
    { n: "Mount Ormond Resort", d: ["S: the main lodge is strong; snow and light give good vision to everyone.", "K: lost pallets in 9.3.0."] },
    { n: "Ormond Lake Mine", d: ["S: the mine is the main building.", "K: compact map (132 sqT on the wiki): easy to patrol."] },
  ]},
  { realm: "Hawkins National Laboratory", maps: [
    { n: "The Underground Complex", d: ["S: indoor with catwalks and floors; the layout was adjusted in 9.3.0.", "K: many thin edges let you hit through (official wiki); use sound."] },
  ]},
  { realm: "Grave of Glenvale", maps: [
    { n: "Dead Dawg Saloon", d: ["S: the saloon has an upper floor and a window; run to it.", "K: the main street is long and open: ranged killers do very well."] },
  ]},
  { realm: "Silent Hill", maps: [
    { n: "Midwich Elementary School", d: ["S: indoor, two floors; change floors to break the chase.", "K: small map: patrol the nearby generators."] },
  ]},
  { realm: "Raccoon City", maps: [
    { n: "Raccoon City Police Station", d: ["S: indoor and big (East and West wings are variations): learn the main hall.", "K: navigating is hard; use information perks."] },
  ]},
  { realm: "Forsaken Boneyard", maps: [
    { n: "Eyrie of Crows", d: ["S: the tower (Eyrie) has a generator, several windows, breakable walls, catwalks and a balcony around it: go up and use the drops to break the chase.", "K: in 6.5.0 tiles were moved away from the tower and the Killer Shack so they don't form combined loops; break the tower walls early to close paths."] },
    { n: "Dead Sands", d: ["S: it doesn't have its sister map's tower; the centre is the Killer Shack, which becomes the most contested tile of the trial.", "K: compact map (140 sqT on the wiki), created in 8.6.0 to weaken the realm offering: patrolling from the Shack covers almost everything."] },
  ]},
  { realm: "Withered Isle", maps: [
    { n: "Garden of Joy", d: ["S: the main house is one of the strongest in the game.", "K: don't chase inside the house; defend the outside generators."] },
    { n: "Greenville Square", d: ["S: the cinema has 2 pallets, 3 windows, stairs and drops (official wiki).", "K: the pilgrim statue is a secondary landmark with a possible generator."] },
    { n: "Freddy Fazbear's Pizza", d: ["S: the pizzeria is the main building; the generator in front of the stage powers the animatronics.", "K: defend the stage generator."] },
    { n: "Fallen Refuge", d: ["S: the prison tower (added in 9.1.0) is a short-wall jungle gym with a generator.", "K: the tower generator is easy to defend."] },
  ]},
  { realm: "The Decimated Borgo", maps: [
    { n: "The Shattered Square", d: ["S: the central Gathering Hall has a generator upstairs, a pallet downstairs, two windows and two drops from the upper floor.", "K: the Marketplace and the Gallows are mutually exclusive: check which one spawned to know where the extra pallets are."] },
    { n: "Forgotten Ruins", d: ["S: Passages (magic doors) teleport from one area to another; 8.1.0 added more pallets on the ground floor.", "K: the dungeon under the Rotted Tower always has at least 4 hooks (8.0.2): hooking down there is safe, but far from generators."] },
  ]},
  { realm: "Dvarka Deepwood", maps: [
    { n: "Toba Landing", d: ["S: the ship (The Base) has 3 floors, with the generator on the 3rd-floor deck; the 1st and 2nd floors don't connect inside, and there are pallets under the ship: use the drops.", "K: the Alien Flower and the Rover always spawn in opposite corners and each has a generator; defend the centre and leave the ship for last."] },
    { n: "Nostromo Wreckage", d: ["S: the Nostromo is a big one-storey building with many windows, drops and 3 ramps; it has up to 3 generators (the mess hall one is guaranteed).", "K: with 2 or 3 generators in the same building, the Nostromo is your natural 3-gen; the Narcissus shuttle in a corner may hold the basement."] },
  ]},
  { realm: "Sleepless District", maps: [
    { n: "Trickster's Delusion", d: ["S: the night club always has a generator by the balcony with a pallet nearby; the market has a Killer Shack next to it (official wiki).", "K: the basement may spawn in the night club; the high and low streets have many buildings."] },
  ]},
  { realm: "The Subdivisions", maps: [
    { n: "Hartshorne Mall", d: ["S: two-storey indoor mall (10.3.0); the fountain has 3 pallets, a window and a possible generator.", "K: the 1st-floor jungle gym has 3 variations: check which one you got before chasing."] },
  ]},
];

export const RECENT = [
  { v: "10/12/2026", t: "Live balance (10.3.2a). Wraith: 24 m terror radius (was 32) and 1.1 s burst after uncloaking. Legion: Feral Frenzy at 5.6 m/s and 13 s recharge. Mastermind: Virulent Bound at 15 m/s and 0.75 s less cooldown per infection. Judgment: Zealous 30 s (was 60) and Divine Light cooldown 8 s. Skull Merchant: a hacked drone returns in 20 s (was 45), Hindered 3 s (was 6) and disabled drones can't be recalled." },
  { v: "10.3.2", t: "Terrifier: Bag of Toys cooldown 8 s (was 10), maximum Deadliness 5, Flail hits several survivors and Endurance no longer prevents Torture. Duct Tape: 3 s (was 4)." },
  { v: "10.3.1", t: "Best Gift Ever: the flashlight effect now blinds the killer only when you pallet-stun them (it used to apply to any stun)." },
  { v: "24/11/2026", t: "The Chucky chapter left the store: the Good Guy stays only for those who owned him (the chapter had no map)." },
  { v: "10.3.0", t: "Monstrous Shrine flat at 200% regression (only at 24 m or more from the hook). Slippery Meat: unhooking others 65/70/75% faster. Mori split into 3 categories." },
  { v: "10.2.0", t: "Help Wanted and Dead Man's Switch changed; Ravenous hooks 4% faster per token." },
  { v: "10.1.0", t: "Unhook: 10% Haste and Endurance for 10 s (was 15 s), now with Elusive for 10 s too, except once all generators are powered." },
  { v: "19/01/2026", t: "The HALLOWEEN chapter left the store: Shape and Laurie stay only for those who owned them, and the Lampkin Lane map (Haddonfield) was retired." },
  { v: "9.3.0", t: "Anti-camp: 16 m zone, fills 1x/2x/4x over time. Unhook: 10% Haste and Endurance for 15 s (now 10 s). Tenacity: 30/40/50% Haste. Fewer pallets in several realms." },
  { v: "9.2.0", t: "Automatic dying-state recovery. Hex: Ruin 100/125/150%. Quick Gambit 40 s." },
  { v: "9.1.0", t: "All remaining survivors hooked at the same time are sacrificed. Fallen Refuge added." },
  { v: "9.0.0", t: "Auto Bloodweb after the first prestige. Daily rituals worth 5,000 BP." },
];

export const SOURCES = [
  { n: "Official wiki: Levels & Prestige", u: "https://deadbydaylight.wiki.gg/wiki/Levels_%26_Prestige" },
  { n: "Official wiki: Bloodweb", u: "https://deadbydaylight.wiki.gg/wiki/Bloodweb" },
  { n: "Official wiki: Realms", u: "https://deadbydaylight.wiki.gg/wiki/Realms" },
  { n: "Official wiki: Patches 2025", u: "https://deadbydaylight.wiki.gg/wiki/Patches/2025" },
  { n: "Official wiki: Patches 2026", u: "https://deadbydaylight.wiki.gg/wiki/Patches/2026" },
  { n: "Official forum (patch notes)", u: "https://forums.bhvr.com/dead-by-daylight" },
];

# MA3 MASTER POINT COST STANDARD — REVISION 3

**Status:** proposed balance calibration, not approved implementation. This revision supersedes R2 on the explicit changes in §19–22 and the companion R3 registers. The original user-established anchors are unchanged. A nominal budget is an accounting instrument, not a prediction of win rate. All prices are proposals unless explicitly marked user-established or historical worksheet.

**Read first:** R2’s effect export was incomplete. The raw archive has 23,731 rows, including one identical duplicate, 23,730 unique buff IDs, 36,234 raw slot occurrences and 36,233 unique ID/slot pairs. There are 403 Buff type/calc pairs plus one additional SkillExc-only pair. All unique raw slots and all literal Skill/Buff/SkillExc references in the four core tables are indexed in the R3 companion registers. Runtime semantics remain unverified. Original export counts are historical, not the complete archive population.


**Revision 3 · 2026-12-06 · Working design standard (new prices proposed, not approved)**

Use sections 1–17 for inherited calibration and sections 18–22 for the expanded schedule and source audit. The accompanying CSV registers are part of this standard. Raw identifiers and recorded effects are evidence; point values are design judgments, not engine constants.

The next iteration should establish a **categorical pricing system for mechanical power**, extending the Yerma calibration into a consistent decision-making framework for MA3 development, existing rework evaluation and systemic balance changes.

The important distinction is that individual effects have an identifiable starting value, but combinations can have a value substantially greater than the sum of their components.

For example, Haste is powerful. Haste combined with protection against the mechanics that would ordinarily disrupt accelerated turns is disproportionately powerful. That additional value is what the luxury tax should capture.

This framework will operate at five levels:

**1. Base effect valuation**

Intrinsic value of each statistical or mechanical effect.

**2. Delivery valuation**

Magnitude, duration, recipients, timing, conditions and activation limits.

**3. Compound effect valuation**

Statuses containing statistical changes or multiple mechanical benefits.

**4. Luxury taxation**

Additional value created by disproportionately powerful combinations.

**5. Kit and ecosystem reconciliation**

Inherited mechanics, equipment optimization, competitive bracket and surviving counterplay.

## **1. Battle effect source inventory**

I inspected the supplied `WOTV_Battle_Effects.zip` and established the following dataset population.

Individual effect slots

# **36,233**

Unique referenced buff IDs

# **23,730**

Effect type identifiers

# **220**

Type / calculation combinations

# **403**

Skill records

# **17,252**

Localization terms and templates

# **763**

Original exported effect slot source distribution (35,514 slots; 719 omitted slots reconciled in section 19)

Unit-linked

15,262

43.0%

External sources

13,596

38.3%

Archive only

6,656

18.7%

The archive includes substantially more than conventional statistics and status ailments. It contains bestowed effects, conditional activation, chain manipulation, ability replacement, mitigation, removal protection, seals, distance-based defenses, follow-ups, reaction manipulation and specialized damage interactions.

A numerical effect type is not necessarily an independent gameplay mechanic. Its calculation mode, target, nested effects and activation conditions determine how it should be priced. Archive-only and externally sourced records also cannot automatically be treated as player-accessible unit mechanics.

## **2. Established point anchors**

I recovered the original Yerma valuation worksheet and the MA3 decision framework. The following values are carried forward rather than replaced. User-established anchors and previously proposed worksheet values are distinguished below.

| Effect                                 | Points | Provenance       |
| -------------------------------------- | ------ | ---------------- |
| Haste                                  | 40     | User-established |
| Slow                                   | 35     | User-established |
| Quicken                                | 75     | User-established |
| Courage                                | 45     | User-established |
| Haste + stat-debuff nullification      | 150    | User-established |
| Reraise (low HP)                       | 60     | Prior worksheet  |
| Disable                                | 65     | Prior worksheet  |
| Stop                                   | 80     | Prior worksheet  |
| Immobilize                             | 25     | Prior worksheet  |
| Remove one named buff, pre-damage      | 20     | Prior worksheet  |
| Remove All Buffs, pre-damage           | 55     | Prior worksheet  |
| Remove existing stat debuffs           | 30     | Prior worksheet  |
| Nullify incoming stat debuffs          | 80     | Prior worksheet  |
| Nullify one named stat debuff          | 15     | Prior worksheet  |
| Nullify one relevant disabling ailment | 30     | Prior worksheet  |
| Restore sufficient AP for an attack    | 20     | Prior worksheet  |

The original reference conditions are one recipient, three turns for timed statuses, ordinary removability and a relevant same-bracket matchup. Immediate effects are priced per resolution.





### **Established luxury-tax calibration**

Haste

## **40**

Stat-debuff nullification

## **80**

Luxury tax

## **+30**

40

80

30

**Combined valuation**

# **150**

25% premium over the additive base of 120 points.

This provides a useful calibration for the rest of the system: **a 25% combination premium for strong, mutually reinforcing effects that protect their own payoff.** It is not a blanket tax on all combinations.

The remainder of the numerical schedule below is a proposed extension of these anchors, not a claim that you previously approved every individual value.

## **3. Statistical effect valuation**

Statistical improvements require their own schedule because they can exist as permanent effects, active buffs, debuffs, conditional statuses or cast-only modifiers.

The following values price a standard three-turn active effect on one recipient unless otherwise specified. Denominations are reference increments, not mandatory in-game magnitudes.

### **Offensive statistics**

| Effect                              | Reference increment | Points |
| ----------------------------------- | ------------------- | ------ |
| ATK / MAG                           | 30%                 | 12     |
| DEX                                 | 30%                 | 10     |
| Luck                                | 30%                 | 18     |
| Critical Hit Rate                   | 30                  | 16     |
| Critical Dmg                        | 15                  | 8      |
| Accuracy                            | 30                  | 15     |
| All Attack                          | 30                  | 20     |
| Single attack type                  | 30                  | 15     |
| Single elemental attack             | 30                  | 15     |
| All elemental attack                | 30                  | 20     |
| Physical / Magic Dmg Dealt          | 15%                 | 15     |
| Unit / Area Dmg Dealt, if supported | 15%                 | 12     |
| Damage Limit                        | 5,000               | 0–15   |
| Species Killer                      | 30                  | 10     |
| Gender / Kingdom / Tag Killer       | 30                  | 6      |
| Bravery / Faith                     | 10                  | 10     |

Damage Limit receives the upper price only when the unit is actually constrained by the existing limit. Likewise, Faith has offensive, restorative and defensive consequences that depend on the unit and matchup.

Hybrid units should not automatically pay twice for ATK and MAG if both merely support alternative, mutually exclusive attacks. They should pay the full combination price when both statistics contribute simultaneously.

### **Penetration**

| Effect                               | Reference increment | Active points |
| ------------------------------------ | ------------------- | ------------- |
| DEF Piercing Rate                    | 30                  | 15            |
| SPR Piercing Rate                    | 30                  | 15            |
| Single Attack Type Res Piercing Rate | 30                  | 15            |
| Single Element Res Piercing Rate     | 30                  | 12            |
| Unit Attack Res Piercing Rate        | 30                  | 18            |
| Area Attack Res Piercing Rate        | 30                  | 18            |
| Physical Dmg Reduction Piercing Rate | 15                  | 10            |
| Magic Dmg Reduction Piercing Rate    | 15                  | 10            |

Penetration should receive a luxury tax when multiple distinct defensive layers are defeated by the same attack. Increasing penetration within one category does not inherently incur a combination tax, although its magnitude may eventually eliminate meaningful investment in that defensive layer.

The previously priced permanent Physical Dmg Reduction Piercing Rate of 15 remains **12 points**, and Yerma's cast-only Unit Attack Res Piercing Rate of 50 remains **18 points**.

### **Defensive statistics**

| Effect                                               | Reference increment | Points |
| ---------------------------------------------------- | ------------------- | ------ |
| Max HP                                               | 30%                 | 18     |
| DEF                                                  | 30                  | 20     |
| SPR                                                  | 30                  | 20     |
| Single Attack Type Res                               | 20                  | 15     |
| All Attack Type Res                                  | 20                  | 35     |
| Single Element Res                                   | 20                  | 12     |
| All Element Res                                      | 20                  | 30     |
| Unit Attack Res                                      | 20                  | 22     |
| Area Attack Res                                      | 20                  | 22     |
| Physical Dmg Reduction                               | 15%                 | 20     |
| Magic Dmg Reduction                                  | 15%                 | 20     |
| Universal Dmg Reduction                              | 15%                 | 35     |
| Physical / Magic Dmg Reduction for Wider Attack Area | 15%                 | 12     |
| Proximity / Distance-based Resistance                | 15%                 | 10–18  |
| Critical Dmg Res                                     | 30                  | 12     |
| Critical Evasion Rate                                | 30                  | 12     |
| Evasion Rate                                         | 30                  | 22     |
| Type-specific Evasion Rate                           | 30                  | 12     |
| Type Chain Res                                       | 30                  | 12     |
| Elemental Chain Res                                  | 30                  | 12     |
| Healing Power                                        | 30                  | 15     |
| Reaction Block Rate                                  | 30                  | 12     |
| Reaction Activation Rate                             | 30                  | 12     |

All-resistance effects are priced according to their broader matchup coverage, not by multiplying the individual price by every possible attack type or element.

Physical and magical mitigation combined should generally cost more than either independently, but not necessarily double when they cover mutually exclusive sources of damage.

### **Tempo, resources and positioning**

| Effect                                       | Reference increment | Points |
| -------------------------------------------- | ------------------- | ------ |
| AGI                                          | 10%                 | 15     |
| AGI (flat)                                   | 10                  | 18     |
| Move                                         | +1                  | 30     |
| Jump                                         | +1                  | 8      |
| Ability range                                | +1                  | 15     |
| Range Height                                 | +1                  | 6      |
| Effect Height                                | +1                  | 5      |
| Effect Area expansion                        | Moderate            | 20     |
| Additional ability target                    | +1                  | 15–25 |
| Initial AP                                   | 10                  | 12     |
| Max AP                                       | 20%                 | 6      |
| Max TP                                       | 20%                 | 5      |
| Acquired AP                                  | 30%                 | 10     |
| AP Consumption reduction                     | 25%                 | 15     |
| TP Consumption reduction                     | 25%                 | 6      |
| Attack Ability Activation Time reduction     | 50%                 | 18     |
| Non-Attack Ability Activation Time reduction | 50%                 | 12     |
| Eliminate meaningful cast time               | —                   | 35     |
| Ability Uses                                 | +1                  | 10     |
| Limit Burst Uses                             | +1                  | 40     |
| Buff duration                                | +1 turn             | 8      |
| Debuff duration                              | +1 turn             | 8      |
| Hate                                         | +5                  | 12     |
| Hate reduction                               | −5                  | 10     |
| Evocation Gauge acquisition                  | 30%                 | 12     |
| Evocation Magic Lv.                          | +1                  | 15     |

Increasing an ability's range from one to two tiles can fundamentally change its engagement behavior. Increasing an already long-range attack by one tile may have considerably less value. The nominal price remains 15, with the difference accounted for under delivery and threat-projection premiums.

Flat AGI and percentage AGI must remain separate. Their assembled results are not interchangeable.

## **4. Comprehensive status effect pricing**

Reference valuation · Successful application · One recipient · Standard duration

Instant Death

100

Petrify

95

Stop

80

Quicken

75

Charm

75

Disable

65

Toad

65

Reraise

60

Sleep

50

Stun (1 turn)

45

Berserk

50

Confusion

50

Courage

45

Doom (4 count)

45

Haste

40

Curse

40

Slow

35

Chicken

35

Silence

35

Paralysis

35

Gradual Petrify

30

Frostbite

30

Blind

25

Immobilize

25

Poison

20

These prices describe the status itself, including its inherent mechanics. They exclude additional, ability-specific statistical effects bestowed while that status is active.

### **Status-specific valuation conditions**

| Status          | Base | Valuation principle                                                                         |
| --------------- | ---- | ------------------------------------------------------------------------------------------- |
| Poison          | 20   | Increase according to actual HP loss and duration.                                          |
| Frostbite       | 30   | Resource attrition; stronger against AP-dependent units.                                    |
| Blind           | 25   | Primarily accuracy disruption; weaker against Guaranteed Hit.                               |
| Sleep           | 50   | Action denial with potential early termination.                                             |
| Silence         | 35   | Ability denial whose severity depends on the affected kit.                                  |
| Paralysis       | 35   | Intermittent denial rather than deterministic denial.                                       |
| Confusion       | 50   | Loss of reliable action selection.                                                          |
| Berserk         | 50   | Compulsory behavior and loss of ability selection; account for beneficial inherent effects. |
| Charm           | 75   | Denies enemy contribution and can redirect it against their own team.                       |
| Immobilize      | 25   | Positional denial without necessarily preventing attacks.                                   |
| Disable         | 65   | Denies meaningful ability usage while preserving some movement.                             |
| Stop            | 80   | Major action-economy denial.                                                                |
| Stun            | 45   | Immediate short-duration denial.                                                            |
| Doom            | 45   | Delayed lethal payoff; count length and removability matter.                                |
| Petrify         | 95   | Severe persistent incapacitation.                                                           |
| Gradual Petrify | 30   | Delayed progression toward incapacitation.                                                  |
| Toad            | 65   | Severe functional impairment.                                                               |
| Chicken         | 35   | Price according to actual recovery behavior and Bravery dependency.                         |
| Curse           | 40   | Recovery denial; distinct from a numerical Healing Power reduction.                         |
| Instant Death   | 100  | Lethal resolution before any applicable survival interactions.                              |

For Doom, I would establish **45 points at four counts, 60 at three counts and 80 at two counts**. An effectively immediate Doom should instead be evaluated as a lethal-resolution mechanic.

### **Beneficial statuses and bestowed effects**

| Effect                           | Reference                       | Points |
| -------------------------------- | ------------------------------- | ------ |
| Haste                            | 3 turns                         | 40     |
| Protect                          | 3 turns                         | 25     |
| Shell                            | 3 turns                         | 25     |
| Regen                            | 3 turns                         | 20     |
| AP Auto-Restore                  | 4 turns, Yerma reference        | 18     |
| Refresh                          | 3 turns                         | 10     |
| Courage                          | 1 activation                    | 45     |
| Reraise                          | 1 activation, low HP            | 60     |
| Raise                            | Single revival, low HP          | 65     |
| Float                            | 3 turns                         | 8      |
| Reflect                          | Standard reflectable coverage   | 35     |
| Runic                            | Standard applicable coverage    | 35     |
| Guaranteed Hit                   | One attack                      | 25     |
| Guaranteed Critical Hit          | One attack                      | 20 |
| Nullify Guaranteed Hit           | 3 turns                         | 40     |
| Perfect Physical Evasion         | One applicable attack           | 35     |
| Perfect Magic Evasion            | One applicable attack           | 35     |
| Physical barrier                 | 3 hits, 50% reduction reference | 40     |
| Magic barrier                    | 3 hits, 50% reduction reference | 40     |
| Universal barrier                | 3 hits, 50% reduction reference | 60     |
| Spikes                           | 4-hit Yerma reference           | 48     |
| Follow-up attack                 | One activation, ordinary damage | 40     |
| Sequential additional attack     | One activation, ordinary damage | 45     |
| Reaction-based additional attack | One activation, ordinary damage | 25     |

Barrier and additional-attack prices must be adjusted to their actual potency. These are standardized reference configurations, not assertions that all archived instances share these mechanics.

A Spikes effect containing both mitigation and retaliation is priced as a compound effect. Do not charge 48 points for Spikes and then separately charge for the same mitigation and retaliation already represented by those 48 points.

## **5. Statuses that also reduce statistics**

This is one of the more significant categories revealed by the battle-effect records. A status may be the prerequisite for another effect instead of simply occurring alongside an independent debuff.

I located 107 skill records through a targeted description search for status-dependent additional effects. This includes original abilities, enhancements, replacement variants, monster skills and Mastery Ability descriptions, rather than 107 unique playable abilities.

Examples include:

| Status     | Additional effects actually represented in the archive                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------------------------------ |
| Poison     | SPR Down, ATK Down, Physical Dmg Down, Healing Power Down, Move −2, elemental resistance changes, penetration reductions |
| Blind      | AGI Down, DEF Down, Healing Power Down, Slash Attack Res Down, increased AP Consumption                                  |
| Sleep      | All Element Res Down, Water Res Down                                                                                     |
| Silence    | AGI Down, Magic Attack Res Down, Luck Down, Healing Power Down                                                           |
| Berserk    | Critical Dmg Res Down, AGI Down, Accuracy Down, Poison Res Down, All Element Res Down                                    |
| Confusion  | Acquired AP Down, All Element Res Down, All Attack Type Res Down                                                         |
| Slow       | Unit Attack Res Down, Type Chain Res Down, Move reductions, Healing Power Down                                           |
| Immobilize | AGI Down, ATK Down, DEF Down, Debuff Reduction Rate Down, Unit Attack Res Down, Ice Res Down, increased AP Consumption   |
| Disable    | AGI Down, Evasion Down, SPR Down, Nullify CT Up                                                                          |
| Stop       | Area Attack Res Down, Dmg Taken Up                                                                                       |
| Stun       | AGI Down, Critical Evasion Rate Down                                                                                     |
| Toad       | Evasion Down, All Attack Type Res Down, Magic Dmg Taken Up for Wider Attack Area                                         |
| Curse      | Debuff Reduction Rate Down, AGI Down, Nullify CT Up                                                                      |
| Doom       | ATK Down, MAG Down, Move reduction, Healing Power Down                                                                   |

Some effects also benefit the afflicted unit. The archive contains self-inflicted Poison and Doom mechanics with substantial beneficial effects, as well as protection that activates while the unit is asleep.

These cannot be evaluated as ordinary status application.

### **Verified examples from nested buff records**

I followed several actual skill-to-buff reference chains instead of relying exclusively on ability descriptions.

| Skill ID             | Status                   | Status-dependent additional effect   |
| -------------------- | ------------------------ | ------------------------------------ |
| `SK_LW_TIM_S_1`      | Slow                     | Unit Attack Res −25                  |
| `SK_LW_TIM_S_2`      | Stop                     | Area Attack Res −20                  |
| `SK_LW_TIM_S_3_INIT` | Immobilize               | AGI −25%                             |
| `SK_LW_MNK_S_4`      | Doom, count 4            | ATK / MAG −60%                       |
| `SK_LW_BLM_M_3_MICE` | Toad                     | Evasion −50, All Attack Type Res −20 |
| `SK_FF9_VIVI_S_3`    | Poison                   | SPR −30                              |
| `SK_LW_SCR_M_1`      | Sleep                    | All Element Res −25                  |
| `SK_LB_LW_GRZA_B_CH` | Disable, enhanced branch | AGI −40%, Nullify CT Up              |

The magnitudes above come from the ending values of the linked buff records. These are recorded mechanics, not proposed additions.

### **Compound pricing rule**

A status-dependent stat reduction is charged at the applicable statistical valuation, modified by its actual dependency on the status.

\\[ P\_{\text{compound}}= P\_{\text{status}}+P\_{\text{stat payload}}+T\_{\text{interaction}} \\]

Three distinct situations matter:

| Relationship                                                          | Treatment                                                      |
| --------------------------------------------------------------------- | -------------------------------------------------------------- |
| Statistical reduction is an inherent property of the status           | Included in the status price                                   |
| Statistical reduction is independently inflicted alongside the status | Full separate statistical price                                |
| Statistical reduction exists only while afflicted                     | Conditional statistical price, plus applicable interaction tax |

For a status-dependent payload, I propose a **75% nominal cost** when removal or expiration of the parent status also reliably ends its benefit. Use 100% when the effect is effectively maintained, difficult to remove, or substantially contributes to preventing its own expiration.

The parent status's application chance should not be charged again as a separate probability discount against every attached statistical effect. They share the same activation dependency.

### **Worked examples**

### **Slow + Unit Attack Res Down (25)**

Slow

35

Unit Attack Res Down (25)

27.5

Status-dependent payload (75%)

20.625

Luxury tax

0

Compound valuation

# **56**

No direct self-reinforcing relationship. Slow delays the enemy; Unit Attack Res Down makes it more vulnerable to single-target attacks.

### **Immobilize + AGI Down (25%)**

Immobilize

25

AGI Down (25%)

37.5

Status-dependent payload (75%)

28.125

Luxury tax (25%)

13.281

Compound valuation

# **66**

Applicable when delayed turns prolong the movement restriction and undermine the opponent's ability to escape or reposition.

### **Doom (4 count) + ATK / MAG Down (60%)**

Doom

45

ATK / MAG Down, applicable output

24–48

Status-dependent payload (75%)

18–36

Luxury tax (10%)

6.3–8.1

Compound valuation

# **69–89**

The lower outcome represents a single relevant offensive stat; the upper outcome represents independently useful reductions to both. The debuff creates immediate value even if Doom never resolves.

These are conditional successful-application values. The internal `rate` fields have not been translated directly into final inflicted-status probabilities.

## **6. Cleansing, dispels, seals and immunities**

These effects warrant a separate pricing system. Their value depends on what is being removed, prevented or protected.

### **Removal and destruction**

| Effect                                        | Points  |
| --------------------------------------------- | ------- |
| Remove one ordinary named buff                | 20      |
| Remove Protect / Shell                        | 15 each |
| Remove Haste                                  | 25      |
| Remove Courage                                | 25      |
| Remove Reraise                                | 35      |
| Remove Regen / AP Auto-Restore                | 12      |
| Remove one damage-reduction effect            | 20      |
| Remove one damage-amplification effect        | 15      |
| Destroy physical barrier                      | 18      |
| Destroy magic barrier                         | 18      |
| Destroy physical Spikes                       | 18      |
| Destroy magic Spikes                          | 18      |
| Destroy all relevant barrier types            | 30      |
| Remove two distinct high-value named buffs    | 35–50   |
| Remove All Buffs                              | 55      |
| Remove one stat debuff                        | 12      |
| Remove all stat debuffs                       | 30      |
| Remove one ordinary status ailment            | 20      |
| Remove all removable status ailments          | 40      |
| Comprehensive stat-debuff and ailment cleanse | 60      |

A Courage removal effect does not receive 45 points simply because Courage is worth 45. It is a reactive counter that requires an enemy to possess Courage.

Pre-damage removal is the reference when pricing offensive dispels. Post-damage removal loses its immediate contribution to the attack but can retain considerable team value.

### **Removal protection**

| Effect                                    | Reference     | Points |
| ----------------------------------------- | ------------- | ------ |
| Nullify Barrier Destruction               | 1 activation  | 20     |
| Nullify Spikes Destruction                | 1 activation  | 20     |
| Protect one ordinary buff from removal    | 1 activation  | 15     |
| Protect Haste from removal                | 1 activation  | 25     |
| Protect Courage from removal              | 1 activation  | 30     |
| Protect Reraise from removal              | 1 activation  | 35     |
| Nullify Remove All Buffs                  | 1 activation  | 35     |
| Nullify Remove All Buffs                  | 2 activations | 55     |
| Nullify Remove All Buffs                  | 3 activations | 75     |
| Persistent Remove All Buffs nullification | 3 turns       | 85     |
| Nullify removal of existing stat debuffs  | 3 turns       | 40     |
| Nullify removal of specific ailments      | 3 turns       | 20–40  |

Do not treat Nullify Remove All Buffs as immunity to every specifically named removal effect. Its scope must be resolved from the actual mechanic.

### **Seals**

| Effect                                    | Points |
| ----------------------------------------- | ------ |
| Seal Haste                                | 30     |
| Seal Courage                              | 35     |
| Seal Reraise                              | 45     |
| Seal HP Absorb                            | 25     |
| Seal healing                              | 40     |
| Seal CT Up                                | 40     |
| Seal follow-up attacks                    | 40     |
| Seal one relevant damage-reduction effect | 30     |
| Seal ordinary buff application            | 20–30  |
| Seal Remove All Buffs                     | 55     |
| Seal Remove All Debuffs                   | 45     |
| Seal Courage Removal                      | 30     |
| Seal Reraise Removal                      | 35     |
| Seal Barrier Destruction                  | 25     |
| Seal Spikes Destruction                   | 25     |

Sealing the application or activation of Courage is distinct from sealing the removal of Courage. The two mechanics serve nearly opposite tactical purposes.

A seal that prevents future activation is generally more valuable than one-time removal if the target could otherwise repeatedly reapply the effect. Conversely, a seal may provide no immediate benefit if the effect already exists and remains functional.

### **Resistance and nullification**

| Effect                                   | Reference    | Points         |
| ---------------------------------------- | ------------ | -------------- |
| Ordinary status ailment Res              | 25           | 6              |
| Severe status ailment Res                | 25           | 10             |
| Stat Debuff Res                          | 25, one stat | 5              |
| All Stat Debuff Res                      | 25           | 20             |
| Debuff Reduction Rate                    | 30           | 20             |
| Debuff Weakening Rate                    | 30           | 20             |
| Nullify one stat debuff                  | 3 turns      | 15             |
| Nullify one disabling ailment            | 3 turns      | 30             |
| Nullify all stat debuffs                 | 3 turns      | 80             |
| Nullify all ordinary status ailments     | 3 turns      | 90             |
| Nullify CT Down                          | 3 turns      | 45             |
| Nullify CT Up                            | 3 turns      | 40             |
| Nullify stat debuffs and status ailments | 3 turns      | 170 before tax |

Complete nullification of multiple control categories should be treated as an exceptional mechanic rather than a routine modernization benefit.

Resistance, reduction, weakening, immunity and cleansing remain distinct categories even when they are intended to achieve a similar outcome.

## **7. Action economy valuation**

Action economy deserves some of the highest valuations because it changes how frequently the unit accesses every other effect in its kit.

### **CT manipulation**

| Effect                                | Points |
| ------------------------------------- | ------ |
| CT Up (10)                            | 12     |
| CT Up (20)                            | 24     |
| CT Up (30)                            | 36     |
| CT Up (50)                            | 60     |
| CT Down (10)                          | 10     |
| CT Down (20)                          | 20     |
| CT Down (30)                          | 30     |
| Halve target CT                       | 40     |
| Reset target CT                       | 65     |
| Self CT set to action-ready threshold | 75     |
| Quicken ally                          | 75     |
| Haste                                 | 40     |
| Slow                                  | 35     |
| Nullify incoming CT Down              | 45     |
| Nullify target CT Up                  | 40     |

These are nominal prices. CT gains, CT losses and proportional CT changes are not identical simply because their maximum numerical changes happen to coincide.

For example, halving an enemy's current CT can be strategically irrelevant immediately after they act, but devastating when the enemy is about to take their next turn.

### **Triggered and resource-based actions**

| Effect                                           | Points |
| ------------------------------------------------ | ------ |
| Follow-up, one activation                        | 40     |
| Follow-up, two activations                       | 70     |
| Follow-up, three activations                     | 100    |
| Repeatable follow-up state                       | 120+   |
| Sequential additional attack                     | 45     |
| Reaction-based counterattack                     | 25     |
| Additional non-damage action                     | 20–45  |
| Additional healing action                        | 25–50  |
| AP recovery sufficient for an attack             | 20     |
| AP denial equivalent to one attack               | 25     |
| Repeated automatic AP recovery                   | 20–40  |
| Additional activation of a major survival effect | 45–60  |

Under the established server convention, follow-up attacks do not build Chains unless explicitly authorized. A follow-up capable of building Chains would require a separate chain valuation and potentially a luxury tax.

### **Free-action premium**

A useful buff that requires spending a turn is different from the same buff appearing automatically alongside an attack.

| Delivery                                                 | Cost adjustment |
| -------------------------------------------------------- | --------------- |
| Dedicated setup action                                   | ×1.00           |
| Attached to an ordinary damaging action                  | ×1.15           |
| Automatically triggered during ordinary gameplay         | ×1.25           |
| Battle-start activation without setup                    | ×1.30           |
| Repeated automatic activation without action expenditure | ×1.40           |

Apply these adjustments to the newly delivered secondary effect rather than the entire host ability. Existing anchors already priced in their actual delivery context are not charged again.

A conditional attack rider can have a lower realized value than a dedicated buff if the triggering action is unusually difficult to access. Delivery efficiency and activation reliability must be recorded separately.

## **8. Remaining battle-effect families**

The archive includes several additional families beyond conventional stats, ailments and survival effects.

| Family                                | Reference configuration                  | Proposed points                               |
| ------------------------------------- | ---------------------------------------- | --------------------------------------------- |
| HP recovery                           | Restore 25% Max HP, one target           | 20                                            |
| Full HP recovery                      | One target                               | 65                                            |
| HP Absorb                             | 30% of damage dealt                      | 20                                            |
| HP Absorb                             | 50% of damage dealt                      | 35                                            |
| Fixed damage                          | 20% of relevant target Max HP equivalent | 25                                            |
| Percentage HP damage                  | 20% Max HP                               | 30                                            |
| Missing-HP damage scaling             | Yerma reference                          | 22                                            |
| High-HP damage scaling                | Moderate payoff                          | 15                                            |
| Damage scaling by inflicted debuffs   | Moderate capped payoff                   | 20                                            |
| Damage scaling by active buffs        | Moderate capped payoff                   | 20                                            |
| Consecutive attack scaling            | Bounded, ordinary ramp                   | 20                                            |
| Damage received scaling               | Bounded retaliation payoff               | 25                                            |
| Attack type Chain bonus               | Moderate increment                       | 15                                            |
| Elemental Chain bonus                 | Moderate increment                       | 15                                            |
| Preserve attack type Chain            | One relevant interruption                | 20                                            |
| Preserve elemental Chain              | One relevant interruption                | 20                                            |
| HP-threshold bestowed buff            | —                                        | Payload × condition modifier                  |
| KO-triggered skill                    | One activation                           | 20 + payload                                  |
| Reraise-triggered skill               | One activation                           | 20 + payload                                  |
| Damage-received triggered skill       | Limited activations                      | 10 + payload                                  |
| Ally-damage triggered skill           | Limited activations                      | 15 + payload                                  |
| Bestowed pre-damage effect            | —                                        | Payload × delivery modifier                   |
| Aura / area buff                      | —                                        | Payload × effective coverage                  |
| Invocation map effects                | —                                        | Sum of distinct team and enemy payloads       |
| Ability replacement                   | —                                        | New ability − replaced ability                |
| Stance change                         | —                                        | Net accessible payload and stance-switch cost |
| Terrain immunity / Ignore Terrain     | Relevant environmental restriction       | 10–20                                         |
| Displacement                          | One tile                                 | 8                                             |
| Displacement                          | Meaningful multi-tile reposition         | 20                                            |
| Reaction activation protection        | Moderate                                 | 12                                            |
| Ignore negative defensive stat        | One defensive category                   | Contextual                                    |
| Resource expenditure for bonus damage | —                                        | Damage benefit − meaningful expenditure       |
| JP / experience / noncombat rewards   | —                                        | 0 combat points                               |
| Cosmetic or presentation effects      | —                                        | 0 combat points                               |

The general rule for triggered effects is that the trigger itself should not be priced as if it were an additional attack, additional action or guaranteed activation unless it actually produces one.

For instance, an enchantment that merely applies DEF Down before damage receives the DEF Down valuation and an appropriate delivery adjustment. An enchantment that executes an entirely separate damaging skill warrants an additional-action valuation.

# **9. LUXURY TAXATION**

The established Haste combination provides the central benchmark.

Luxury taxes should be applied to **causal relationships between effects**, not merely to the number of effects an ability contains.

## **Tax tiers**

Complementary

+0%

Effects coexist without meaningfully amplifying or protecting one another.

Synergistic

+10%

One effect improves the ordinary effectiveness of another.

Reinforcing

+25%

One effect materially increases another's uptime, payoff or reliability.

Multiplicative

+40%

The combination threatens to eliminate an important defensive layer or response window.

Exceptional

+60%

Multiple mechanisms protect their own payoff, circumvent normal action costs or create a self-sustaining loop.

| Tier      | Default design treatment                                    |
| --------- | ----------------------------------------------------------- |
| 0%        | Ordinary combination                                        |
| 10%       | Acceptable specialization                                   |
| 25%       | Strong signature interaction                                |
| 40%       | Exceptional capability requiring a meaningful limitation    |
| 60%       | Restricted design space; ordinarily restructure the package |
| Unbounded | Not eligible for ordinary point-budget authorization        |

A luxury tax is not permission to create an unhealthy mechanic simply because sufficient points are available. Some loops or combinations should be rejected structurally.

## **10. Combination taxation matrix**

### **Offensive combinations**

| Combination                                                         | Tax                             |
| ------------------------------------------------------------------- | ------------------------------- |
| ATK / MAG + ordinary attack modifier                                | 0% ordinary; 10% only exceptional                             |
| Critical Hit Rate + Critical Dmg                                    | 10%                             |
| Guaranteed Critical Hit + Critical Dmg                              | 25%                             |
| Guaranteed Critical Hit + critical-triggered CT Up                  | 25%                             |
| Guaranteed Critical Hit + multiple major critical-triggered effects | 40%                             |
| Penetration + corresponding resistance reduction                    | 25% when materially reinforcing |
| Two distinct penetration layers                                     | 10%                             |
| Three distinct penetration layers                                   | 25%                             |
| Four or more applicable penetration layers                          | 40%                             |
| Penetration + relevant pre-damage dispel                            | 25%                             |
| Multiple penetration layers + Remove All Buffs                      | 40%                             |
| Guaranteed Hit + broad defensive removal                            | 25%                             |
| Dmg Taken Up + matching Dmg Dealt Up                                | 25%                             |
| Resistance Down + chain amplification                               | 25%                             |
| Follow-up attacks + chain amplification                             | 25–40%                          |
| Broad offensive amplification + additional attacks                  | 25%                             |
| Multiple independent conditional damage multipliers                 | 25–40%                          |

The tax only applies where the effects operate together. DEF Piercing Rate and SPR Piercing Rate do not automatically constitute a two-layer penetration package when the character uses separate physical and magical attacks.

Similarly, penetration and a resistance reduction affecting the same defensive layer might exhibit diminishing returns rather than positive synergy. That case does not deserve an automatic premium.

### **Defensive combinations**

| Combination                                               | Tax    |
| --------------------------------------------------------- | ------ |
| Max HP + healing based on Max HP                          | 10%    |
| DEF + ordinary physical resistance                        | 10%    |
| SPR + ordinary magical resistance                         | 10%    |
| Multiple independent mitigation layers                    | 25%    |
| Broad physical and magical defensive coverage             | 10–25% |
| Barrier + matching mitigation                             | 25%    |
| Barrier + Nullify Barrier Destruction                     | 25%    |
| Spikes + destruction protection                           | 25%    |
| Spikes + forced targeting through Hate                    | 25%    |
| Evasion + Nullify Guaranteed Hit                          | 40%    |
| Evasion + severe Accuracy Down                            | 25%    |
| Evasion + perfect evasion coverage                        | 40%    |
| Mitigation + repeated HP recovery                         | 25%    |
| Courage + Reraise                                         | 40%    |
| Courage + major conditional recovery                      | 25%    |
| Courage + Courage Removal protection                      | 25%    |
| Reraise + Reraise Removal protection                      | 25%    |
| Courage + Reraise + broad removal protection              | 60%    |
| Survival effect + automatic survival-effect reapplication | 60%    |
| Recursive, unrestricted survival reapplication            | Reject |

Courage and Reraise do more together than their nominal sum because opponents may need additional successful actions, additional removal effects or both to achieve a permanent KO.

### **Tempo combinations**

| Combination                                               | Tax               |
| --------------------------------------------------------- | ----------------- |
| AGI Up + Haste                                            | 25%               |
| Haste + CT Up                                             | 25%               |
| Haste + AP Auto-Restore                                   | 10%               |
| Haste + stat-debuff nullification                         | 25% — established |
| Haste + CT Down immunity                                  | 25%               |
| Haste + broad control immunity                            | 40%               |
| Quicken + major additional-action effects                 | 40%               |
| Quicken + repeatable resource generation                  | 25%               |
| Self CT Up + target CT Down                               | 25%               |
| Self CT Up + target CT reset                              | 40%               |
| CT Up + repeatable follow-up attacks                      | 25–40%            |
| CT Up + permanent survival reapplication                  | 60%               |
| Increased threat range + first-strike CT denial           | 25%               |
| Repeated CT gain that recursively enables its own trigger | Reject            |

### **Status and disruption combinations**

| Combination                                                 | Tax                             |
| ----------------------------------------------------------- | ------------------------------- |
| Poison + ordinary resistance reduction                      | 0%                              |
| Poison + SPR Down                                           | 0%                              |
| Poison + Healing Power Down                                 | 10%                             |
| Blind + DEF Down                                            | 0%                              |
| Blind + Accuracy Down                                       | 10–25%                          |
| Slow + Unit Attack Res Down                                 | 0%                              |
| Slow + AGI Down                                             | 25%                             |
| Slow + Nullify CT Up                                        | 25%                             |
| Immobilize + Move Down                                      | 0% while completely immobilized |
| Immobilize + AGI Down                                       | 25%                             |
| Immobilize + range or cast disruption                       | 25%                             |
| Disable + AGI Down                                          | 25%                             |
| Disable + Nullify CT Up                                     | 25%                             |
| Disable + AGI Down + Nullify CT Up                          | 40%                             |
| Stop + AGI Down                                             | 0% unless meaningful after Stop |
| Stop + Dmg Taken Up                                         | 25%                             |
| Sleep + resistance reduction                                | 10%                             |
| Silence + MAG Down                                          | 0–10%                           |
| Silence + Healing Power Down                                | 10%                             |
| Curse + Healing Power Down                                  | 0% where fully redundant        |
| Curse + persistent HP damage                                | 25%                             |
| Doom + ATK / MAG Down                                       | 10%                             |
| Status infliction + corresponding status Res Down           | 25%                             |
| Status infliction + protection against its removal          | 25%                             |
| Status infliction + both reliability and removal protection | 40%                             |
| Multiple severe disabling statuses with distinct responses  | 40%                             |
| Self-sustaining control lock without accessible counterplay | Reject                          |

Not every combination has positive synergy.

For example, reducing the AGI of a Stopped enemy may do nothing during the Stop itself. If the AGI reduction expires simultaneously and contributes no meaningful action-order difference, the redundant portion should not be charged as though it produces full independent value.

### **Team and resource combinations**

| Combination                                                  | Tax    |
| ------------------------------------------------------------ | ------ |
| AP recovery + AP Consumption reduction                       | 10%    |
| AP recovery + CT acceleration                                | 10–25% |
| Invocation generation + Invocation payoff enhancement        | 25%    |
| Multiple independent sources of shared gauge generation      | 25–40% |
| Team Haste + team healing                                    | 10%    |
| Team Haste + team broad immunity                             | 40%    |
| Hate + substantial reactive healing                          | 25%    |
| Hate + Spikes + defensive protection                         | 40%    |
| Ally-triggered follow-up + ordinary damage amplification     | 25%    |
| Multiple characters enabling each other's additional attacks | 40–60% |
| Mutually recursive additional attacks                        | Reject |

## 11. Calculation procedure (portable reference)

Use an effect ledger: base reference price × magnitude factor × duration factor × recipient coverage × delivery factor × justified dependency factor. Compute a single interaction premium per distinct causal cluster on its adjusted subtotal; compare the full MA2 and MA3 configurations. Verified probability is a separate expected-value scenario, not an additional discount for the same condition. Keep fractional points internally; round only the final ledger. Existing calibrated anchors override generic multipliers. Do not multiply duration or coverage again where already incorporated in an anchor.

# **12. STANDARDIZED PRICING MODIFIERS**

## **Duration and permanence**

A three-turn buff is the standard reference. Longer durations have diminishing incremental value unless the extra duration enables a decisive additional action.

| Duration                                    | Default multiplier            |
| ------------------------------------------- | ----------------------------- |
| Just for this cast                          | ×0.60 for statistical effects |
| 1 turn                                      | ×0.60                         |
| 2 turns                                     | ×0.80                         |
| 3 turns                                     | ×1.00                         |
| 4 turns                                     | ×1.20                         |
| 5 turns                                     | ×1.35                         |
| Effectively permanent through reapplication | ×1.50                         |
| Permanent and not normally removable        | ×1.60                         |

Exceptions include immediate effects, hit-limited survival mechanics and the previously calibrated values that already account for their delivery.

When extending an existing three-turn buff to four turns, charge only for the extension. Do not price the entire buff as a new four-turn effect.

Yerma's shared eight-point duration extension remains the precedent for modest extensions across an inherited buff package.

## **Recipient coverage**

| Recipients | Multiplier |
| ---------- | ---------- |
| One        | ×1.00      |
| Two        | ×1.65      |
| Three      | ×2.25      |

These multipliers are proposed defaults for competitive three-unit teams.

The third affected unit generally provides less marginal value than the first, but there are exceptions. Quicken, Courage, Reraise and severe action denial can create independently decisive events on every affected character. These may warrant linear recipient scaling rather than discounted coverage.

For area-targeted attacks, distinguish theoretical maximum targets from practical targeting coverage.

## **Conditional effects**

| Condition                                      | Default valuation           |
| ---------------------------------------------- | --------------------------- |
| Unconditional                                  | 100%                        |
| Naturally maintained during intended gameplay  | 90–100%                     |
| Ordinary critical-hit dependency               | 75%                         |
| Dependent on a removable status                | 75%                         |
| Meaningful HP threshold                        | 70%                         |
| Specific enemy matchup                         | 60%                         |
| Requires substantial preparation               | 60%                         |
| Uncommon and independently disruptable trigger | 40%                         |
| Narrow environmental condition                 | 25–50%                      |
| Mutually exclusive effect branch               | Price within its own branch |

These are design-accounting modifiers, not empirically measured activation probabilities.

A condition should never receive a discount merely because it appears in the description.

A critical-hit dependency on a Guaranteed Critical Hit attack is effectively unconditional. A low-HP requirement on a unit that can repeatedly preserve itself at low HP can similarly become an advantage rather than a genuine limitation.

## **Status application probability**

Maintain two separate valuations:

- **Successful-application value:** The full mechanical package once inflicted.
- **Expected application value:** The package weighted by verified final application probability against a specified target.

Probability weighting should occur after calculating the compound effect and its applicable luxury tax.

For a Disable package valued at 100 points, a verified 50% final application probability produces an expected application value of 50 points. Its successful-application ceiling remains 100.

Repeated application attempts must also be considered. Assuming independent attempts with a constant 50% success probability:

| Attempts | Probability of at least one success |
| -------- | ----------------------------------- |
| 1        | 50%                                 |
| 2        | 75%                                 |
| 3        | 87.5%                               |
| 4        | 93.75%                              |

The raw infliction rate in the game data is not automatically the final probability.

## **Magnitude scaling**

For ordinary statistical changes, begin with proportional valuation relative to the reference increment.

For example, ATK +30% is worth 12 points. ATK +60% therefore begins at 24 points.

Depart from proportional pricing when the magnitude:

- Reaches or exceeds an applicable effective cap.
- Completely bypasses a relevant defense.
- Enables a meaningful action-order breakpoint.
- Makes an otherwise conditional mechanic effectively guaranteed.
- Changes the character's available tactical role.
- Creates nonlinear survival or damage scaling.

Such adjustments must be attached to the affected category rather than applied as unexplained general increases.

# **13. PREVENTING DOUBLE COUNTING AND TAX INFLATION**

This is essential if the framework is to remain usable across thousands of battle effects.

### **Incremental rather than absolute valuation**

The MA3 budget is the difference between the complete MA2 and proposed MA3 configurations.

\\[ \Delta P=P\_{\text{MA3}}-P\_{\text{MA2}} \\]

This includes changes in interactions.

If MA2 possesses Courage and MA3 introduces Reraise, Courage itself costs zero new base points. However, the newly created Courage–Reraise interaction contributes to the MA3 budget.

### **Example: Adding Reraise to existing Courage**

MA2 configuration

# **45**

Courage

MA3 configuration

# **147**

Courage + Reraise + tax

New Reraise

60

New interaction premium (40%)

42

MA3 incremental cost

# **102**

The same method applies to inherited penetration, critical-hit mechanics, Haste, follow-ups and other existing effects.

### **Interaction clusters**

Do not repeatedly tax the same causal advantage.

Consider a unit receiving:

- Haste — 40 points.
- Stat-debuff nullification — 80 points.
- CT Down nullification — 45 points.

Its nominal base is 165.

Charging Haste against both protections, then charging the two protections against one another, and then applying a three-effect premium would artificially inflate the result.

Instead, classify this as one protected-tempo cluster.

Base cost

165

Single cluster premium (40%)

66

**Combined valuation**

# **231**

The previously established two-effect Haste combination is worth 150. Adding CT Down nullification therefore introduces 81 incremental points under this proposed cluster treatment.

Multiple luxury taxes can exist within a kit, but each must represent a genuinely different source of additional power.

# **14. MECHANICAL COMPLEXITY IS NOT MECHANICAL POWER**

Some effects provide substantial numerical power without imposing additional gameplay decisions. Others create character identity without substantially increasing neutral combat performance.

These must remain distinct.

| Modification                                                      | Power-budget treatment                               |
| ----------------------------------------------------------------- | ---------------------------------------------------- |
| Consolidating redundant effects                                   | Zero or negative incremental cost                    |
| Correcting inaccurate descriptions                                | Zero                                                 |
| Correcting implementation errors                                  | Restore intended effect; record separately           |
| Repairing a broken activation condition                           | Price actual restored accessibility                  |
| Improving AI selection                                            | Price restored functionality, not an arbitrary buff  |
| Removing unnecessary manual input                                 | Price actual reduction in opportunity cost           |
| Eliminating mandatory equipment dependency                        | Price newly available equipment flexibility          |
| Moving an existing effect to a more accessible skill              | Price delivery improvement                           |
| Changing an ability's elemental identity                          | Evaluate resulting matchups                          |
| Changing attack type                                              | Evaluate resulting resistance and equipment coverage |
| Increasing damage to manipulate AI                                | Generally reject                                     |
| Replacing an obsolete mechanic with an equivalent modern mechanic | Price the net difference                             |

This prevents the framework from treating every modernization as an equal expenditure from a unit's mechanical budget.

BSU also remains separate from MA3 mechanical allocation. Correcting a historical statistical deficit is not a justification for withholding needed gameplay functionality.

# **15. YERMA — RECONCILING THE EXISTING BENCHMARK**

The original worksheet establishes the following incremental valuation before interaction premiums.

Existing unrestricted MA3 ledger

# **334 points**

Persistent offense

20

Rebellious Spirit — Stats and duration

54

Sustain and protection

121

Reaving Axe — Reach

21

Reaving Axe — Offensive additions

58

Reaving Axe — Tempo

60

Historical Duel-specific contribution

+20

**Duel-inclusive total**

# **354**

The inherited Courage, physical barrier destruction, critical-hit AP recovery and existing penetration are excluded from the new base expenditure. They remain relevant to the full kit's interactions.



### **Newly recognized combination risks**

| Combination                                  | Proposed tax tier           | Reason                                              |
| -------------------------------------------- | --------------------------- | --------------------------------------------------- |
| Critical Hit Rate + critical-triggered CT Up | 25%                         | Improved reliability of tempo payoff                |
| Self CT Up + target CT loss                  | 25%                         | Simultaneous action-order advantage                 |
| Courage + missing-HP damage scaling          | 25%                         | Surviving lethal pressure enables a stronger attack |
| Spikes + Remove All Buffs protection         | 25% where applicable        | Preserves defensive setup                           |
| Improved range + CT denial                   | 25% when engagement changes | Earlier contact can prevent enemy response          |
| AP Auto-Restore + accelerated actions        | 10%                         | Sustains increased action frequency                 |
| Duel damage bonus + missing-HP scaling       | 25%                         | Shared HP threshold reinforces offensive payoff     |

Several of these relationships overlap. Therefore, I would consolidate them into three primary interaction clusters:

| Cluster               | Constituent mechanics                                                            |
| --------------------- | -------------------------------------------------------------------------------- |
| Critical-tempo        | Critical Hit Rate, critical CT Up, enemy CT loss, inherited critical AP recovery |
| Wounded-offense       | Missing-HP scaling, inherited Courage, historical Duel threshold                 |
| Protected preparation | Spikes, removal protection, duration and defensive setup                         |

Yerma's 334 and 354 values remain the original gross ledgers. A final interaction-adjusted total would require pricing the MA2 clusters separately, particularly inherited critical AP recovery and Courage, before calculating the incremental premium.

Charging her for the entire MA3 interaction value without subtracting the existing MA2 interaction value would overstate her rework expenditure.

# **16. HOW THE MODEL SHOULD GOVERN FUTURE MA3 DECISIONS**

A unit should not be assigned an arbitrary number of points and then receive effects until that budget has been exhausted.

The appropriate sequence is:

1. **Establish the competitive bracket.** Identify the relevant population of units and legitimate contemporary alternatives.
2. **Identify the existing specialty.** Determine what the unit should accomplish and what differentiates it from its competition.
3. **Resolve the MA2 configuration.** Include inherited abilities, replacements, Dream Enhancements, equipment and relevant team contributions.
4. **Identify the actual deficiency.** Determine whether the problem is statistical, mechanical, positional, resource-related, systemic or a combination.
5. **Design the minimum coherent correction.** Repair the failure without automatically adding unrelated contemporary effects.
6. **Calculate base expenditure.** Apply established categorical prices to the changes.
7. **Calculate delivery and conditional adjustments.** Account for availability, recipients, duration, activation and opportunity cost.
8. **Calculate interaction expenditure.** Compare pre-existing and proposed luxury-tax clusters.
9. **Evaluate remaining weaknesses.** Establish whether ordinary enemy compositions can still respond effectively.
10. **Deliver exact developer changes.** Preserve internal IDs, original values, new values, variants and effect ordering.

## **Competitive bracket allocation**

| Bracket | Design principle                                                                                            |
| ------- | ----------------------------------------------------------------------------------------------------------- |
| Ubers   | Exceptional combinations may be legitimate, but self-sustaining unanswerable mechanics remain unacceptable. |
| Group A | Strong signature mechanics, efficient delivery and meaningful limitations.                                  |
| Group B | Competitive specialists with clear strengths, useful team relationships and exploitable weaknesses.         |
| Group C | Functional tactical niches without needing Group A mechanical density.                                      |
| Group D | Basic functionality, accessible investment and appropriately limited mechanical ceilings.                   |

I would not designate Yerma's 334-point gross ledger as the universal MA3 allowance. It is a calibration reference for one existing rework. Bracket-specific expenditure ranges should ultimately come from comparable complete rework ledgers.

Two units with identical incremental expenditure can have radically different assembled power because their starting configurations differ.

# **17. IMPLEMENTATION STANDARD**

Every newly introduced effect should have the following decision fields recorded.

| Field                 | Required content                                         |
| --------------------- | -------------------------------------------------------- |
| Effect identity       | Exact mechanical effect and internal reference           |
| Category              | Statistical, tempo, survival, disruption, recovery, etc. |
| Magnitude             | Original and revised values                              |
| Base points           | Categorical valuation                                    |
| Duration              | Turns, hits or activation count                          |
| Recipients            | Self, ally, enemy, area or team                          |
| Timing                | Battle start, pre-damage, post-damage, conditional, etc. |
| Activation            | Trigger and final probability when known                 |
| Dependency            | Parent status, bestowed effect or required state         |
| Removal               | Removal and expiration behavior                          |
| Delivery              | Dedicated action, attack rider or automatic              |
| Inherited interaction | Relevant existing mechanics                              |
| Luxury tax            | Interaction cluster and applicable tier                  |
| Counterplay           | Remaining practical response                             |
| Mode restriction      | Unrestricted, Duel, Guild Battle, Quest, etc.            |
| Incremental total     | Difference from the previous configuration               |
| Decision status       | Existing, proposed, approved or implemented              |

For an unresolved numerical identifier, the model should assign an **unresolved classification**, not zero points. Zero would incorrectly reward incomplete research.


# 18. EXPANDED MASTER POINT SCHEDULE — MISSING EFFECTS

All new entries below are **proposed** reference prices, not previously approved anchors. Reference is one relevant recipient, ordinary removability, three turns for timed effects, and successful resolution. An internal slot is not a billable mechanic. Where the same family is already listed above, this section clarifies variants without replacing the earlier anchor. Negative effects are priced from the caster's benefit, not from their raw sign; self-imposed drawbacks receive credit only for demonstrated opportunity cost.

## 18.1 Statistical and directional extensions

| Effect | Reference | Points / rule | Archive evidence |
|---|---|---:|---|
| Flat HP / ATK / MAG / DEX / Luck / AP / TP | Equivalent % of correct reference statistic | Corresponding % price × flat magnitude / equivalent magnitude | `BUFF_UN_BD_BUFF_HP_01`, `BUFF_UN_BD_BUFF_AT_01` (calc 1) |
| Ordinary ATK / MAG / DEX / Luck Down | Same magnitude as Up | Same reference price, relevant output only | `BUFF_LW_MNK_S_4` family; see conditional register |
| Penetration Down | 30, or 15% mitigation piercing | Same as corresponding penetration Up, adjusted for target reliance | `BUFF_F13L_SNOW_M_3_4_EN1`, `BUFF_F13L_SNOW_M_3_4_EN2` |
| Proportional DEF / Unit Attack Res / Area Attack Res Down | Effective points removed | Corresponding flat-down cost, using specified matchup before/after; not raw percent as flat | `SK_FFX2_YUNA_S_4`, `SK_FF5_GLMS_S_2_AD`, `SK_FF7AC_SPRT_EN_A_01` (calc 50) |
| Proportional Attack Type Res Down | Effective resistance points removed | Corresponding resistance-down price | `SK_FF7AC_SPRT_M_2`, `SK_LW_KTON_02_M_2`, `SK_LB_LW_FDRC_B`, `SK_MN03_CRWZ_S_1` (calc 51) |
| Physical / Magic Dmg Dealt Down | 15% | 15 each | `BUFF_GRAID_022`, types 536/537 |
| Physical / Magic Dmg Taken Up | 15% | 18 each | `BUFF_LW_LUCA_02_M_1_2`, `BUFF_LW_BELL_M_3_EN` (565/566) |
| Universal Dmg Taken Up | 15% | 30 | Paired physical/magic slots; verify coverage |
| Physical / Magic Dmg Taken Up for Wider Attack Area | 15% effective at stated area | 12 each | `SK_LW_GRSR_04_M_1`, `SK_VKPF_FREY_M_1` (561/562) |
| Distance-based Physical / Magic Dmg Taken Up | 15% effective in relevant distance band | 10–18 each | `BUFF_LW_ARC_S_2_INIT_CWEL_1_EN`, `BUFF_LW_JEDN_03_M_2_B_T_2_EN` (364/365) |
| Unit / Area Attack Evasion Rate | 30 | 15 each | `SK_LW_VNLA_02_S_2`, `SK_FFX2_RIKK_S_2` (370/371) |
| Reaction Activation Rate Down | 30 effective suppression | 12 | `SK_FF8_SIFR_S_1` (348) |
| Buff Enhancement Rate Down | 30 effective weakening | 20 | `SK_LB_LW_VRED` → `BUFF_LB_LW_VRED_2`, ending 50 (367) |
| Buff Enhancement Rate Up | 30 effective enhancement | 20, if runtime supports beneficial direction | Type 367; positive player-accessible variant not established |
| Species Res | 20 | 12 | `SK_LW_EC_WAR_A_01_B` (511) |
| Kingdom / narrowly tagged Res | 20 | 6 | `SK_MA_LW_LILS_2` (510) |
| Physical-only / magic-only killer | 30 | 10, apply coverage reduction when relevant | Types 126/130; target tag required |
| Element-specific killer | 30 | 10 | Type 119; distinguish element killer from elemental attack |
| Named ailment infliction-rate increase | +25 effective percentage points | Δ final probability × successful package value | Types 84–102, calc 1 in some records; not all raw values are probability points |
| Individual stat-debuff weakening / resistance | 25 | 5, or 15 for demonstrated full named immunity | 201–207, 272–278 |
| Attack-type-specific damage cap | +5,000 | 0–15 if actually constrained | Types 358–362; assignments localized (section 19) |
| Remove damage cap | Existing limit materially binding | Price additional realized damage; minimum reference 15 only when demonstrably useful | `BUFF_OK_001_1` (312/2), mode-rule record; do not assume ordinary unit access |
| Cast acceleration / AP / TP efficiency beyond cap | Actual additional usable actions | No automatic extra points once effect saturates | `BUFF_BTL_APVOI_1_999_U`, `BUFF_BTL_TPVOI_1_999_U` are quest-rule records |

**Proportional reduction example:** If a target has 40 DEF and a verified 60% proportional reduction actually removes 24 DEF, the nominal price is 20 × 24 / 30 = 16. This is an illustrative linear reference, not a verified implementation formula. If the reduction interacts with negative resistance or pierce in a different way, use the observed outcome. A proportional effect must never be treated as a fixed reduction of 60.

## 18.2 Survival, recovery and action interruption

| Effect | Reference | Points / rule | Archive evidence |
|---|---|---:|---|
| Fixed-capacity damage barrier | Absorb capacity equal to 25% of reference Max HP, one damage pool | 25 physical/magic; 35 universal; scale by usable absorbed damage | `SK_LGEN_M_03`, `SK_LW_MLNA_02_M_3` (`barrier`) |
| Complete damage negation barrier | One applicable damage event | 35 typed / 45 universal; repeated hits require actual consumption analysis | `SK_LW_LSWL_M_1` (`barrier`) |
| Element-specific barrier | Standard pool or hit budget | Matching barrier price × demonstrated coverage | Localization `BUFF_ExeShield7`; individual runtime scope not established |
| Reflect removal | One named effect | 20 | `SK_CBCL_M_06` → `BUFF_CBCL_M_06` (107/31) |
| Runic removal | One named effect | 20 | `SK_LW_FINA_01_M_1` → `BUFF_LW_FINA_01_M_1_1` (513/31) |
| Runic Blade, additional intercepted spell | One extra eligible spell | +20; include resource absorption only if outside reference | `SK_FF6_CLES_M_3` vs `SK_FF6_EC_CLES_C_01B` (`mafuken`) |
| TP Auto-Restore | 3 turns, moderate recovery | 10 | `SK_ACC_FF1_WROL_1_1` → `BUFF_ACC_FF1_WROL_1_1_2` (82/11) |
| TP recovery | 25% Max TP restored | 8 | Types 2/10, 2/11; verify units |
| TP denial | Denies one useful TP action | 15 | `SK_LW_SWN_M_5` (resource absorption fields) |
| AP / TP theft | Meaningful enemy denial + self recovery | Sum distinct realized gains and losses; 10% synergy only if both matter | `SK_LW_SWN_M_5`, `SK_MPOT_M_01` |
| HP expenditure | 25% Max HP meaningful irreversible cost | Up to −15, never automatic credit when immediately restored or enables payoff | `SK_FFT_RAMZ_S_2`, `SK_SHI_LW_ENBT_1_1` (`hp_cost`) |
| Max HP Up with immediate HP restoration | Healing amount not already inherent in Max HP Up | HP Up price + incremental recovery | `SK_ACC_FF1_WROL_1_1` |
| Cancel Ability Activation | One meaningful cast interrupted | 25 | `SK_NIER_N9TS_M_2`, `SK_LW_ALIA_01_M_3` |
| Conditional healing on heavy hit | 25% Max HP recovery, 1 activation | 20 × condition × delivery; no automatic extra-attack charge | `SK_LW_MYVA_P_2` → type 551 |
| Conditional healing on multi-hit damage | 25% Max HP recovery, 1 activation | 20 × condition × delivery | `SK_LB_LW_PRNE_01_2_B` → type 558 |
| Recovery after non-damage action | Actual HP/AP/CT payload | Payload × trigger/accessibility factor | `SK_NIER_N2TB_01_P_1` → type 547 |
| Self-KO team recovery / buffs | Each surviving recipient, actual payload | Coverage-adjusted payload; 20-point separate skill premium only for distinct additional action per earlier anchor | `SK_LW_EC_AMNR_01_C_02B` → type 560 |
| Ally-KO recovery / buffs | Actual payload | Conditional payload × delivery; no automatic KO-action fee | `SK_MN03_AGLA_P_2` → type 550 |
| Enemy-KO AP or CT recovery | Actual payload | Recovery/CT reference × reliability × delivery | `SK_FF5_FRIS_S_1` → type 516 |
| Start-of-action automatic effects | Actual payload × meaningful activations | Use measured action frequency; repeated automatic delivery | `SK_LW_MNK_P_1_ZIZA` → type 564 |

The four separate trigger categories above are materially different from a unit simply dropping below an HP threshold. If a hit would KO before recovery, do not assume healing resolves first. Test event order, whether hits or attack actions are counted, and whether shields/evasion satisfy the trigger.

## 18.3 Counter-effects and effect scopes

| Effect | Reference | Points | Archive evidence |
|---|---|---:|---|
| Seal Debuffs (prevents target applying debuffs) | 3 turns | 70 | `SK_LW_SDLX_02_M_1` → `BUFF_LW_SDLX_02_M_1` (538/30) |
| Seal Remove Haste | 3 turns | 25 | `SK_MA_LW_VRHW_2` → `BUFF_MA_LW_VRHW_S_2_2_EN` (544/30) |
| Seal Remove Protect / Shell | 3 turns | 20 each | `SK_LW_FRVA_M_1`, `SK_LB_LW_MORE_B` (542/543) |
| Seal physical-only barrier destruction | 3 turns | 20–25 | `SK_FF13_FANG_M_2` (529/30); broad 25 retained |
| Remove Nullify Guaranteed Hit | One removal | 30 | `BUFF_MA_LW_RIRY_3_S_EN` (522/31) |
| Remove Boost | One distinct compound buff | 25–40 by scope; do not also charge constituent dispels | `SK_LW_EC_STIA_A_01_B` (559/31) |
| Remove Area Buff / Area Debuff Bestowals | One relevant aura state | 25–40 | `BUFF_MA_LW_CMRL_S_3_3_EN` (526/31) |
| Remove Additional Dmg / Follow-up state | One relevant state | 25–35 | `BUFF_LW_RSNC_02_M_2_2_2_EN` (512/525/552, calc 31) |
| Remove When-Damaged effects | One relevant trigger state | 25; 40 for demonstrated broad trigger removal | `BUFF_LW_MLNA_02_S_2_4_EN1` (514/551/558, calc 31) |
| Remove distance-based mitigation | One relevant category | 20; 30 for both where applicable | `BUFF_LW_EC_VOLK_01_C_01B_C_EN` (364/32, 365/32) |
| Remove wider-area mitigation | One relevant category | 20; 30 for both where applicable | `BUFF_FFT_EC_ORND_C_02B_5_B` (532/533, calc 31) |
| Remove stat debuff application seals | One relevant seal | 25–35, proposed design category; engine support not independently established | Do not infer from broad buff removal |
| Seal and nullify Remove All Debuffs | 3 turns | 45 for seal; additional 15 only if independently demonstrated nullification adds scope | `SK_MN03_RIES_M_3` → `BUFF_MN03_RIES_M_3_T_2_EN2` (568–572) |

**Important distinctions:** Boost is a compound container, not an independent 25-point buff. A bestowed attack rider is a delivery mechanism, not automatically an additional damaging action. The five Riesz seal slots are one recorded package until separate scopes are demonstrated. Similarly, the `142/32 + 517/31 + 518/31` removal bundle is priced as Remove All Buffs (55), not 55 + 20 + 20 if those slots merely implement the same advertised scope. Where an enhanced variant changes the removal scope, value only the delta.

## 18.4 Ability-native effects not represented by Buff type alone

The Buff archive is not a complete battle-engine taxonomy. The following are explicitly included in the master cost framework; field presence alone does not establish precise runtime semantics.

| Effect | Reference | Points / rule | Source skill / field |
|---|---|---|---|
| Ability damage modifier increase | +20 modifier points on a relevant attack | Proposed 10, adjusted for actual damage, usage and alternatives; not +20% final damage | `eff_val`, `eff_val1`; check attack formula and variant |
| High-accuracy attack | +30 effective accuracy for this cast | 15 × cast-only 0.60 = 9, when verified | `SK_LW_MYVA_S_1`, `hit` where present |
| Increased critical chance on cast | +30 effective critical rate | 16 × cast-only 0.60 = 9.6 | `SK_LW_EC_SAM_A_01_B` (description; exact field interpretation requires verification) |
| Critical-hit-dependent extra power | +20 modifier points conditional on crit | 10 × conditional factor; do not discount guaranteed crit | `SK_LW_E_VIK_M_1` (`crt_value`) |
| Additional hits within same attack | One extra hit, same total damage | 5–15 by chain generation and survival interaction; damage increase separately if present | `combo_num`, `combo_rate`; inspect actual allocation |
| No effect on Chains | Attack cannot build chain | Exclude chain benefit; do not give artificial drawback credit against baseline follow-up convention | `SK_LW_LLGA_EN_A_01` |
| Chain consumption / finisher | Extra payoff after ending chain | Marginal damage benefit minus remaining chain value; minimum zero unless a real tradeoff | `SK_LB_LW_GRSR_B` (`acbst`) |
| Splash damage outside primary target | Actual secondary damage and expected targets | Damage payload × coverage; not a full extra action by default | `SK_LB_FF13_FANG_AD` |
| Absorb own damage dealt / resource drain | Actual HP/AP/TP transfer | Existing recovery/absorb/denial rules | `eff_dst` and payload; `SK_LW_SWN_M_5` |
| Fixed damage | 20% of reference enemy Max HP equivalent | 25 (existing anchor); avoid treating actual flat damage as percent | `SK_CACT_M_01` (`atk_rev`) |
| Proportional HP damage | 20% relevant Max HP | 30 (existing anchor) | Verify formula, cap, survival interactions |
| Missing-HP damage scaling | Yerma reference | 22 (existing); compare payoff curve and access | `SK_LB_LW_STRN` (`hp_bonus`) |
| Displacement | 1 tile / meaningful multi-tile | 8 / 20 (existing) | `SK_DMNW_M_4_1` (`kback`) |
| Movement to selected panel | One tactical relocation | 15–30 depending on actual travel and opportunity cost; no double charge for Move | `SK_LW_PSI_S_2`, `move` where present |
| Increased ability uses / range / area | +1 use / tile / moderate area | 10 / 15 / 20 (existing) | `SK_UES_FF4_ROSA`, replacements and `count`, `range_*`, `eff_*` |
| Ability-specific modification | Additional effect applied to named ability | Net change in accessible ability, no blanket wrapper cost | `SK_LB_FF5_BATZ_2` (503/30) |
| Invocation gauge fill | 25% usable gauge | 15 | `SK_FF6_TERA_S_2` → `BUFF_FF6_TERA_S_2` (5/10); raw 250 not normalized here |
| Temporary map field | Distinct team/enemy payloads | Sum coverage-adjusted payloads; apply actual duration and map conditions | `SK_SMN_BAHM`, `SK_PNIX_M_02` (`wth`) |
| Item theft / JP / experience | No combat impact | 0 combat points; not a statement about PvE value | `SK_LW_THI_M_1` (`stl_val`), `SK_FFT_RAMZ_P_1` |

## 18.5 Additional luxury-tax relationships (proposed)

| Combination | Tier | Reason / restriction |
|---|---:|---|
| Proportional resistance reduction + matching piercing | 0–25% | Calculate actual overlap; do not assume additive synergy |
| Buff Enhancement Rate Down + repeated dispel | 10–25% | Weaken setup and make reapplication less effective; assess timing |
| Seal Debuffs + protected offensive/tempo setup | 25–40% | Prevents ordinary disruption; preserve accessible responses |
| Seal Remove All Debuffs + persistent disabling ailment/stat payload | 25–40% | Extends enemy vulnerability; reject inaccessible recursive lock |
| Fixed-capacity barrier + barrier protection | 25% | Protects the absorption pool from direct destruction |
| Complete-negation barrier + reapplication without action cost | 40–60% | Requires strict event/activation limits; reject unrestricted recurrence |
| Heavy-hit or multi-hit recovery + damage mitigation | 0–25% | Can be antagonistic if mitigation prevents threshold; test ordering |
| CT gain at start of action + self-enabled additional actions | 40–60% | Check recursive triggers; reject unbounded loop |
| Ally-linked follow-up + on-hit seals | 25–40% | Extends denial without normal action expenditure |
| Chain finisher + independent extra damage | 10–25% | Price actual extra damage, account for lost chain |
| Perfect attack-specific evasion + Nullify Guaranteed Hit | 40% | Multiple counters to accuracy, potentially removes response window |


# 19. EXHAUSTIVE STRUCTURAL RECONCILIATION (R3)

## 19.1 Population and revision control

| Measure | Count |
|---|---:|
| Raw Buff rows | 23,731 |
| Unique Buff IDs | 23,730 |
| Identical duplicate ID | 1 (`BUFF_LB_LW_IRDL`) |
| Raw slot occurrences | 36,234 |
| Unique ID/slot pairs | 36,233 |
| R2 export slots | 35,514 |
| Omitted unique slots recovered | 719 (399 additional buff IDs) |
| Export slots with mismatched type/calc | 0 |
| Buff type/calc combinations | 403 |
| Exception-only additional pair | 521/31 |
| Total distinct type/calc register rows | 404 |
| Skill records | 17,252 |
| SkillExc records | 590 |
| BuffCustomCondition records | 399 |
| Literal typed reference occurrences audited | 29,808 |
| Missing literal target references | 1 |
| Additional archive/source reference checks | 188,612 |
| Additional unresolved target references | 0 |
| Native Skill.strength signatures | 32 |
| Native field/signature census rows | 143 |

The newer battle-effect archive is authoritative for this audit, not proof of live execution. Comparing the Dec 2 archive with the Dec 5 archive gives 10 new Buff IDs, 8 modified Buff records and 12 modified Skill records; SkillExc and BuffCustomCondition match. The identical duplicate `BUFF_LB_LW_IRDL` is preserved as a source anomaly but counted once in the unique ledger. Original Unit/External/Archive-only counts cover only the exported 35,514 slots; new slots retain source membership where demonstrable and otherwise say not classified. Numeric condition selectors and arbitrary tag values are not foreign-key IDs unless a schema establishes that relation.

## 19.2 Explicit missing reference

- `SKE_LW_EC_EXIA_02_C_01C` → `serialSkill[0]` → `SK_LW_EC_EXIA_02_C_01C_AD`: target absent from the newer raw Skill table. No fabricated substitute.

Three `SK_GMK_RI08_*` skills point to `SK_GMK_RI08` in `t_buffs`, which is a valid Buff ID despite its misleading prefix. They are resolved as Buff references, not missing skills. Archive Links and Sources target IDs, plus explicit older source-table battle references, are checked in the separate Source Link Audit.

The EXIA exception is not directly referenced by a newer Skill record in the audited literal graph; this is a dangling stored reference, not proof a playable ability fails at runtime. Resolve from an authoritative revision or implementation before activating it. `SKE_DISBUFFRELEASE.buffParams[4]` adds type521/calc31 (remove TP-expenditure damage boost), absent from the Buff table. It is a separate exception-only entry, not an invented Buff slot.

## 19.3 Resolved and constrained mappings

| Type/calc | Family and current pricing rule | Evidence/status |
|---|---|---|
| 22/2 | DEF percentage variant: 20 / 30 effective DEF points; no raw conversion | conditional mapping; percentage basis unresolved. BUFF_01130310: multi-stat Mont Leonis scenario; calc2 distinct from flat DEF. |
| 22/50 | Proportional DEF Down: Price actual effective points removed at flat-down schedule; raw percent is not flat | description-backed; runtime formula pending. Described skill example in prior register; compare positive, zero and negative resistance. |
| 42/2 | Fire Dmg Up (map variant): 15 / 15% realized final damage if multiplicative, else 15 / 30 attack modifier; test formula | localization-backed family; formula unresolved. BUFF_MAP_CMATCH_001: All Units, Fire Dmg +20%, Fire Res -20%; calc3 is separate resistance. |
| 61/51 | Proportional Slash Attack Res Down: Price actual effective points removed at flat-down schedule; raw percent is not flat | description-backed; runtime formula pending. Described skill example in prior register; compare positive, zero and negative resistance. |
| 63/51 | Proportional Strike Attack Res Down: Price actual effective points removed at flat-down schedule; raw percent is not flat | description-backed; runtime formula pending. Described skill example in prior register; compare positive, zero and negative resistance. |
| 64/51 | Proportional Missile Attack Res Down: Price actual effective points removed at flat-down schedule; raw percent is not flat | description-backed; runtime formula pending. Described skill example in prior register; compare positive, zero and negative resistance. |
| 65/51 | Proportional Magic Attack Res Down: Price actual effective points removed at flat-down schedule; raw percent is not flat | description-backed; runtime formula pending. Described skill example in prior register; compare positive, zero and negative resistance. |
| 108/30 | Unidentified status (application/removal): BLOCKED: no reliable price | unresolved identity. BUFF_LW_ACC_167_1_1 (Producer’s Glasses); BUFF_HOLYTORCH_2 is extra removal not named in SK_US_HOLYTORCH. Reflect=107, Float=110, Runic removal=513; cannot assign by exclusion. |
| 108/31 | Unidentified status (application/removal): BLOCKED: no reliable price | unresolved identity. BUFF_LW_ACC_167_1_1 (Producer’s Glasses); BUFF_HOLYTORCH_2 is extra removal not named in SK_US_HOLYTORCH. Reflect=107, Float=110, Runic removal=513; cannot assign by exclusion. |
| 123/30 | Equipment attack-rider wrapper: Child payload × observed trigger/accessibility; no wrapper fee | structure verified; exact trigger pending. SK_LW_SWO_003_1 → BUFF_LW_SWO_003_1_T → BUFF_LW_SWO_003_1_T_00 Sleep; BUFF_LW_BSW_011_1_T → child DEF Down. All 28 linked child IDs checked in reference audit. |
| 134/30 | Tagged target effect (equipment): BLOCKED: magnitude and operation unresolved | unresolved identity. BUFF_LW_ACC_095 tag104/112 values 500–1500; BUFF_LW_GUN_016_1_R tag122 2000; BUFF_LW_SWO_007_1 Metal Slayer tag114 20–30; no exact localization or engine formula. |
| 262/1 | Bravery Debuff Res (probable): 5 / 25 effective resistance; 15 full named immunity if confirmed; quest-rule only until verified | inferred; runtime pending. BUFF_BTL_INV_BRAVEDDOWN and BUFF_BTL_INV_MKBT use 999; BUFF_OtherDebuffResistBrave localization. Sentinel meaning unverified. |
| 300/1 | Buff duration extension: 8 / added turn historical narrow anchor; broad extension = marginal payload × uptime delta, no duplicate fee | description-backed. SK_MA_LW_ROBB_3 explicitly buffs cast by self +1; SK_MA_LW_IRDL_3 same. |
| 301/1 | Debuff duration extension: 8 / added turn historical narrow anchor; broad extension = marginal payload × uptime delta, no duplicate fee | description-backed. SK_MN03_RIES_P_2 explicitly Debuffs cast by self +2; BUFF_MN03_RIES_P_2 type301 end2. |
| 310/3 | Unit Attack Res (map variant): 22 / 20 effective resistance; map modifier not unit budget | localization-backed; stacking pending. BUFF_MAPE_01_02_4_E explicitly Unit Attack Res +100. |
| 310/50 | Proportional Unit Attack Res Down: Price actual effective points removed at flat-down schedule; raw percent is not flat | description-backed; runtime formula pending. Described skill example in prior register; compare positive, zero and negative resistance. |
| 311/50 | Proportional Area Attack Res Down: Price actual effective points removed at flat-down schedule; raw percent is not flat | description-backed; runtime formula pending. Described skill example in prior register; compare positive, zero and negative resistance. |
| 312/2 | Damage cap override / map variant: BLOCKED for automatic raw pricing; marginal realized damage; 32767 apparent uncapped sentinel | localization-backed; cap implementation pending. BUFF_OK_001_1 no Damage Limit; BUFF_MAPE_01_01_3_P +10000; BUFF_MAPE_01_03_5_P No Slash Damage Limit. |
| 317/1 | TP/AP free-consumption quest rule (probable): Scenario-only; price marginal actions enabled, not 999 × ordinary rate | inferred; runtime pending. BUFF_BTL_TPVOI_1_999_U / BUFF_BTL_APVOI_1_999_U, generic Quest-balancing skill, ending999; no proof of nullification. |
| 318/1 | TP/AP free-consumption quest rule (probable): Scenario-only; price marginal actions enabled, not 999 × ordinary rate | inferred; runtime pending. BUFF_BTL_TPVOI_1_999_U / BUFF_BTL_APVOI_1_999_U, generic Quest-balancing skill, ending999; no proof of nullification. |
| 327/2 | Missile Attack Res Piercing Rate (alternate calc): 15 / 30 effective piercing; verify aggregation, not raw conversion | description-backed; stacking pending. SK_MA_TOMB_LARA and _2 explicitly Missile Attack Res Piercing Rate +15; BUFF_MA_TOMB_LARA_S type327 calc2 end15. |
| 347/2 | Healing Power weather variant: 15 / 30 effective Healing Power; verify raw calc and basis | inferred; runtime pending. BUFF_WTH_FIRE05_NOT_FIRE and _FIRE type347 calc2 end10/40; no independent descriptive line. |
| 353/1 | Strike Attack Evasion: 12 / 30 | localization-backed. BUFF_MAPE_01_03_5_E: Strike/Magic Evasion +300; type353 and355. |
| 358/1 | Slash Damage Limit: 5–15 / 5000 only for binding cap; 0 realized if not binding | localization-backed. BUFF_GRAID_003/005/006/007/008 explicitly list attack-specific values; distinct magnitudes identify type. |
| 358/2 | Damage cap override / map variant: BLOCKED for automatic raw pricing; marginal realized damage; 32767 apparent uncapped sentinel | localization-backed; cap implementation pending. BUFF_OK_001_1 no Damage Limit; BUFF_MAPE_01_01_3_P +10000; BUFF_MAPE_01_03_5_P No Slash Damage Limit. |
| 359/1 | Pierce Damage Limit: 5–15 / 5000 only for binding cap; 0 realized if not binding | localization-backed. BUFF_GRAID_003/005/006/007/008 explicitly list attack-specific values; distinct magnitudes identify type. |
| 360/1 | Strike Damage Limit: 5–15 / 5000 only for binding cap; 0 realized if not binding | localization-backed. BUFF_GRAID_003/005/006/007/008 explicitly list attack-specific values; distinct magnitudes identify type. |
| 361/1 | Missile Damage Limit: 5–15 / 5000 only for binding cap; 0 realized if not binding | localization-backed. BUFF_GRAID_003/005/006/007/008 explicitly list attack-specific values; distinct magnitudes identify type. |
| 362/1 | Magic Damage Limit: 5–15 / 5000 only for binding cap; 0 realized if not binding | localization-backed. BUFF_GRAID_003/005/006/007/008 explicitly list attack-specific values; distinct magnitudes identify type. |
| 364/31 | Physical/Magic distance-based mitigation removal: 20 single relevant category; 30 both; no duplicate fee for broad removal | structure-backed; exact removal mode pending. BUFF_LB_FF15_PRMT_DSP both calc31; BUFF_LW_EC_VOLK_01_C_01B_C_EN calc32; exact distinction requires runtime. |
| 365/31 | Physical/Magic distance-based mitigation removal: 20 single relevant category; 30 both; no duplicate fee for broad removal | structure-backed; exact removal mode pending. BUFF_LB_FF15_PRMT_DSP both calc31; BUFF_LW_EC_VOLK_01_C_01B_C_EN calc32; exact distinction requires runtime. |
| 545/30 | Remove All Buffs seal bundle component: 55 / full 539/544/545/546 package once; named independent scope only if demonstrated | bundle verified; component scope unresolved. SK_LB_LW_MLNA_02 and BUFF_LW_GRM_WIND_M_3_HLNA_3_EN label broad seal; no isolated component evidence. |
| 546/30 | Remove All Buffs seal bundle component: 55 / full 539/544/545/546 package once; named independent scope only if demonstrated | bundle verified; component scope unresolved. SK_LB_LW_MLNA_02 and BUFF_LW_GRM_WIND_M_3_HLNA_3_EN label broad seal; no isolated component evidence. |
| 548/30 | Party-specific KO skill wrapper: Actual recipient-side payload; enemy benefit is not positive caster power; no wrapper fee | name and child structure verified. SK_PT_FF7R_01/02/03_EN named enemy pierce, killer or CT Up on self KO; BUFF_CondEnchantAutoSideTakedown = Party-Specific KO Skill. |
| 568/30 | Remove All Debuffs seal/nullify bundle component: 45 entire seal package; +15 only if independent extra nullification scope proven; never per slot | bundle verified; individual scope unresolved. Both BUFF_MN03_RIES_M_3_T_2_EN2 and BUFF_LW_THLA_03_M_3_T_4_EN have all 5 slots. |
| 569/30 | Remove All Debuffs seal/nullify bundle component: 45 entire seal package; +15 only if independent extra nullification scope proven; never per slot | bundle verified; individual scope unresolved. Both BUFF_MN03_RIES_M_3_T_2_EN2 and BUFF_LW_THLA_03_M_3_T_4_EN have all 5 slots. |
| 570/30 | Remove All Debuffs seal/nullify bundle component: 45 entire seal package; +15 only if independent extra nullification scope proven; never per slot | bundle verified; individual scope unresolved. Both BUFF_MN03_RIES_M_3_T_2_EN2 and BUFF_LW_THLA_03_M_3_T_4_EN have all 5 slots. |
| 571/30 | Remove All Debuffs seal/nullify bundle component: 45 entire seal package; +15 only if independent extra nullification scope proven; never per slot | bundle verified; individual scope unresolved. Both BUFF_MN03_RIES_M_3_T_2_EN2 and BUFF_LW_THLA_03_M_3_T_4_EN have all 5 slots. |
| 572/30 | Remove All Debuffs seal/nullify bundle component: 45 entire seal package; +15 only if independent extra nullification scope proven; never per slot | bundle verified; individual scope unresolved. Both BUFF_MN03_RIES_M_3_T_2_EN2 and BUFF_LW_THLA_03_M_3_T_4_EN have all 5 slots. |

**Unresolved identities:** 108 and 134 remain blocked. Type123 is a wrapper with real child Buff records, not a new standalone effect; its exact attack trigger and probability still require runtime testing. Types 545/546 and 568–572 are demonstrably co-applied bundle components but cannot be separately assigned exact scope from the available tables. 262, 317/318 and 347/2 are evidence-constrained inferred families; no raw sentinel is accepted as a verified formula. All pair-level evidence and remaining provisional rows are in the register.

# 20. BALANCING PASS — AUTHORITATIVE R3 OVERRIDES

This is a consistency and design calibration, not empirical validation. The proposed values below supersede inconsistent earlier entries, including remaining illustrative displays. Do not alter historical Yerma worksheet totals (334/354) until an explicit MA2/MA3 delta is reconstructed.

| Effect/rule | R2 | R3 proposal | Rationale |
|---|---|---|---|
| Stun (1 turn) | 55 | 45 | One denied action; 55 was too close to multi-turn Disable 65. Price repeated stun by actual denial and reject locks. |
| Sleep | 55 | 50 | Damage may terminate it; below Disable and comparable to confusion. Full 55–65 only for reliably protected sleep. |
| Guaranteed Critical Hit | 15 | 20 | One cast. Critical-triggered CT, AP and secondary payloads materially improve reliability; do not tax twice for same reliability. |
| Seal Debuffs | 65 | 70 | Blocks a broad category of future debuffs, often over several enemy actions; still below 80 full incoming stat immunity when breadth differs. |
| Additional ability target | 25 | 15–25 | A target slot does not guarantee another recipient. 25 for independent useful second target, 15 if conditional/limited; no extra coverage multiplier for the same expansion. |
| Fixed-capacity typed barrier | 25 | 25 | Retain only when pool is actually usable; price absorbed HP rather than nominal pool. |
| Complete damage negation barrier | 35 typed / 45 universal | 35 typed / 45 universal | Retain reference for meaningful event; cap by damage prevented. Cannot value weak individual hits as full attacks. |
| Ordinary / severe ailment infliction rate | 10 / 15 per +25 pp | 0.25 × successful package value per +25 effective pp | Incremental expected value. Example Stop 20 vs Poison 5; verify final application probability and avoid applying twice. |
| Buff / debuff duration extension | 8 / turn | 8 narrow historical; broad marginal payload × duration delta | Eight points across the entire kit was underpriced; individual effect extension uses Δ duration factor, broad extension sums affected distinct effects. |
| Damage scaling by buffs/debuffs; high HP; ramp | 15–25 categorical | 10 per +20 realized modifier points; apply opportunity/uptime; preserve Yerma 22 | Unbounded or large multipliers cannot share fixed price with modest rider. Evaluate realized curve and cap; do not double-charge base damage. |
| Damage Limit | 5–15 / 5000 | 0–15 / 5000 realized; beyond reference scale marginal damage | No value if never cap-constrained; avoid awarding 5 for zero gain. Scope and target hit allocation matter. |
| Additional attacks / triggers | 40 / 45; 10–20 trigger add-ons | 40 / 45 total reference including damage; non-damage payload only; legacy distinct skill trigger retained | A wrapper plus payload plus full attack price double-counts damage. Price actual action benefit and incremental riders separately. |
| TP consumption reduction | 6 / 25% | 6 / 25% where actual TP saving; no inferred raw type | Retain nominal cost, but absence of independent type in archive must not be confused with support for TP discount. |
| Multi-recipient Quicken / Courage / Reraise / severe denial | 1.65 / 2.25 defaults | 1 per independently decisive recipient | Prevent systematic underpricing of independent extra turns and survival procs. |
| Single-layer piercing + matching reduction | 25% automatic if material | 0% default; 10–25 only measured reinforcing | Can substitute rather than multiply; assess marginal defensive reduction before tax. |
| ATK / MAG + ordinary attack modifier | 10% | 0% ordinary base attack; 10% only independently demonstrated exceptional interaction | Ordinary ATK × modifier is inherent damage formula, not luxury synergy. |
| Courage + Reraise | 40% | 40% if both independently force extra actions | Retain 147 package benchmark; lower realized incremental premium when common single counter reliably removes both. |
| Remove All Buffs | 55 | 55 historical | No change; bundle scope must be verified; do not add named dispels already covered. |
| Nullify stat debuffs | 80 | 80 historical | Maintain Haste + stat immunity anchor 150 exactly. |
| Permanent physical mitigation piercing +15 | 12 | 12 historical | Do not apply generic duration multiplier again. |
| Yerma cast-only Unit Attack Res piercing +50 | 18 | 18 historical | Do not use generic cast discount again. |

## 20.1 Normalization and comparable scenarios

- Ordinary stats: flat ATK/MAG/DEX/Luck/HP/AP/TP must be converted to the correct reference base. Do not apply a percentage price to a raw flat integer. Use each unit’s applicable base and assembled scenario separately.
- Damage scaling: ordinary +20 modifier points costs 10 at the reference. Example +60 realized modifier points costs 30, rather than a flat 20 merely because the condition is debuff count. Compare maximum, ordinary and disrupted scenarios; do not assume Zack-style scaling is multiplicative without tests.
- Damage cap: compute incremental realized damage = min(uncapped damage, new cap) − min(uncapped damage, old cap). If old cap never binds, realized contribution is zero; reserve the ceiling in a separate optimized-build scenario.
- Status infliction rate: use incremental final probability × successful package including already attached payload. Example Poison20 × .25 = 5, Stop80 × .25 = 20. Compare repeated attempts separately; do not multiply a condition probability twice.
- Durations: from 3 to 4 turns use +0.20 of affected nominal payload. A 120-point package costs +24, not a flat +8, except historical narrow anchors. If broad passive extends multiple relevant actions, sum independent marginal uptime and apply observed overlap.
- Multi-recipient: team Haste40 × 2.25 = 90 before tax; three independently meaningful Quicken activations cost 225 rather than 168.75. If one recipient cannot benefit, exclude them in the realized scenario.
- Free action: attach delivery multiplier only to newly delivered effects; existing anchors include their historical context. A follow-up 40 reference includes ordinary damage, not 40 plus the same damage again. If the extra action has non-damage payload, price the unique payload once.
- Cast-only stats use 0.60 only if the baseline does not already encode cast-only delivery. The same rule applies to permanent anchors, e.g. Yerma's 12 points for permanent 15 Physical Dmg Reduction Piercing Rate.
- Penetration and reduction: test actual layer after both effects before assigning reinforcing tax. An ordinary damage formula is not itself a luxury interaction.

## 20.2 Stress tests (analytical examples, not playtests)

| Scenario | R3 ledger |
|---|---|
| Haste + stat-debuff nullification | (40 + 80) × 1.25 = 150, approved anchor |
| Courage + Reraise | (45 + 60) × 1.40 = 147; incremental versus Courage = 102 |
| One-turn Stun | 45 (already one-turn reference, no second 0.60 multiplier) |
| +25 percentage points effective Stop chance | 80 × .25 = 20 |
| +25 percentage points effective Poison chance | 20 × .25 = 5 |
| Remove All Buffs bundle with amplification removal | 55, not 55 + 15 + 15 unless genuinely separate scope |
| Five-slot Remove All Debuffs seal | 45 once, +15 only if separate nullification scope confirmed |
| 3-to-4 turn extension, 120-point payload | 24 incremental (no extra 8) |
| +30 flat ATK on a 300 applicable reference ATK | 12 × 30 / 90 = 4, before delivery |
| +5000 cap, attack never reaches previous cap | zero realized; retain optimized-ceiling scenario |

# 21. QA, IMPLEMENTATION AND REMAINING TESTS

For every entry maintain source version, exact raw record, effect family, direction, magnitude basis, recipient, timing, duration, probability, trigger and child path. The accompanying raw inventory contains all unique Buff slots; the edges file enumerates every literal SK_/SKE_/BUFF_ reference in Skill, Buff, SkillExc, and BuffCustomCondition, including nested `iname`. This is not an exhaustive engine schema: numeric selectors, implicit lookups, game-code event ordering, and conditional runtime execution are not resolved by the supplied data. Native skill fields and strength signatures are indexed separately rather than conflated with Buff numeric type IDs. All 590 exception records are preserved, including unreferenced ones.

Required runtime tests: 108 status identity and 134 tagged operation; 123 weapon rider trigger, target and probability; quest-only 262/317/318 sentinels; 22/2, 42/2, 347/2 and 327/2 bases/stacking; proportional 50/51 against negative/zero/positive defenses; 364/365 calc31 versus32; separate named removal/cleanse component tests for 539–546 and 568–572; 32767 cap override; raw turn/rate/continues; multi-hit versus action-trigger order; status-dependent expiration; AI accessible targets; follow-up chains and recursion. Use project server execution or a verified engine enum, not guesses.

# 22. ARTIFACTS AND RELEASE GATE

- `MA3_R3_Effect_Trace_Register.csv`: 404 pairs with R2 and R3 rules, example and evidence, raw slot counts, and omitted counts.
- `MA3_R3_Raw_Effect_Inventory.csv`: 36,233 unique ID/slot pairs including omitted rows, raw records and incoming paths.
- `MA3_R3_Reference_Edges.csv`: literal reference occurrence audit.
- `MA3_R3_Source_Link_Audit.csv`: archive Links/Sources target IDs and additional older source-table battle references.
- `MA3_R3_Conditional_Exception_Register.csv`: all 590 raw exception records and incoming references.
- `MA3_R3_Native_Effect_Census.csv`: native Skill/SkillExc fields and strength signatures, example source records.
- `MA3_R3_Archive_Version_Differences.csv`: record-level version discrepancies.
- `MA3_R3_Price_Changes.csv`: explicit proposals and retained anchor decisions.
- `MA3_R3_Schedule_Review.csv`: prior schedule row inventory and disposition; unchanged entries remain proposed, not tested.

Release status: structural coverage complete for specified tables; semantic identity and exact engine calculations are not exhaustive; no runtime or PvP telemetry was supplied. This document is a proposed MA3 pricing standard. No server changes, new bracket budgets, or empirical balance validation are claimed.

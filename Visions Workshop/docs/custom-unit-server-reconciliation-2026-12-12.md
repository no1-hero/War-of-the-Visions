# Custom-unit update reconciliation: Dec. 12, 2026

**Status: build reported by Orphen, not live verified.** Target window:
Dec. 12 at 3 a.m. Eastern / 2 a.m. Central / 08:00 UTC. Compare the
consolidated final proposal against the first post-update server archive or
official implementation list supplied by the owner. The Dec. 11 archive
remains the live-data baseline in Workshop until newer evidence is verified.
Preserve the design proposal and report the as-built result separately.

| Explicitly reported difference | Trace and scope | Verify before changing runtime data |
|---|---|---|
| Adam · Quadra-Shock Wave Lv. 20: proposed conditional 220% not built | Base J25 board panel 271 → `SK_NIER_P_ADAM_5`. Test base, Reincarnation-only, MA3-only, and both. The available archive has 200% and no conditional +20. Do not create branch IDs or edit `BUFF_LW_EC_MNK_A_01` or `BUFF_LW_EC_MNK_A_01_S` globally: Eve and the Monk variants share them. | Read the shipped branch IDs and modifier with pre-existing Unit Attack Res Down, without it, and when this attack itself applies the reduction. Audit AGI and penetration separately; the omission report does not settle them. |
| Leblanc · Not-So-Mighty Guard Lv. 20: Protect goes to one other ally, not two | Starting board panel 2 → `SK_FFX2_P_LBLN_1`. Archive Protect shares `BUFF_FFX2_LBLN_M_01_1` with Shell and distance reduction; four-turn Regen is in `BUFF_FFX2_LBLN_M_01_2`. Both buffs also feed `SK_FFX2_LBLN_M_01` and `SK_FFX2_LBLN_M_01_MU`. Do not rewrite the shared target scope or make the self riders apply to the ally. | Confirm shipped selection, range, height, and solo-cast behavior. Compare duration, rate, self rider recipients, and cost/uses with the baseline. A single recipient in the build report does not prove any of those other fields. |

Once verified, trace from the recipient’s board through the resolved action
and linked effects first, then reconcile the Unit Browser, Formation, Damage
Calculator, Map Browser, and handoff from those scoped records. Test original
and upgraded branches plus negative controls (Eve, Monk, and both shared
Leblanc source records). Re-run roster coverage if any Map Browser behavior
changes. No changes to gameplay, publication, or tournament eligibility
are authorized by the build report itself.

Only the two named differences are identified. The complete server list is
pending; do not promote the remaining rows (including needs-confirmation,
QA, WBEL, or optional work). The two named rows were labeled «Design
proposal» in the CSV, so neither the row labels nor the summary justify a bulk
status conversion.

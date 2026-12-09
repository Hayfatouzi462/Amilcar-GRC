# Navigation information architecture

| Group | Destinations |
|---|---|
| Overview | Dashboard |
| Governance & Compliance | Cybersecurity Controls, including frameworks and SoA, and the existing RPA, TIA and PIA modules |
| Risk | Risk Management |
| Operations | Tasks, feature-gated Assets and permission-gated learning |
| Amilcar Extensions | Puzzle, scoped to the current team |
| Resources | Existing REST API docs, upstream documentation, knowledge base, feedback and support |
| Administration | Settings. Existing team tabs continue to provide settings, members, billing, audit logs, SSO, directory sync, webhooks and API keys subject to upstream gates. |
| Footer | About / Open Source and existing copyright attribution |

The same navigation component renders in the desktop sidebar and the mobile drawer. Role and asset access conditions were carried over from existing menu items. The active link advertises its state through aria-current. Frameworks remain inside Cybersecurity Controls. Administration links remain within the existing settings tabs, avoiding duplicate destinations.

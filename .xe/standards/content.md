# Content standard

Agents apply these rules to every word a person or agent reads: UI, CLI, MCP, and API. Requirements are in `design-content`. This file holds the terms and shared strings.

## Voice

> - @req FR:design-content/voice.traits
> - @req FR:design-content/voice.person
> - @req FR:design-content/voice.banned
> - @req FR:design-content/voice.ai

- Write clear, direct, calm, capable, and playful text. Light wit is welcome in success, empty, waiting, and AI text
- Never joke in errors, warnings, or destructive actions
- Address the reader as "you". Name the product "Genesis", never "we"
- Never use "please", "oops", "awesome", "amazing", "simply", or "just"
- Use "sorry" only when data is lost. Use no exclamation marks
- Set in-progress AI status as verb and object: "Reading 3 files". "Thinking" may stand alone. Never write "I"

## Tone

> - @req FR:design-content/voice.tone
> - @req FR:design-content/voice.interface

- Success: Confirm the result in one short sentence
- Error: Say what happened and the next step
- Warning: State the risk and the choice
- Destructive action: Name what is lost
- Empty state: Say what belongs here and how to start
- Waiting: Say what is in progress
- AI work: Say what the agent does, in present tense
- UI: Brief. CLI: Terse, with no decoration. MCP: Complete and unambiguous for an agent. API: Factual and stable

## Inclusive language

> - @req FR:design-content/inclusive.terms
> - @req FR:design-content/inclusive.people
> - @req FR:design-content/inclusive.gender

- Use no gendered terms for roles: "chair", not "chairman". Use "they" or the role name for an unknown person
- Name the person before a condition by default: "person who uses a screen reader". Follow a group's known preference, such as "Deaf person"
- Use no ableist words: "blind spot", "crippled", "sanity check", "crazy", "lame", "dumb", "insane"
- Use no violent verbs for actions
- Mention gender, age, ability, or culture only when the task needs it

## Plain language

> - @req FR:design-content/plain.sentence
> - @req FR:design-content/plain.voice
> - @req FR:design-content/plain.words
> - @req FR:design-content/plain.case

- Write 20 words or fewer per sentence and 3 sentences or fewer per paragraph
- Use active voice and present tense. Use no contractions
- Use one word for one meaning in every interface. Use the term list below
- Use no idioms, metaphors, slang, Latin abbreviations, or phrasal verbs with two meanings
- Aim for grade 8 or lower
- Use sentence case. Capitalize the first word after a colon. Keep the case of a code name, id, or value
- Write labels as a verb, or a verb and a noun, of three words or fewer
- Name the target in link text. Write alt text of 125 characters or fewer, with no "image of"
- Write numbers as numerals. Use one punctuation style in lists
- Write dates in the locale format in UI and ISO 8601 in machine output
- Spell out an acronym on first use, except URL, API, PDF, and AI
- Name ids in lowercase kebab-case and products in Title Case

## Messages

> - @req FR:design-content/message.message
> - @req FR:design-content/message.next
> - @req FR:design-content/message.same

- Write one sentence of 20 words or fewer that says what happened
- Add one imperative next step to every error and warning
- Never show secrets, stack traces, or personal data. Never blame the reader
- Show the same message and next step in every interface. Tone changes presentation only

## Translation

> - @req FR:design-content/translate.plural
> - @req FR:design-content/translate.whole
> - @req FR:design-content/translate.expansion

- Keep strings outside code. Use named parameters
- Name string keys `{area}.{name}` in lowercase kebab-case. Give each string a note on where it appears and what each parameter means
- Write a plural or a choice as one string, for example `{count, plural, one {# file} other {# files}}`
- Write whole sentences. Leave room to grow: 100% for 20 characters or fewer, 40% for longer strings

## Terms

> - @req FR:design-content/terms.use
> - @req FR:design-content/terms.add

| Use                  | Avoid                      | Note                                        |
| -------------------- | -------------------------- | ------------------------------------------- |
| sign in, sign out    | log in, login, log out     |                                             |
| delete               | erase                      | Delete erases data                          |
| remove               | detach, unlink             | Remove detaches and keeps the data          |
| cancel               | exit                       | Cancel stops before done                    |
| close                | dismiss                    | Close hides a window                        |
| select               | choose, pick               |                                             |
| turn on, turn off    | enable, disable, toggle    | "Disabled" is allowed as a state name       |
| set up               | setup                      | "Set up" is the verb; "setup" is the noun   |
| run                  | execute, launch            |                                             |
| stop                 | kill, abort, terminate     |                                             |
| setting              | preference, option, config | In UI                                       |
| allowlist, blocklist | whitelist, blacklist       |                                             |
| primary, replica     | master, slave              |                                             |
| main branch          | master branch              |                                             |
| placeholder          | dummy                      |                                             |
| agent                | bot, assistant             |                                             |
| approve, deny        |                            | For agent requests                          |
| tool                 |                            | An action that an agent calls               |
| theme                |                            | A file of value overrides                   |
| preset               |                            | A theme that Genesis ships                  |
| mode                 |                            | Light, dark, or contrast                    |
| violet preset        |                            | The example preset with a violet brand ramp |
| Xe                   |                            | The default preset that Genesis ships       |
| value                | token                      | One named design value                      |
| foundations          | tokens                     | The full set of design values               |
| next step            | mitigation, fix, solution  | What to do after an error                   |
| error, warning       | failure, problem, oops     |                                             |
| save, saved          | submit, commit             | In UI; "submit" is allowed in code          |
| retry                | try again                  |                                             |
| learn more           | click here                 | See link text rule                          |
| email                | e-mail                     | No hyphen                                   |
| app                  |                            | Installed software only                     |
| product              |                            | A Genesis-based offering                    |

## Shared strings

> - @req FR:design-content/strings.set
> - @req FR:design-content/strings.keys
> - @req FR:design-content/strings.external

- Actions: Save, Cancel, Delete, Remove, Close, Back, Next, Done, Retry, Undo, Show details, Hide details, Copy, Search, Filter, Sort, Settings, Help, Sign in, Sign out, Learn more, Approve, Deny, Stop
- Status: Loading, Saving, Saved, Updated, Copied, Offline
- AI status: Thinking, Writing {item}, Running {tool}, Waiting for your approval, Done, Stopped

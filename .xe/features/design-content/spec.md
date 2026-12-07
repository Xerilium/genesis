---
id: design-content
title: Design Content
description: Voice, plain-language rules, terms, message wording, and shared strings for every interface
dependencies:
  - design-system
---

<!-- markdownlint-disable single-title -->

# Feature: Design Content

## Purpose

Give every interface one voice and one set of terms, so a person or an agent meets the same product in the UI, the CLI, MCP, and the API. English is the source language. The rules live in `.xe/standards/content.md`, which agents apply. Ends at standards; product copy and long-form docs belong to products.

## Scenarios

### FR:standard: Content standard

Product Engineer needs one content standard so that every agent applies the same rules.

- **FR:standard.@markdown** (P1): Interface: `.xe/standards/content.md`, the content rules, terms, and shared strings for agents to apply
- **FR:standard.form** (P2): Standard MUST use short sentences and Simplified Technical English
- **FR:standard.source** (P1): Standard MUST hold the one copy of the terms and shared strings

### FR:voice: Voice and tone

Product Designer needs one voice with rules for tone so that every message sounds like one product.

- **FR:voice.traits** (P1): Content MUST write in five traits: Clear, direct, calm, capable, and playful
  - **FR:voice.traits.clear** (P1): Content MUST use plain words and one idea per sentence
  - **FR:voice.traits.direct** (P1): Content MUST say what happens and what to do
  - **FR:voice.traits.calm** (P1): Content MUST NOT use alarm words, capital letters for emphasis, or exclamation marks
  - **FR:voice.traits.capable** (P1): Content MUST state facts and say "unknown" when a fact is unknown
- **FR:voice.playful** (P2): Content MAY use light wit in success, empty-state, waiting, and AI-work text
  - **FR:voice.playful.default** (P2): Content MUST write plain text when no wit fits
  - **FR:voice.playful.clarity** (P2): Wit MUST NOT hide the result or the next step
  - **FR:voice.playful.plain** (P2): Wit MUST follow every plain-language rule
- **FR:voice.tone** (P1): Content MUST set tone by situation
  - **FR:voice.tone.success** (P1): Success text MUST confirm the result in one short sentence
  - **FR:voice.tone.error** (P1): Error text MUST say what happened and the next step
  - **FR:voice.tone.warning** (P1): Warning text MUST state the risk and the choice
  - **FR:voice.tone.destructive** (P1): Destructive-action text MUST name what is lost
  - **FR:voice.tone.empty** (P2): Empty-state text MUST say what belongs here and how to start
  - **FR:voice.tone.waiting** (P2): Waiting text MUST say what is in progress
  - **FR:voice.tone.ai** (P2): AI-work text MUST say what the agent does, in present tense
- **FR:voice.interface** (P2): Content MUST set tone by interface
  - **FR:voice.interface.ui** (P2): UI text MUST be brief
  - **FR:voice.interface.cli** (P2): CLI text MUST be terse and carry no decoration
  - **FR:voice.interface.mcp** (P2): MCP text MUST be complete and unambiguous, written for an agent
  - **FR:voice.interface.api** (P2): API text MUST be factual and stable
- **FR:voice.person** (P2): Content MUST address the reader as "you"
  - **FR:voice.person.product** (P2): Content MUST name the product "Genesis" or by its own name, never "we"
- **FR:voice.banned** (P2): Content MUST NOT use these in messages
  - **FR:voice.banned.humor** (P2): Content MUST NOT use humor in error, warning, or destructive-action text
  - **FR:voice.banned.words** (P2): Content MUST NOT use "please", "oops", "awesome", "amazing", "simply", or "just"
  - **FR:voice.banned.sorry** (P2): Content MUST NOT use "sorry" unless the product lost data
- **FR:voice.ai** (P2): Content MUST state AI status as a verb and an object, for example "Reading 3 files"
  - **FR:voice.ai.thinking** (P2): Content MAY use a bare verb for Thinking
    - **FR:voice.ai.thinking.default** (P2): Content MUST use a verb and an object for every in-progress AI status other than Thinking
  - **FR:voice.ai.person** (P2): Content MUST NOT make the product speak as "I"

### FR:plain: Plain language

Product Designer needs plain-language rules so that every reader, in any language, understands at first read.

- **FR:plain.sentence** (P1): Content MUST write sentences of 20 words or fewer
- **FR:plain.paragraph** (P2): Content MUST write UI paragraphs of three sentences or fewer
- **FR:plain.voice** (P1): Content MUST use active voice and present tense
- **FR:plain.words** (P1): Content MUST use one word for one meaning in every interface, from the terms list
- **FR:plain.idiom** (P2): Content MUST NOT use idioms, metaphors, slang, Latin abbreviations, or phrasal verbs with two meanings
- **FR:plain.contractions** (P3): Content MUST NOT use contractions
- **FR:plain.level** (P3): Content MUST score grade 8 or lower on the Flesch-Kincaid grade level unless the product sets a lower grade
- **FR:plain.case** (P1): Content MUST use sentence case
  - **FR:plain.case.colon** (P1): Content MUST capitalize the first word after a colon
    - **FR:plain.case.colon.literal** (P1): Content MUST keep the case of a code name, id, or value after a colon
- **FR:plain.labels** (P2): Content MUST write an action label as a verb, or a verb and a noun, of three words or fewer
- **FR:plain.links** (P2): Content MUST write link text that names its target
  - **FR:plain.links.more** (P2): Content MAY use "Learn more" only when an accessible name adds the topic
    - **FR:plain.links.more.default** (P2): Content MUST name the topic in the link text when no accessible name adds it
- **FR:plain.alt** (P2): Content MUST write alt text that states the purpose of the image
  - **FR:plain.alt.length** (P2): Alt text MUST use 125 characters or fewer
  - **FR:plain.alt.prefix** (P2): Alt text MUST NOT start with "image of"
- **FR:plain.format** (P3): Content MUST format numbers, lists, and dates one way
  - **FR:plain.format.numbers** (P3): Content MUST write numbers as numerals
  - **FR:plain.format.lists** (P3): Content MUST use one punctuation style in lists
  - **FR:plain.format.dates** (P3): Content MUST write dates in the locale format in UI and ISO 8601 in machine output
- **FR:plain.source** (P2): Content MUST use English as the source language

### FR:inclusive: Inclusive language

Product Designer needs inclusive-language rules so that no reader feels excluded.

- **FR:inclusive.terms** (P1): Content MUST use the neutral term from the terms list in place of each non-inclusive term
- **FR:inclusive.people** (P1): Content MUST describe people without gender, age, ability, or culture unless it matters to the task
- **FR:inclusive.ability** (P2): Content MUST NOT use ableist words such as "blind spot", "crippled", "sanity check", "crazy", "lame", "dumb", or "insane"
- **FR:inclusive.violence** (P2): Content MUST NOT use violent verbs for actions: Use "stop", not "kill" or "abort"
- **FR:inclusive.pronoun** (P2): Content MUST use "they" or the role name for an unknown person
- **FR:inclusive.gender** (P1): Content MUST NOT use gendered terms for roles or groups: Use "chair", not "chairman", and "workforce", not "manpower"
- **FR:inclusive.person-first** (P2): Content MUST name the person first by default: "person who uses a screen reader"
  - **FR:inclusive.person-first.preference** (P2): Content MUST follow a group's known preference, such as identity-first "Deaf person"

### FR:terms: Terms and naming

Product Engineer needs one list of terms so that every interface uses the same word for the same thing.

- **FR:terms.use** (P1): Content MUST use the listed term in place of each avoided term
- **FR:terms.add** (P3): Content MUST add a term to the list before any interface uses it
- **FR:terms.names** (P2): Content MUST name things in lowercase kebab-case ids and Title Case product names
- **FR:terms.acronyms** (P3): Content MUST spell out an acronym on first use
  - **FR:terms.acronyms.common** (P3): Content MAY skip this for common acronyms: URL, API, PDF, and AI
    - **FR:terms.acronyms.common.default** (P3): Content MUST spell out every acronym that the list does not mark as common

### FR:message: Message wording

Product Engineer needs one set of wording rules so that errors and notices read the same in every interface. The message model (code, severity, text) belongs to `error-registry`.

- **FR:message.message** (P1): Content MUST write the message as one sentence of 20 words or fewer that says what happened
- **FR:message.next** (P1): Content MUST write a next step for every error and warning
  - **FR:message.next.form** (P1): Next step MUST be one imperative sentence
  - **FR:message.next.length** (P1): Next step MUST use 20 words or fewer
  - **FR:message.next.action** (P1): Next step MUST say what to do next
- **FR:message.safe** (P1): Content MUST NOT expose secrets, stack traces, or personal data in a message
- **FR:message.blame** (P2): Content MUST NOT blame the reader
- **FR:message.params** (P2): Content MUST pass values as named parameters and never join strings
- **FR:message.same** (P1): Content MUST show the same message and next step in every interface
  - **FR:message.same.tone** (P2): Interface tone MUST change presentation only, never the message text

### FR:strings: Shared strings

Product Engineer needs shared strings so that common actions read the same in every product.

- **FR:strings.set** (P2): Content MUST define shared strings for actions, status, and AI states
  - **FR:strings.set.actions** (P2): Content MUST define these action strings
    - Save, Cancel, Delete, Remove, Close, Back, Next, Done, Retry, Undo, Show details, Hide details, Copy, Search, Filter, Sort, Settings, Help, Sign in, Sign out, Learn more, Approve, Deny, Stop
  - **FR:strings.set.status** (P2): Content MUST define these status strings: Loading, Saving, Saved, Updated, Copied, Offline
  - **FR:strings.set.ai** (P2): Content MUST define these AI status strings: Thinking, Writing {item}, Running {tool}, Waiting for your approval, Done, Stopped
- **FR:strings.keys** (P2): Content MUST name string keys `{area}.{name}` in lowercase kebab-case
- **FR:strings.context** (P2): Content MUST give each string a note on where it appears and what each parameter means
- **FR:strings.external** (P1): Content MUST keep every string outside code and images

### FR:translate: Translatability

Product Designer needs strings that translate well so that every language gets the same quality.

- **FR:translate.plural** (P1): Content MUST write a plural or a choice as one string with named forms, for example `{count, plural, one {# file} other {# files}}`
- **FR:translate.whole** (P1): Content MUST write whole sentences
  - **FR:translate.whole.fragments** (P1): Content MUST NOT build a sentence from fragments
- **FR:translate.expansion** (P2): Content MUST leave room to grow 100% for strings of 20 characters or fewer, and 40% for longer strings
- **FR:translate.format** (P2): Content MUST format dates, numbers, and currency by locale, never by string
- **FR:translate.abbreviation** (P3): Content MUST NOT use abbreviations that do not translate, such as "e.g." or "approx."
- **FR:translate.neutral** (P3): Content MUST write gender-neutral text
  - **FR:translate.neutral.form** (P3): Strings MUST NOT need a gender form

### Non-functional Requirements

- **NFR:content.length** (P2): Tests MUST fail on a message or next step over 20 words
- **NFR:content.terms** (P2): Tests MUST fail on an avoided term in a shared string or example
- **NFR:content.case** (P2): Tests MUST fail on a lowercase first word after a colon in prose

## Data Model

None

## Architecture Constraints

- Decision: One standard file. Agents read one place for rules, terms, and strings.
- Decision: Draw the voice from the Microsoft Writing Style Guide. Keep sentence case, second person, active voice, and action labels. Drop contractions, because they translate poorly.
- Decision: Five traits, not a list of adjectives. Five are memorable and testable.
- Decision: Playful, within limits. Wit works in low-stakes text and fails in errors, so it is barred there.
- Decision: No contractions. They translate poorly and add parse cost for non-native readers.
- Decision: One wording set for every interface. A CLI line, an MCP error, and an API error carry the same message and next step.
- Decision: Wording lives here and the message model lives in `error-registry`. A design spec holds no runtime model.

## External Dependencies

None

---
name: "wordlist-learning"
description: "Integrates wordlist into learning system with structured workflows. Invoke when user wants to process wordlist data or build learning features."
---

# Wordlist Learning Skill

This skill integrates the wordlist data from `doc/wordlist.md` into the learning system framework, following the existing workflows and reference HTML structure.

## When to Use

- When processing wordlist data for learning system integration
- When building vocabulary learning features based on the wordlist
- When creating structured learning workflows for English vocabulary

## Wordlist Data Structure

The wordlist contains structured vocabulary data with:

- Grade level and unit information
- English words with phonetic pronunciation
- Chinese meanings and part of speech
- Phonics breakdown and mnemonic associations
- Visual/symbolic memory aids

## Integration Workflow

1. **Data Extraction**: Parse the markdown table structure
2. **Structured Processing**: Convert to JSON format for learning system
3. **Learning Features**: Implement spaced repetition and memory techniques
4. **UI Integration**: Follow the reference HTML framework design

## Available Functions

- Parse wordlist markdown to structured data
- Generate learning sessions by grade/unit
- Implement memory techniques based on phonics and mnemonics
- Track learning progress and statistics
- Export to various learning formats

## Example Usage

```javascript
// Parse wordlist and create learning sessions
const wordlistData = parseWordlist("doc/wordlist.md");
const learningSession = createLearningSession(
  wordlistData,
  "七年级上",
  "Starter Unit 1",
);
```

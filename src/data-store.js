/**
 * Data Store Module
 * Handles loading from Markdown, saving to JSON, and CRUD operations for words
 */

const fs = require('fs').promises;
const path = require('path');
const { parseWordlist } = require('./wordlist-parser');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'words.json');
const MD_FILE = path.join(__dirname, '..', 'doc', 'wordlist.md');

class DataStore {
    constructor() {
        this.words = [];
    }

    async init() {
        try {
            await fs.mkdir(DATA_DIR, { recursive: true });
            
            try {
                // Try to load from JSON first
                const data = await fs.readFile(DATA_FILE, 'utf-8');
                this.words = JSON.parse(data);
                console.log(`✅ Loaded ${this.words.length} words from JSON database.`);
            } catch (e) {
                // If JSON doesn't exist, parse from Markdown and save
                console.log('⚠️ JSON database not found. Parsing from wordlist.md...');
                const mdContent = await fs.readFile(MD_FILE, 'utf-8');
                this.words = parseWordlist(mdContent);
                await this.save();
                console.log(`✅ Parsed and saved ${this.words.length} words to JSON database.`);
            }
        } catch (err) {
            console.error('❌ DataStore initialization error:', err);
            throw err;
        }
    }

    async save() {
        await fs.writeFile(DATA_FILE, JSON.stringify(this.words, null, 2), 'utf-8');
    }

    getAllWords() {
        return this.words;
    }

    getWord(wordStr) {
        return this.words.find(w => w.word === wordStr);
    }

    async addWord(wordObj) {
        // Basic validation
        if (!wordObj.word || !wordObj.grade || !wordObj.unit) {
            throw new Error('Missing required fields (word, grade, unit)');
        }
        
        const existingIndex = this.words.findIndex(w => w.word === wordObj.word);
        if (existingIndex !== -1) {
            throw new Error(`Word '${wordObj.word}' already exists`);
        }

        this.words.push(wordObj);
        await this.save();
        return wordObj;
    }

    async updateWord(wordStr, updates) {
        const index = this.words.findIndex(w => w.word === wordStr);
        if (index === -1) {
            throw new Error(`Word '${wordStr}' not found`);
        }
        
        // Don't allow changing the word string itself via update, or handle it carefully
        // For simplicity, we just merge properties
        this.words[index] = { ...this.words[index], ...updates };
        await this.save();
        return this.words[index];
    }

    async deleteWord(wordStr) {
        const initialLength = this.words.length;
        this.words = this.words.filter(w => w.word !== wordStr);
        
        if (this.words.length === initialLength) {
            throw new Error(`Word '${wordStr}' not found`);
        }
        
        await this.save();
        return true;
    }
}

module.exports = new DataStore();
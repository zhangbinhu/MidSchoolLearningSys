/**
 * Main Application Entry Point
 * Sets up Express API server, Data Store, and integrates Learning System
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const dataStore = require('./data-store');
const LearningSystem = require('./learning-system');

const LOCAL_ROOT_DICTIONARY = {
    port: { meaning: '携带', examples: ['airport', 'report', 'important'] },
    ject: { meaning: '投射', examples: ['subject', 'project', 'object'] },
    spect: { meaning: '看', examples: ['respect', 'expect', 'inspector'] },
    vis: { meaning: '看', examples: ['visit', 'television', 'advise'] },
    vid: { meaning: '看', examples: ['video', 'provide'] },
    tract: { meaning: '拉', examples: ['attract', 'tractor'] },
    form: { meaning: '形式', examples: ['uniform', 'information'] },
    act: { meaning: '做', examples: ['action', 'active', 'actor'] },
    cover: { meaning: '覆盖', examples: ['discover', 'recover'] },
    vent: { meaning: '来', examples: ['invent', 'prevent'] },
    duc: { meaning: '引导', examples: ['education', 'produce'] },
    press: { meaning: '压', examples: ['express', 'pressure'] },
    sign: { meaning: '标记', examples: ['design', 'signal'] },
    struct: { meaning: '建造', examples: ['instruction', 'construction'] },
    dict: { meaning: '说', examples: ['dictionary', 'predict'] },
    tele: { meaning: '远', examples: ['telephone', 'television'] }
};

const app = express();
app.use(cors());
app.use(express.json());

// Optional: Serve static files if needed
app.use(express.static(path.join(__dirname, '..', 'public')));

const learningSystem = new LearningSystem();

async function bootstrap() {
    try {
        console.log('🚀 Starting English Learning System API...');
        
        // Initialize Data Store (loads from JSON or parses Markdown)
        await dataStore.init();
        
        // Initialize Learning System with all words
        const allWords = dataStore.getAllWords();
        const initialized = await learningSystem.initialize(allWords);
        
        if (!initialized) {
            throw new Error('Failed to initialize learning system');
        }

        // ==========================================
        // REST API Routes
        // ==========================================

        // Get all words
        app.get('/api/words', (req, res) => {
            const { grade, unit } = req.query;
            let words = dataStore.getAllWords();
            
            if (grade) words = words.filter(w => w.grade === grade);
            if (unit) words = words.filter(w => w.unit === unit);
            
            res.json(words);
        });

        // Get a specific word
        app.get('/api/words/:word', (req, res) => {
            const wordObj = dataStore.getWord(req.params.word);
            if (!wordObj) return res.status(404).json({ error: 'Word not found' });
            res.json(wordObj);
        });

        // Add a new word
        app.post('/api/words', async (req, res) => {
            try {
                const newWord = await dataStore.addWord(req.body);
                // Re-initialize learning system to reflect new data
                await learningSystem.initialize(dataStore.getAllWords());
                res.status(201).json({ message: 'Word added successfully', data: newWord });
            } catch (e) {
                res.status(400).json({ error: e.message });
            }
        });

        // Update an existing word
        app.put('/api/words/:word', async (req, res) => {
            try {
                const updatedWord = await dataStore.updateWord(req.params.word, req.body);
                // Re-initialize learning system
                await learningSystem.initialize(dataStore.getAllWords());
                res.json({ message: 'Word updated successfully', data: updatedWord });
            } catch (e) {
                res.status(404).json({ error: e.message });
            }
        });

        // Delete a word
        app.delete('/api/words/:word', async (req, res) => {
            try {
                await dataStore.deleteWord(req.params.word);
                // Re-initialize learning system
                await learningSystem.initialize(dataStore.getAllWords());
                res.json({ message: 'Word deleted successfully' });
            } catch (e) {
                res.status(404).json({ error: e.message });
            }
        });

        // ==========================================
        // Learning System Specific Routes
        // ==========================================

        // Get all learning sessions
        app.get('/api/sessions', (req, res) => {
            const { grade } = req.query;
            const sessions = grade
                ? learningSystem.getSessionsByGrade(grade)
                : learningSystem.getAllSessions();
            res.json(sessions);
        });

        // Get root/word-family explanations from a professional-friendly local source
        app.get('/api/roots/:root', (req, res) => {
            const root = String(req.params.root || '').trim().toLowerCase();
            if (!root) {
                return res.status(400).json({ error: 'Root is required' });
            }

            const rootInfo = LOCAL_ROOT_DICTIONARY[root];
            if (!rootInfo) {
                return res.status(404).json({ error: 'Root not found' });
            }

            res.json({
                root,
                source: 'local-fallback',
                ...rootInfo
            });
        });

        // Get session by ID
        app.get('/api/sessions/:id', (req, res) => {
            const session = learningSystem.getSession(req.params.id);
            if (!session) return res.status(404).json({ error: 'Session not found' });
            res.json(session);
        });

        app.get('/api/sessions/:id/word/:index', (req, res) => {
            const word = learningSystem.getWordBySession(req.params.id, Number(req.params.index));
            if (!word) return res.status(404).json({ error: 'Word not found in session' });
            res.json(word);
        });

        // Get learning statistics
        app.get('/api/stats', (req, res) => {
            res.json({
                sessionStats: learningSystem.getSessionStats(),
                wordStats: learningSystem.getWordStats()
            });
        });

        const PORT = process.env.PORT || 3000;
        
        function startServer(port) {
            const server = app.listen(port, () => {
                console.log(`✅ API Server is running on http://localhost:${port}`);
                console.log(`   - Data endpoint: http://localhost:${port}/api/words`);
                console.log(`   - Sessions endpoint: http://localhost:${port}/api/sessions`);
            });

            server.on('error', (e) => {
                if (e.code === 'EADDRINUSE') {
                    console.log(`⚠️ Port ${port} is in use, trying ${port + 1}...`);
                    server.close();
                    startServer(port + 1);
                } else {
                    console.error('❌ Server startup error:', e.message);
                    process.exit(1);
                }
            });
        }
        
        startServer(PORT);

    } catch (error) {
        console.error('❌ Server startup error:', error.message);
        process.exit(1);
    }
}

// Start application
bootstrap();
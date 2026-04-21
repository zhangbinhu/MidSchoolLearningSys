/**
 * Learning System Core - Integrates wordlist with learning framework
 * Follows the reference HTML structure and workflows
 */

const { groupByGradeAndUnit, createLearningSession } = require('./wordlist-parser');

class LearningSystem {
    constructor() {
        this.sessions = new Map();
        this.userProgress = new Map();
        this.currentSession = null;
        this.stats = {
            totalWords: 0,
            masteredWords: 0,
            learningWords: 0,
            sessionsCompleted: 0,
            correctAnswers: 0,
            wrongAnswers: 0
        };
    }

    buildWordProfile(word) {
        const segments = (word.phonics || '')
            .split(/[-\s/]+/)
            .map(part => part.trim())
            .filter(Boolean);

        const suggestions = [word.word?.[0], word.word?.slice(0, 2), String(word.word?.length || '')]
            .filter(Boolean)
            .map(text => ({ text }));

        return {
            ...word,
            syllables: segments.length ? segments : [word.word],
            memoryTip: word.mnemonic || `把 ${word.word} 和它的中文意思「${word.meaning}」联系起来。`,
            reversePrompt: word.meaning,
            suggestions,
            examples: word.collocation ? word.collocation.split(/[;,；，]/).map(item => item.trim()).filter(Boolean) : []
        };
    }

    async initialize(words) {
        try {
            this.stats.totalWords = words.length;
            this.sessions.clear();
            this.userProgress.clear();

            const enrichedWords = words.map(word => this.buildWordProfile(word));
            const grouped = groupByGradeAndUnit(enrichedWords);

            for (const [grade, units] of Object.entries(grouped)) {
                for (const [unit, unitWords] of Object.entries(units)) {
                    const session = createLearningSession(unitWords, grade, unit);
                    this.sessions.set(session.id, session);
                }
            }

            console.log(`Learning system initialized with ${this.sessions.size} sessions`);
            return true;
        } catch (error) {
            console.error('Failed to initialize learning system:', error);
            return false;
        }
    }

    startSession(sessionId) {
        const session = this.sessions.get(sessionId);
        if (!session) {
            throw new Error(`Session ${sessionId} not found`);
        }
        
        this.currentSession = {
            ...session,
            currentWordIndex: 0,
            correctCount: 0,
            wrongCount: 0,
            startTime: new Date()
        };
        
        return this.getCurrentWord();
    }

    getCurrentWord() {
        if (!this.currentSession || this.currentSession.currentWordIndex >= this.currentSession.words.length) {
            return null;
        }
        
        const word = this.currentSession.words[this.currentSession.currentWordIndex];
        return {
            ...word,
            sessionProgress: {
                current: this.currentSession.currentWordIndex + 1,
                total: this.currentSession.words.length
            }
        };
    }

    submitAnswer(isCorrect) {
        if (!this.currentSession) {
            throw new Error('No active session');
        }
        
        const word = this.currentSession.words[this.currentSession.currentWordIndex];
        
        if (isCorrect) {
            this.currentSession.correctCount++;
            this.stats.correctAnswers++;
            this.updateWordProgress(word.word, 'mastered');
        } else {
            this.currentSession.wrongCount++;
            this.stats.wrongAnswers++;
            this.updateWordProgress(word.word, 'learning');
        }
        
        this.currentSession.currentWordIndex++;
        
        // Check if session completed
        if (this.currentSession.currentWordIndex >= this.currentSession.words.length) {
            this.completeSession();
            return { completed: true };
        }
        
        return { completed: false, nextWord: this.getCurrentWord() };
    }

    updateWordProgress(word, status) {
        if (!this.userProgress.has(word)) {
            this.userProgress.set(word, {
                status: 'new',
                reviewCount: 0,
                lastReviewed: null
            });
        }
        
        const progress = this.userProgress.get(word);
        progress.status = status;
        progress.reviewCount++;
        progress.lastReviewed = new Date();
        
        // Update global stats
        if (status === 'mastered') {
            this.stats.masteredWords++;
            if (progress.status !== 'mastered') {
                this.stats.learningWords = Math.max(0, this.stats.learningWords - 1);
            }
        } else if (status === 'learning') {
            this.stats.learningWords++;
        }
    }

    completeSession() {
        if (!this.currentSession) return;
        
        this.currentSession.endTime = new Date();
        this.currentSession.duration = this.currentSession.endTime - this.currentSession.startTime;
        
        this.stats.sessionsCompleted++;
        
        // Save session results
        const sessionResults = {
            ...this.currentSession,
            accuracy: this.currentSession.correctCount / this.currentSession.words.length
        };
        
        this.currentSession = null;
        return sessionResults;
    }

    getSessionStats() {
        const totalAttempts = this.stats.correctAnswers + this.stats.wrongAnswers;
        return {
            totalSessions: this.sessions.size,
            completedSessions: this.stats.sessionsCompleted,
            overallAccuracy: totalAttempts ? this.stats.correctAnswers / totalAttempts : 0
        };
    }

    getWordStats() {
        return { ...this.stats };
    }

    getSession(sessionId) {
        return this.sessions.get(sessionId) || null;
    }

    getAllSessions() {
        return Array.from(this.sessions.values());
    }

    getWordBySession(sessionId, wordIndex = 0) {
        const session = this.sessions.get(sessionId);
        if (!session || !session.words[wordIndex]) {
            return null;
        }
        return session.words[wordIndex];
    }

    getSessionsByGrade(grade) {
        const sessions = [];
        for (const [id, session] of this.sessions.entries()) {
            if (session.title.includes(grade)) {
                sessions.push({ id, ...session });
            }
        }
        return sessions;
    }

    exportProgress() {
        return {
            userProgress: Object.fromEntries(this.userProgress),
            statistics: this.stats,
            sessions: Array.from(this.sessions.values()),
            exportDate: new Date().toISOString()
        };
    }
}

module.exports = LearningSystem;
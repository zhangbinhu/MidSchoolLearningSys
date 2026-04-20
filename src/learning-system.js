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

    async initialize(words) {
        try {
            this.stats.totalWords = words.length;
            this.sessions.clear(); // Clear existing if re-initializing
            
            const grouped = groupByGradeAndUnit(words);
            
            // Create learning sessions for each grade and unit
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
        return {
            totalSessions: this.sessions.size,
            completedSessions: this.stats.sessionsCompleted,
            overallAccuracy: this.stats.correctAnswers / (this.stats.correctAnswers + this.stats.wrongAnswers) || 0
        };
    }

    getWordStats() {
        return { ...this.stats };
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
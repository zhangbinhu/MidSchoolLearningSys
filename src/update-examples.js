const fs = require('fs').promises;
const path = require('path');

const DATA_FILE = path.join(__dirname, '..', 'data', 'words.json');
const MD_FILE = path.join(__dirname, '..', 'doc', 'wordlist.md');

async function updateExamples() {
    try {
        console.log('Loading JSON data...');
        const data = await fs.readFile(DATA_FILE, 'utf-8');
        let words = JSON.parse(data);

        // Update 'unfair'
        const unfairIndex = words.findIndex(w => w.word === 'unfair');
        if (unfairIndex !== -1) {
            words[unfairIndex].example = "It's unfair to judge him without knowing the facts.";
            words[unfairIndex].translation = "不了解事实就评判他是不公平的。";
            words[unfairIndex].unit = "Unit 6"; // Example assignment
            console.log("Updated 'unfair'");
        }

        // Update 'fair'
        const fairIndex = words.findIndex(w => w.word === 'fair');
        if (fairIndex !== -1) {
            words[fairIndex].example = "It is fair to everyone.";
            words[fairIndex].translation = "这对每个人都是公平的。";
            words[fairIndex].unit = "Unit 6";
            console.log("Updated 'fair'");
        }

        // Save back to JSON
        await fs.writeFile(DATA_FILE, JSON.stringify(words, null, 2));
        console.log('JSON saved successfully!');

        // Note: For a complete solution, you would write a script that reads the PDFs
        // using a robust PDF parser (e.g., pdf2json or pdf-parse on a newer Node version)
        // and matches sentences to words.

    } catch (e) {
        console.error('Error updating examples:', e);
    }
}

updateExamples();
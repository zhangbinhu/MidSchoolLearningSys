const fs = require('fs');
const path = require('path');

const MD_FILE = path.join(__dirname, '..', 'doc', 'wordlist.md');

function updateMarkdown() {
    let content = fs.readFileSync(MD_FILE, 'utf-8');
    const lines = content.split('\n');
    
    for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes('| unfair |')) {
            // Current line: | 八年级下 |  | unfair | /ˌʌnˈfeə/ | adj. | 不公平的，有偏见的 | u-n-f-ai-r | 🧠 画面记：不公平的，有偏见的→unfair |
            // Let's replace it with a properly formatted line including the unit and example
            lines[i] = "| 八年级下 | Unit 6 | unfair | /ˌʌnˈfeə/ | adj. | 不公平的，有偏见的 | u-n-f-ai-r | 🧠 画面记：不公平的，有偏见的→unfair | It's unfair to judge him without knowing the facts. | 不了解事实就评判他是不公平的。 |";
        }
        else if (lines[i].includes('| fair |') && lines[i].includes('八年级下')) {
            lines[i] = "| 八年级下 | Unit 6 | fair | /feə/ | adj. | 公平的，公正的 | f-ai-r | 🧠 画面记：公平的，公正的→fair | It is fair to everyone. | 这对每个人都是公平的。 |";
        }
        // If there's any line that only has 8 columns (plus the two edges = 10 pipes), let's append the two empty columns so they match the new header.
        else if (lines[i].startsWith('|') && !lines[i].includes('例句')) {
            const pipes = (lines[i].match(/\|/g) || []).length;
            if (pipes === 9) { // 8 columns
                // Some lines might already have trailing spaces, just append "  |  |"
                lines[i] = lines[i] + "  |  |";
            }
        }
    }
    
    fs.writeFileSync(MD_FILE, lines.join('\n'));
    console.log("Markdown updated successfully with 'unfair' example and extended columns!");
}

updateMarkdown();
// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-app.js";
import { getDatabase, ref, get, set, child, query, orderByChild, limitToLast, onValue } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-database.js";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
    apiKey: "AIzaSyBQJeeGGiBvlsSpoM896Ue_aYbBc-ax0gk",
    authDomain: "countryscramblergame.firebaseapp.com",
    databaseURL: "https://countryscramblergame-default-rtdb.firebaseio.com",
    projectId: "countryscramblergame",
    storageBucket: "countryscramblergame.firebasestorage.app",
    messagingSenderId: "392145826225",
    appId: "1:392145826225:web:4306cbab53fc177c27cd90",
    measurementId: "G-KNFVMC4JYF"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

fetch('Dictionaries/countries.json')
    .then(res => res.json())
    .then(data => {
        saveDict(data);
    })
    .catch(err => console.error(err));

let dictionary;
const countries = 195;
let score = 0;
let word = "";
let guessed = true;
let highScore = 0;
let name = "default";

document.getElementById("submitName").addEventListener("click", scoreName);
document.getElementById("startButton").addEventListener("click", start);
document.getElementById("guessForm").addEventListener("submit", function(event) {
    event.preventDefault();
    onSubmit();
});
document.getElementById("playerNameInput").addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        scoreName();
    }
});

function start() {
    if (guessed == true) {
        guessed = false;

        document.getElementById("startButton").innerText = "New round";
        document.getElementById("guess").value = "";
        document.getElementById("guess").disabled = false;
        document.getElementById("submitButton").disabled = false;
        document.getElementById("correctAnswer").innerText = "";
        document.getElementById("correctAnswer").className = "answer-result";
        document.getElementById("guess").focus();

        playGame();
    }
}


function playGame() {
    console.log(highScore);
    word = getRandomWord(0, countries);
    word = word.toLowerCase();
    console.log(word);
    let scrambled = scrambleWord(word);

    document.getElementById("scrambledString").innerText = scrambled;

}

function getRandomWord(start, end) {
    const rand = randomNumber(start, end);
    return dictionary[rand];
}

function randomNumber(start, end) {
    return Math.floor(Math.random() * (end - start)) + start;
}

function scrambleWord(word) {
    let scrambled = "";

    for (let i = 0; i < word.length; i++) {
        let rand = randomNumber(0, scrambled.length);
        scrambled = scrambled.slice(0, rand) + word[i] + scrambled.slice(rand)
    }

    if (scrambled === word && word.length > 1) {
        scrambled = scrambled.slice(1) + scrambled[0];
    }

    return scrambled;
}

function onSubmit() {
    if (guessed == true) { return; }

    let guess = document.getElementById("guess").value.trim();
    guess = guess.toLowerCase();
    const result = document.getElementById("correctAnswer");
    if (guess === word) {
        score++
        result.innerText = "Correct — " + word;
        result.className = "answer-result correct";
        if (score > highScore) {
            highScore = score;
            set(ref(db, 'scores/' + name), { score: highScore });
            document.getElementById("highScore").innerText = highScore;
        }
    } else {
        if (score > highScore) {
            set(ref(db, 'scores/' + name), { score: score });
            highScore = score;
            document.getElementById("highScore").innerText = highScore;
        }
        score = 0;
        result.innerText = "Not quite — the answer was " + word;
        result.className = "answer-result incorrect";
    }

    guessed = true;

    document.getElementById("myScore").innerText = score;
    document.getElementById("guess").disabled = true;
    document.getElementById("submitButton").disabled = true;
    document.getElementById("startButton").innerText = "Next country";
    document.getElementById("startButton").focus();
}
function saveDict(data) {
    dictionary = data;
}

function scoreName() {
    const playerName = document.getElementById("playerNameInput").value;
    if (playerName) {
        document.getElementById("namePopup").style.display = "none";
        loadPlayerData(playerName);
        name = playerName;
    }
}

async function loadPlayerData(playerName) {
    const dbRef = ref(db);

    try {
        const snapshot = await get(child(dbRef, 'scores/' + playerName + '/score'));

        if (snapshot.exists()) {
            highScore = snapshot.val();
            document.getElementById("highScore").innerText = highScore;
            console.log(highScore);
        } else {
            await set(ref(db, 'scores/' + playerName), { score: 0 });
        }
    } catch (error) {
        console.error(error);
    }
}
const topScoresQuery = query(ref(db, "scores"), orderByChild("score"), limitToLast(10));
const leaderboard = document.getElementById("scoreTable");

onValue(topScoresQuery, function(snapshot) {
    const scores = snapshot.exists()
        ? Object.entries(snapshot.val())
            .map(function(entry) {
                return { player: entry[0], score: entry[1]?.score };
            })
            .filter(function(entry) {
                return typeof entry.score === "number" && Number.isFinite(entry.score);
            })
            .sort(function(a, b) {
                return b.score - a.score || a.player.localeCompare(b.player);
            })
        : [];

    leaderboard.replaceChildren();
    leaderboard.setAttribute("aria-busy", "false");

    if (scores.length === 0) {
        showLeaderboardMessage("No scores yet. Play a round to claim the top spot.");
        return;
    }

    scores.forEach(function(entry, index) {
        const row = document.createElement("li");
        const rank = document.createElement("span");
        const player = document.createElement("span");
        const points = document.createElement("strong");

        row.className = "leaderboard-row";
        if (entry.player === name) {
            row.classList.add("is-you");
        }

        rank.className = "leaderboard-rank";
        rank.textContent = String(index + 1).padStart(2, "0");
        player.className = "leaderboard-player";
        player.textContent = entry.player;
        points.className = "leaderboard-score";
        points.textContent = String(entry.score);

        row.append(rank, player, points);
        leaderboard.append(row);
    });
}, function(error) {
    console.error("Unable to load leaderboard:", error);
    leaderboard.setAttribute("aria-busy", "false");
    showLeaderboardMessage("Leaderboard is unavailable right now.");
});

function showLeaderboardMessage(message) {
    const row = document.createElement("li");
    row.className = "leaderboard-message";
    row.textContent = message;
    leaderboard.replaceChildren(row);
}

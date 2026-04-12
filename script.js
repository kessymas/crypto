// ---------- UTILS ----------
function cleanTextForCipher(str) {
    let normalized = str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    let upper = normalized.toUpperCase();
    let filtered = upper.replace(/[^A-Z]/g, '');
    return filtered;
}

function preparePlayfairText(str) {
    let cleaning = cleanTextForCipher(str);
    let replaced = cleaning.replace(/J/g, 'I');
    let result = '';
    for (let i = 0; i < replaced.length; i++) {
        result += replaced[i];
    }
    return result;
}

function buildPlayfairMatrix(key) {
    let keyStr = key.toUpperCase().replace(/[^A-Z]/g, '');
    keyStr = keyStr.replace(/J/g, 'I');
    let combined = keyStr + "ABCDEFGHIKLMNOPQRSTUVWXYZ";
    let seen = new Set();
    let matrix = [];
    for (let ch of combined) {
        if (!seen.has(ch) && ch !== 'J') {
            seen.add(ch);
            matrix.push(ch);
        }
    }
    if (matrix.length !== 25) console.warn("Matrice Playfair incomplète");
    let grid = [];
    for (let i = 0; i < 5; i++) {
        grid.push(matrix.slice(i * 5, i * 5 + 5));
    }
    return grid;
}

function findPosition(grid, ch) {
    for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
            if (grid[r][c] === ch) return [r, c];
        }
    }
    return [0, 0];
}

function playfairCrypt(text, key, isDecrypt) {
    if (!text) return "";
    let cleanP = preparePlayfairText(text);
    if (cleanP.length === 0) return "";

    let digrams = [];
    let i = 0;
    while (i < cleanP.length) {
        let a = cleanP[i];
        let b = (i + 1 < cleanP.length) ? cleanP[i + 1] : 'X';
        if (a === b && !isDecrypt) {
            digrams.push(a + 'X');
            i++;
        } else {
            digrams.push(a + b);
            i += 2;
        }
    }
    if (digrams.length && digrams[digrams.length - 1].length === 1) {
        digrams[digrams.length - 1] += 'X';
    }

    let matrix = buildPlayfairMatrix(key);
    let result = "";

    for (let pair of digrams) {
        let [r1, c1] = findPosition(matrix, pair[0]);
        let [r2, c2] = findPosition(matrix, pair[1]);
        
        if (r1 === r2) {
            if (isDecrypt) {
                result += matrix[r1][(c1 - 1 + 5) % 5] + matrix[r2][(c2 - 1 + 5) % 5];
            } else {
                result += matrix[r1][(c1 + 1) % 5] + matrix[r2][(c2 + 1) % 5];
            }
        } else if (c1 === c2) {
            if (isDecrypt) {
                result += matrix[(r1 - 1 + 5) % 5][c1] + matrix[(r2 - 1 + 5) % 5][c2];
            } else {
                result += matrix[(r1 + 1) % 5][c1] + matrix[(r2 + 1) % 5][c2];
            }
        } else {
            result += matrix[r1][c2] + matrix[r2][c1];
        }
    }
    return result;
}

function caesarCrypt(text, shiftNum, isDecrypt) {
    if (!text) return "";
    let cleaned = cleanTextForCipher(text);
    let result = "";
    let shift = isDecrypt ? -shiftNum : shiftNum;
    shift = ((shift % 26) + 26) % 26;
    for (let ch of cleaned) {
        let code = ch.charCodeAt(0) - 65;
        let shifted = (code + shift) % 26;
        result += String.fromCharCode(shifted + 65);
    }
    return result;
}

function vigenereCrypt(text, keyword, isDecrypt) {
    if (!text) return "";
    let cleaned = cleanTextForCipher(text);
    if (cleaned.length === 0) return "";
    let keyRaw = keyword.toUpperCase().replace(/[^A-Z]/g, '');
    if (keyRaw.length === 0) keyRaw = "A";
    
    let extendedKey = "";
    for (let i = 0; i < cleaned.length; i++) {
        extendedKey += keyRaw[i % keyRaw.length];
    }
    
    let result = "";
    for (let i = 0; i < cleaned.length; i++) {
        let p = cleaned.charCodeAt(i) - 65;
        let k = extendedKey.charCodeAt(i) - 65;
        let c;
        if (isDecrypt) {
            c = (p - k + 26) % 26;
        } else {
            c = (p + k) % 26;
        }
        result += String.fromCharCode(c + 65);
    }
    return result;
}

function autokeyCrypt(text, initKey, isDecrypt) {
    let cleaned = cleanTextForCipher(text);
    if (cleaned.length === 0) return "";
    let keySeed = initKey.toUpperCase().replace(/[^A-Z]/g, '');
    if (keySeed.length === 0) keySeed = "A";
    
    if (!isDecrypt) {
        let keystream = keySeed.split('');
        for (let i = 0; i < cleaned.length - keySeed.length; i++) {
            keystream.push(cleaned[i]);
        }
        let result = "";
        for (let i = 0; i < cleaned.length; i++) {
            let p = cleaned.charCodeAt(i) - 65;
            let k = keystream[i].charCodeAt(0) - 65;
            let c = (p + k) % 26;
            result += String.fromCharCode(c + 65);
        }
        return result;
    } else {
        let keystream = keySeed.split('');
        let result = "";
        let plaintext = "";
        for (let i = 0; i < cleaned.length; i++) {
            let c = cleaned.charCodeAt(i) - 65;
            let k = keystream[i].charCodeAt(0) - 65;
            let p = (c - k + 26) % 26;
            let plainChar = String.fromCharCode(p + 65);
            result += plainChar;
            plaintext += plainChar;
            if (keystream.length <= i + 1) {
                keystream.push(plainChar);
            }
        }
        return result;
    }
}

// Orchestrateur principal pour chiffrement
function encrypt() {
    processMessage(false);
}

// Orchestrateur principal pour déchiffrement
function decrypt() {
    processMessage(true);
}

function processMessage(isDecrypt) {
    let message = document.getElementById('message').value;
    let algo = document.getElementById('algo').value;
    let keyRaw = document.getElementById('key').value;
    let resultField = document.getElementById('result');
    
    if (!message.trim()) {
        resultField.value = "⚠️ Veuillez saisir un message à traiter.";
        return;
    }
    
    let output = "";
    try {
        switch(algo) {
            case 'cesar':
                let shift = parseInt(keyRaw, 10);
                if (isNaN(shift)) shift = 3;
                shift = ((shift % 26) + 26) % 26;
                output = caesarCrypt(message, shift, isDecrypt);
                break;
                
            case 'vigenere':
                if (!keyRaw.trim()) {
                    resultField.value = "❌ Pour Vigenère, fournissez une clé alphabétique.";
                    return;
                }
                output = vigenereCrypt(message, keyRaw, isDecrypt);
                break;
                
            case 'autokey':
                if (!keyRaw.trim()) {
                    resultField.value = "❌ Autokey nécessite une clé initiale (mot).";
                    return;
                }
                output = autokeyCrypt(message, keyRaw, isDecrypt);
                break;
                
            case 'playfair':
                if (!keyRaw.trim()) {
                    resultField.value = "❌ Playfair nécessite une clé (mot).";
                    return;
                }
                let prepared = preparePlayfairText(message);
                if (prepared.length === 0) {
                    resultField.value = "❌ Aucune lettre valide pour Playfair.";
                    return;
                }
                output = playfairCrypt(message, keyRaw, isDecrypt);
                break;
                
            default:
                output = "Algorithme non reconnu";
        }
        if (output === "") output = "(aucun résultat)";
        resultField.value = output;
    } catch(e) {
        console.error(e);
        resultField.value = "⚠️ Erreur lors du traitement. Vérifiez la clé.";
    }
}

function copyToClipboard() {
    let resultText = document.getElementById('result');
    if (!resultText.value.trim()) {
        alert("Rien à copier.");
        return;
    }
    resultText.select();
    document.execCommand('copy');
    let copyBtn = document.querySelector('.copy-btn');
    let originalText = copyBtn.innerHTML;
    copyBtn.innerHTML = '<i class="bi bi-check-lg"></i> Copié !';
    setTimeout(() => {
        copyBtn.innerHTML = originalText;
    }, 1500);
}

function updateHint() {
    let algo = document.getElementById('algo').value;
    let hintDiv = document.getElementById('algoHint');
    if (algo === 'cesar') {
        hintDiv.innerHTML = '<i class="bi bi-info-circle-fill"></i> César : décalage numérique (ex: 3, 7, 12)';
    } else if (algo === 'vigenere') {
        hintDiv.innerHTML = '<i class="bi bi-info-circle-fill"></i> Vigenère : mot-clé alphabétique (ex: CLE, SECRET)';
    } else if (algo === 'autokey') {
        hintDiv.innerHTML = '<i class="bi bi-info-circle-fill"></i> Autokey : clé initiale (ex: AUTOKEY) → texte clair complet';
    } else {
        hintDiv.innerHTML = '<i class="bi bi-info-circle-fill"></i> Playfair : mot-clé pour matrice 5x5 (J=I, supprimé doublons)';
    }
}

document.getElementById('algo').addEventListener('change', updateHint);
updateHint();

let msgTextarea = document.getElementById('message');
msgTextarea.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        encrypt();
    }
});

window.addEventListener('DOMContentLoaded', () => {
    let defaultMsg = "Bonjour, voici un message ultra confidentiel.\nEssayez les algorithmes classiques !";
    document.getElementById('message').value = defaultMsg;
    document.getElementById('key').value = "SKYBLUE";
    encrypt();
});
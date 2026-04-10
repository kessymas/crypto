// ---------- UTILS ----------
function cleanTextForCipher(str) {
    // Garder lettres A-Z, convertir en maj, supprimer accents basiques (éèê->E etc)
    let normalized = str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    let upper = normalized.toUpperCase();
    let filtered = upper.replace(/[^A-Z]/g, '');
    return filtered;
}

// pour playfair: on retire J et remplace par I, on nettoie
function preparePlayfairText(str) {
    let cleaned = cleanTextForCipher(str);
    let replaced = cleaned.replace(/J/g, 'I');
    // si après nettoyage longueur impaire, ajouter X
    let result = '';
    for(let i=0; i<replaced.length; i++) {
        result += replaced[i];
    }
    return result;
}

// générer grille Playfair (5x5)
function buildPlayfairMatrix(key) {
    let keyStr = key.toUpperCase().replace(/[^A-Z]/g, '');
    keyStr = keyStr.replace(/J/g, 'I');
    let combined = keyStr + "ABCDEFGHIKLMNOPQRSTUVWXYZ"; // I/J fusion
    let seen = new Set();
    let matrix = [];
    for(let ch of combined) {
        if(!seen.has(ch) && ch !== 'J') {
            seen.add(ch);
            matrix.push(ch);
        }
    }
    // s'assurer qu'on a 25 lettres
    if(matrix.length !== 25) console.warn("Playfair matrix incomplete");
    let grid = [];
    for(let i=0; i<5; i++) grid.push(matrix.slice(i*5, i*5+5));
    return grid;
}

function findPosition(grid, ch) {
    for(let r=0; r<5; r++) {
        for(let c=0; c<5; c++) {
            if(grid[r][c] === ch) return [r,c];
        }
    }
    return [0,0];
}

function playfairEncrypt(plain, key) {
    if(!plain) return "";
    let cleanP = preparePlayfairText(plain);
    if(cleanP.length === 0) return "";
    // former digrammes
    let digrams = [];
    let i=0;
    while(i < cleanP.length) {
        let a = cleanP[i];
        let b = (i+1 < cleanP.length) ? cleanP[i+1] : 'X';
        if(a === b) {
            digrams.push(a + 'X');
            i++;
        } else {
            digrams.push(a + b);
            i+=2;
        }
    }
    // si dernier digramme seul (impair) on ajoute X
    if(digrams.length && digrams[digrams.length-1].length === 1) digrams[digrams.length-1] += 'X';
    
    let matrix = buildPlayfairMatrix(key);
    let cipher = "";
    for(let pair of digrams) {
        let [r1,c1] = findPosition(matrix, pair[0]);
        let [r2,c2] = findPosition(matrix, pair[1]);
        if(r1 === r2) {
            cipher += matrix[r1][(c1+1)%5] + matrix[r2][(c2+1)%5];
        } else if(c1 === c2) {
            cipher += matrix[(r1+1)%5][c1] + matrix[(r2+1)%5][c2];
        } else {
            cipher += matrix[r1][c2] + matrix[r2][c1];
        }
    }
    return cipher;
}

// César (chiffre avec clé numérique)
function caesarEncrypt(text, shiftNum) {
    if(!text) return "";
    let cleaned = cleanTextForCipher(text);
    let result = "";
    for(let ch of cleaned) {
        let code = ch.charCodeAt(0) - 65;
        let shifted = (code + shiftNum) % 26;
        result += String.fromCharCode(shifted + 65);
    }
    return result;
}

// Vigenère standard
function vigenereEncrypt(text, keyword) {
    if(!text) return "";
    let cleaned = cleanTextForCipher(text);
    if(cleaned.length === 0) return "";
    let keyRaw = keyword.toUpperCase().replace(/[^A-Z]/g, '');
    if(keyRaw.length === 0) keyRaw = "A";
    let extendedKey = "";
    for(let i=0; i<cleaned.length; i++) {
        extendedKey += keyRaw[i % keyRaw.length];
    }
    let result = "";
    for(let i=0; i<cleaned.length; i++) {
        let p = cleaned.charCodeAt(i) - 65;
        let k = extendedKey.charCodeAt(i) - 65;
        let c = (p + k) % 26;
        result += String.fromCharCode(c + 65);
    }
    return result;
}

// Autokey (Vigenère avec clé + texte clair)
function autokeyEncrypt(text, initKey) {
    let cleaned = cleanTextForCipher(text);
    if(cleaned.length === 0) return "";
    let keySeed = initKey.toUpperCase().replace(/[^A-Z]/g, '');
    if(keySeed.length === 0) keySeed = "A";
    let keystream = keySeed.split('');
    // ajouter le texte clair (sauf premier bloc)
    for(let i=0; i<cleaned.length - keySeed.length; i++) {
        keystream.push(cleaned[i]);
    }
    let result = "";
    for(let i=0; i<cleaned.length; i++) {
        let p = cleaned.charCodeAt(i) - 65;
        let k = keystream[i].charCodeAt(0) - 65;
        let c = (p + k) % 26;
        result += String.fromCharCode(c + 65);
    }
    return result;
}

// Orchestrateur principal
function encrypt() {
    let message = document.getElementById('message').value;
    let algo = document.getElementById('algo').value;
    let keyRaw = document.getElementById('key').value;
    let resultField = document.getElementById('result');

    if (!message.trim()) {
        resultField.value = "⚠️ Veuillez entrer un message à chiffrer.";
        return;
    }

    let output = "";
    try {
        switch(algo) {
            case 'cesar': {
                let shift = parseInt(keyRaw, 10);
                if (isNaN(shift)) shift = 3;
                shift = ((shift % 26) + 26) % 26;
                output = caesarEncrypt(message, shift);
                break;
            }
            case 'vigenere': {
                if (!keyRaw.trim()) {
                    resultField.value = "❌ Pour Vigenère, fournissez une clé alphabétique.";
                    return;
                }
                output = vigenereEncrypt(message, keyRaw);
                break;
            }
            case 'autokey': {
                if (!keyRaw.trim()) {
                    resultField.value = "❌ Autokey nécessite une clé initiale (mot).";
                    return;
                }
                output = autokeyEncrypt(message, keyRaw);
                break;
            }
            case 'playfair': {
                if (!keyRaw.trim()) {
                    resultField.value = "❌ Playfair nécessite une clé (mot).";
                    return;
                }
                let prepared = preparePlayfairText(message);
                if(prepared.length === 0) {
                    resultField.value = "❌ Aucune lettre valide pour Playfair.";
                    return;
                }
                output = playfairEncrypt(message, keyRaw);
                break;
            }
            default: output = "Algorithme non reconnu";
        }
        if(output === "") output = "(aucun résultat)";
        resultField.value = output;
    } catch(e) {
        console.error(e);
        resultField.value = "⚠️ Erreur lors du chiffrement. Vérifiez la clé.";
    }
}

function copyToClipboard() {
    let resultText = document.getElementById('result');
    if(!resultText.value.trim()) {
        alert("Rien à copier.");
        return;
    }
    resultText.select();
    document.execCommand('copy');
    // feedback visuel
    let copyBtn = document.querySelector('.copy-btn');
    let originalText = copyBtn.innerHTML;
    copyBtn.innerHTML = '<i class="bi bi-check-lg"></i> Copié !';
    setTimeout(() => {
        copyBtn.innerHTML = originalText;
    }, 1500);
}

// update hint en fonction de l'algo sélectionné
function updateHint() {
    let algo = document.getElementById('algo').value;
    let hintDiv = document.getElementById('algoHint');
    if(algo === 'cesar') hintDiv.innerHTML = '<i class="bi bi-info-circle-fill"></i> César : décalage numérique (ex: 3, 7, 12)';
    else if(algo === 'vigenere') hintDiv.innerHTML = '<i class="bi bi-info-circle-fill"></i> Vigenère : mot-clé alphabétique (ex: CLE, SECRET)';
    else if(algo === 'autokey') hintDiv.innerHTML = '<i class="bi bi-info-circle-fill"></i> Autokey : clé initiale (ex: AUTOKEY) → texte clair complète';
    else hintDiv.innerHTML = '<i class="bi bi-info-circle-fill"></i> Playfair : mot-clé pour matrice 5x5 (J=I, supprime doublons)';
}

document.getElementById('algo').addEventListener('change', updateHint);
// initial hint
updateHint();

// event Enter key sur champ key? optionnel, mais on garde simplicité
// ajout d'un raccourci pour executer (Ctrl+Enter)
let msgTextarea = document.getElementById('message');
msgTextarea.addEventListener('keydown', (e) => {
    if((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        encrypt();
    }
});

// petit exemple de message par défaut pour montrer la qualité pro
window.addEventListener('DOMContentLoaded', () => {
    // placeholder dynamique élégant
    let defaultMsg = "Bonjour, voici un message ultra confidentiel.\nEssayez les algorithmes classiques !";
    document.getElementById('message').value = defaultMsg;
    document.getElementById('key').value = "SKYBLUE";
    encrypt(); // afficher un premier résultat
});
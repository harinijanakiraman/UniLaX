
let originalTexts = [];

let isTranslating = false;

let selectedText = "";

const BATCH_SIZE = 8;
const MAX_RETRIES = 2;

const excludedTags = [
    "SCRIPT",
    "STYLE",
    "NOSCRIPT",
    "CODE",
    "PRE",
    "TEXTAREA",
    "INPUT",
    "SVG"
];


// ======================================
// 1. SAVE SELECTED TEXT
// ======================================

function saveSelection() {

    const selection = window.getSelection();

    if (!selection) return;

    const text = selection.toString().trim();

    if (text.length > 0) {
        selectedText = text;
    }

}

document.addEventListener("mouseup", saveSelection);

document.addEventListener("keyup", saveSelection);

document.addEventListener("selectionchange", saveSelection);


// ======================================
// 2. GET WEBPAGE TEXT NODES
// ======================================

function getTextNodes() {

    const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT
    );

    const nodes = [];

    let node;

    while (node = walker.nextNode()) {

        const parent = node.parentElement;

        if (!parent) continue;

        if (excludedTags.includes(parent.tagName)) {
            continue;
        }

        if (
            parent.closest(
                "script, style, noscript, code, pre, textarea, input, svg, [contenteditable=true], [aria-hidden=true]"
            )
        ) {
            continue;
        }

        const style = window.getComputedStyle(parent);

        if (
            !parent.getClientRects().length ||
            style.display === "none" ||
            style.visibility === "hidden"
        ) {
            continue;
        }

        const text = node.nodeValue.trim();

        if (text.length < 2) continue;

        if (text.length > 1200) continue;

        nodes.push(node);

    }

    return nodes;

}


// ======================================
// 3. SEND TRANSLATION REQUEST
// ======================================

function sendTranslation(texts, targetLanguage) {

    return new Promise((resolve, reject) => {

        chrome.runtime.sendMessage(

            {
                type: "TRANSLATE_BATCH",
                texts,
                targetLanguage
            },

            response => {

                if (chrome.runtime.lastError) {

                    reject(
                        new Error(chrome.runtime.lastError.message)
                    );

                    return;

                }

                if (!response || !response.success) {

                    reject(
                        new Error(
                            response?.error || "Translation failed."
                        )
                    );

                    return;

                }

                resolve(response.translations);

            }

        );

    });

}


// ======================================
// 4. RETRY FAILED TRANSLATIONS
// ======================================

async function translateWithRetry(texts, targetLanguage) {

    let lastError;

    for (
        let attempt = 0;
        attempt <= MAX_RETRIES;
        attempt++
    ) {

        try {

            return await sendTranslation(
                texts,
                targetLanguage
            );

        } catch (error) {

            lastError = error;

            if (attempt < MAX_RETRIES) {

                const delay = 1000 * Math.pow(2, attempt);

                await new Promise(resolve =>
                    setTimeout(resolve, delay)
                );

            }

        }

    }

    throw lastError;

}


// ======================================
// 5. FULL PAGE TRANSLATION
// ======================================

async function translatePage(targetLanguage) {

    if (isTranslating) {

        throw new Error(
            "Translation is already in progress."
        );

    }

    if (!document.body) {

        throw new Error(
            "Webpage content is unavailable."
        );

    }

    isTranslating = true;

    try {

        // Restore previous translation

        if (originalTexts.length > 0) {
            restorePage();
        }

        const nodes = getTextNodes();

        if (nodes.length === 0) {

            throw new Error(
                "No translatable text found."
            );

        }

        // Save original content

        originalTexts = nodes.map(node => ({

            node,

            original: node.nodeValue,

            translated: false

        }));

        let translatedCount = 0;

        let failedBatches = 0;

        const totalBatches = Math.ceil(
            originalTexts.length / BATCH_SIZE
        );

        // Process batches

        for (
            let i = 0;
            i < originalTexts.length;
            i += BATCH_SIZE
        ) {

            const batch = originalTexts.slice(
                i,
                i + BATCH_SIZE
            );

            const texts = batch.map(item =>
                item.original
            );

            try {

                const translations = await translateWithRetry(
                    texts,
                    targetLanguage
                );

                if (
                    !Array.isArray(translations) ||
                    translations.length !== batch.length ||
                    translations.some(
                        item => typeof item !== "string"
                    )
                ) {

                    throw new Error(
                        "Invalid translation response."
                    );

                }

                batch.forEach((item, index) => {

                    if (item.node.isConnected) {

                        item.node.nodeValue =
                            translations[index];

                        item.translated = true;

                        translatedCount++;

                    }

                });

            } catch (error) {

                console.error(
                    "UniLaX batch error:",
                    error
                );

                failedBatches++;

            }

        }

        return {

            success: translatedCount > 0,

            partial: failedBatches > 0,

            translatedCount,

            totalCount: originalTexts.length,

            failedBatches,

            totalBatches,

            message: failedBatches > 0
                ? "Translation partially completed."
                : "Translation completed successfully."

        };

    } finally {

        isTranslating = false;

    }

}


// ======================================
// 6. RESTORE ORIGINAL WEBPAGE
// ======================================

function restorePage() {

    originalTexts.forEach(item => {

        if (
            item.node.isConnected &&
            item.translated
        ) {

            item.node.nodeValue = item.original;

        }

    });

    originalTexts = [];

    return {

        success: true,

        message: "Original webpage restored."

    };

}


// ======================================
// 7. TRANSLATE SELECTED TEXT
// ======================================

async function translateSelectedText(targetLanguage) {

    const textToTranslate = selectedText.trim();

    if (!textToTranslate) {

        throw new Error(
            "Please select a sentence or paragraph first."
        );

    }

    if (textToTranslate.length > 1200) {

        throw new Error(
            "Selected text is too long. Please select a shorter paragraph."
        );

    }

    const translations = await translateWithRetry(

        [textToTranslate],

        targetLanguage

    );

    if (
        !Array.isArray(translations) ||
        typeof translations[0] !== "string" ||
        !translations[0].trim()
    ) {

        throw new Error(
            "Unable to translate selected text."
        );

    }

    showTranslationPopup(
        textToTranslate,
        translations[0]
    );

    return {

        success: true,

        message: "Selected text translated successfully."

    };

}


// ======================================
// 8. DISPLAY TRANSLATION POPUP
// ======================================

function showTranslationPopup(original, translated) {

    const existing = document.getElementById(
        "unilax-translation-popup"
    );

    if (existing) {
        existing.remove();
    }

    const popup = document.createElement("div");

    popup.id = "unilax-translation-popup";

    popup.style.cssText = `
        position: fixed;
        bottom: 25px;
        right: 25px;
        width: 340px;
        max-width: calc(100vw - 30px);
        max-height: 350px;
        overflow-y: auto;
        background: #151525;
        color: white;
        padding: 20px;
        border-radius: 14px;
        border: 1px solid #7c3aed;
        box-shadow: 0 8px 30px rgba(0,0,0,0.4);
        z-index: 2147483647;
        font-family: Arial, sans-serif;
    `;

    const heading = document.createElement("h3");

    heading.textContent = "UniLaX Translation";

    heading.style.cssText = `
        color: #c4b5fd;
        margin-bottom: 12px;
        font-size: 16px;
    `;

    const originalLabel = document.createElement("p");

    originalLabel.textContent = "Original Text";

    originalLabel.style.cssText = `
        font-size: 11px;
        color: #a1a1aa;
        margin-bottom: 5px;
    `;

    const originalText = document.createElement("p");

    originalText.textContent = original;

    originalText.style.cssText = `
        font-size: 12px;
        color: #a1a1aa;
        margin-bottom: 15px;
        line-height: 1.5;
        overflow-wrap: anywhere;
    `;

    const translatedLabel = document.createElement("p");

    translatedLabel.textContent = "Translated Text";

    translatedLabel.style.cssText = `
        font-size: 11px;
        color: #c4b5fd;
        margin-bottom: 5px;
    `;

    const translatedText = document.createElement("p");

    translatedText.textContent = translated;

    translatedText.style.cssText = `
        font-size: 14px;
        line-height: 1.6;
        overflow-wrap: anywhere;
    `;

    const closeButton = document.createElement("button");

    closeButton.textContent = "Close";

    closeButton.style.cssText = `
        margin-top: 15px;
        padding: 9px 15px;
        background: #7c3aed;
        color: white;
        border: none;
        border-radius: 7px;
        cursor: pointer;
    `;

    closeButton.addEventListener("click", () => {

        popup.remove();

    });

    popup.append(

        heading,

        originalLabel,

        originalText,

        translatedLabel,

        translatedText,

        closeButton

    );

    document.body.appendChild(popup);

}


// ======================================
// 9. HANDLE EXTENSION MESSAGES
// ======================================

chrome.runtime.onMessage.addListener(

    (message, sender, sendResponse) => {

        // Full page translation

        if (message.type === "TRANSLATE_PAGE") {

            translatePage(message.targetLanguage)

                .then(result => {

                    sendResponse(result);

                })

                .catch(error => {

                    sendResponse({

                        success: false,

                        error: error.message

                    });

                });

            return true;

        }


        // Selected text translation

        if (message.type === "TRANSLATE_SELECTED") {

            translateSelectedText(message.targetLanguage)

                .then(result => {

                    sendResponse(result);

                })

                .catch(error => {

                    sendResponse({

                        success: false,

                        error: error.message

                    });

                });

            return true;

        }


        // Restore original webpage

        if (message.type === "RESTORE_PAGE") {

            sendResponse(restorePage());

            return true;

        }

    }

);

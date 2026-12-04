const language = document.getElementById("language");

const translateBtn = document.getElementById("translateBtn");

const selectedBtn = document.getElementById("selectedBtn");

const restoreBtn = document.getElementById("restoreBtn");

const message = document.getElementById("message");


chrome.storage.sync.get(
    ["targetLanguage"],
    result => {
        if (result.targetLanguage) {
            language.value = result.targetLanguage;
        }
    }
);


language.addEventListener("change", () => {

    chrome.storage.sync.set({
        targetLanguage: language.value
    });

});


function getActiveTab() {

    return chrome.tabs.query({
        active: true,
        currentWindow: true
    });

}


// FULL PAGE TRANSLATION

translateBtn.addEventListener("click", async () => {

    message.textContent = "Translating entire webpage...";

    translateBtn.disabled = true;

    try {

        const [tab] = await getActiveTab();

        const result = await chrome.tabs.sendMessage(
            tab.id,
            {
                type: "TRANSLATE_PAGE",
                targetLanguage: language.value
            }
        );

        if (!result || !result.success) {
            throw new Error(
                result?.error || "Translation failed."
            );
        }

        message.textContent =
            `Translated ${result.translatedCount} text items.`;

    } catch (error) {

        message.textContent = error.message;

    }

    translateBtn.disabled = false;

});


// SELECTED TEXT TRANSLATION

selectedBtn.addEventListener("click", async () => {

    message.textContent = "Translating selected text...";

    selectedBtn.disabled = true;

    try {

        const [tab] = await getActiveTab();

        const result = await chrome.tabs.sendMessage(
            tab.id,
            {
                type: "TRANSLATE_SELECTED",
                targetLanguage: language.value
            }
        );

        if (!result || !result.success) {

            throw new Error(
                result?.error || "Select some text first."
            );

        }

        message.textContent =
            "Selected text translated successfully.";

    } catch (error) {

        message.textContent = error.message;

    }

    selectedBtn.disabled = false;

});


// RESTORE ORIGINAL

restoreBtn.addEventListener("click", async () => {

    try {

        const [tab] = await getActiveTab();

        const result = await chrome.tabs.sendMessage(
            tab.id,
            {
                type: "RESTORE_PAGE"
            }
        );

        message.textContent = result.message;

    } catch (error) {

        message.textContent =
            "Unable to restore this webpage.";

    }

});
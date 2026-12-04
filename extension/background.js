const API_URL =
    "https://unilax-api.unilax.workers.dev/translate";

const REQUEST_TIMEOUT = 55000;


chrome.runtime.onMessage.addListener(

    (message, sender, sendResponse) => {

        if (message.type !== "TRANSLATE_BATCH") {
            return;
        }

        // Validate request

        if (
            !Array.isArray(message.texts) ||
            message.texts.length === 0 ||
            message.texts.length > 12 ||
            !message.targetLanguage
        ) {

            sendResponse({

                success: false,

                error: "Invalid translation request."

            });

            return;

        }

        const controller = new AbortController();

        const timeout = setTimeout(() => {

            controller.abort();

        }, REQUEST_TIMEOUT);


        fetch(API_URL, {

            method: "POST",

            headers: {

                "Content-Type": "application/json"

            },

            body: JSON.stringify({

                texts: message.texts,

                targetLanguage: message.targetLanguage

            }),

            signal: controller.signal

        })

        .then(async response => {

            let data;

            try {

                data = await response.json();

            } catch {

                throw new Error(
                    "Invalid response from translation server."
                );

            }

            if (!response.ok) {

                throw new Error(
                    data.error || "Translation API failed."
                );

            }

            if (
                !data.success ||
                !Array.isArray(data.translations) ||
                data.translations.length !== message.texts.length ||
                data.translations.some(
                    item => typeof item !== "string"
                )
            ) {

                throw new Error(
                    data.error || "Invalid translation response."
                );

            }

            sendResponse(data);

        })

        .catch(error => {

            console.error(
                "UniLaX Translation Error:",
                error
            );

            sendResponse({

                success: false,

                error: error.name === "AbortError"
                    ? "Translation request timed out."
                    : error.message

            });

        })

        .finally(() => {

            clearTimeout(timeout);

        });


        return true;

    }

);
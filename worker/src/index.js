const corsHeaders = {

    "Access-Control-Allow-Origin": "*",

    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",

    "Access-Control-Allow-Headers": "Content-Type"

};


function response(data, status = 200) {

    return new Response(

        JSON.stringify(data),

        {

            status,

            headers: {

                ...corsHeaders,

                "Content-Type": "application/json"

            }

        }

    );

}


export default {

    async fetch(request, env) {

        const url = new URL(request.url);


        // CORS

        if (request.method === "OPTIONS") {

            return new Response(null, {

                status: 204,

                headers: corsHeaders

            });

        }


        // Health check

        if (url.pathname === "/") {

            return response({

                name: "UniLaX API",

                status: "online",

                version: "1.1.0"

            });

        }


        if (url.pathname !== "/translate") {

            return response({

                error: "Endpoint not found"

            }, 404);

        }


        if (request.method !== "POST") {

            return response({

                error: "POST method required"

            }, 405);

        }


        try {

            const body = await request.json();

            const texts = body.texts;

            const targetLanguage = body.targetLanguage;


            // Validate text array

            if (

                !Array.isArray(texts) ||

                texts.length === 0 ||

                texts.length > 12

            ) {

                return response({

                    error: "Send between 1 and 12 text items."

                }, 400);

            }


            // Validate language

            if (

                typeof targetLanguage !== "string" ||

                !targetLanguage.trim() ||

                targetLanguage.length > 50

            ) {

                return response({

                    error: "Invalid target language."

                }, 400);

            }


            // Validate text

            if (

                texts.some(text =>

                    typeof text !== "string" ||

                    text.length > 1200

                )

            ) {

                return response({

                    error: "Invalid or oversized text."

                }, 400);

            }


            // API key

            if (!env.GEMINI_API_KEY) {

                return response({

                    error: "Translation service is not configured."

                }, 500);

            }


            const prompt = `

You are UniLaX, a professional multilingual translator.

Translate every supplied text into ${targetLanguage}.

Rules:

1. Automatically identify the source language.
2. Preserve the original meaning.
3. Preserve names, numbers and URLs.
4. Do not summarize.
5. Do not explain.
6. Maintain the exact number and order of items.
7. Translate naturally.
8. Return valid JSON only.

Input:

${JSON.stringify(texts)}

Required JSON format:

{
    "translations": [
        "translated text 1",
        "translated text 2"
    ]
}

`;


            // Gemini API request

            const apiResponse = await fetch(

                "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent",

                {

                    method: "POST",

                    headers: {

                        "Content-Type": "application/json",

                        "x-goog-api-key": env.GEMINI_API_KEY

                    },

                    body: JSON.stringify({

                        contents: [

                            {

                                parts: [

                                    {

                                        text: prompt

                                    }

                                ]

                            }

                        ],

                        generationConfig: {

                            temperature: 0.2,

                            responseMimeType: "application/json",

                            maxOutputTokens: 4096

                        }

                    })

                }

            );


            const result = await apiResponse.json();


            // Gemini errors

            if (!apiResponse.ok) {

                console.error(

                    "Gemini API Error:",

                    result

                );

                return response({

                    error:
                        result.error?.message ||
                        "AI translation service failed."

                }, 502);

            }


            // Extract generated text

            const generatedText =

                result.candidates?.[0]?.content?.parts?.[0]?.text;


            if (!generatedText) {

                console.error(
                    "Gemini returned no text:",
                    result
                );

                return response({

                    error: "No translation received from AI."

                }, 502);

            }


            // Parse JSON

            let parsed;

            try {

                parsed = JSON.parse(generatedText);

            } catch {

                console.error(
                    "Invalid Gemini JSON:",
                    generatedText
                );

                return response({

                    error: "AI returned invalid translation data."

                }, 502);

            }


            // Validate translations

            if (

                !Array.isArray(parsed.translations) ||

                parsed.translations.length !== texts.length ||

                parsed.translations.some(

                    item => typeof item !== "string"

                )

            ) {

                return response({

                    error: "Incomplete translation response."

                }, 502);

            }


            // Successful response

            return response({

                success: true,

                translations: parsed.translations

            });


        } catch (error) {

            console.error(

                "UniLaX Worker Error:",

                error

            );

            return response({

                error: "Internal server error."

            }, 500);

        }

    }

};
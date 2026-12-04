# 🌐 UniLaX – Universal Language Exchange

**Breaking language barriers with intelligent webpage translation.**

UniLaX is a browser-based translation extension designed to make multilingual web browsing easier. It allows users to translate entire webpages or selectively translate individual sentences and paragraphs into their preferred language.

## ✨ Features

- **Full-Page Translation:** Translate webpage content into a selected language.
- **Selected Text Translation:** Translate specific sentences or paragraphs without changing the rest of the webpage.
- **Multiple Language Support:** Supports English, Tamil, Hindi, Spanish, French, German, Japanese, Korean, Chinese, Arabic, Portuguese, Italian and Russian.
- **Translation Popup:** View selected-text translations in a floating popup.
- **Restore Original:** Return translated webpage content to its original language.
- **Batch Processing:** Process webpage text in manageable batches.
- **Error Handling:** Includes retry mechanisms for failed translation requests.

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| Browser Extension | Chrome Extension Manifest V3 |
| Backend | Cloudflare Workers |
| Communication | REST API |
| Translation Processing | Translation API |
| Version Control | Git and GitHub |

## 🏗️ Architecture

UniLaX follows a browser-extension architecture.

1. The user selects a target language.
2. The extension extracts webpage text or captures selected text.
3. The content script communicates with the background service worker.
4. The background service worker sends requests to the Cloudflare Workers API.
5. The translation service processes the submitted text.
6. The translated content is returned to the extension.
7. The extension displays the translation on the webpage.

## 📂 Project Structure

```text
UniLaX/
│
├── manifest.json
├── popup.html
├── popup.css
├── popup.js
├── content.js
├── background.js
├── README.md
└── icons/
```

## 🚀 Installation

### Install from Source

1. Clone or download this repository.
2. Open Google Chrome.
3. Navigate to `chrome://extensions`.
4. Enable **Developer mode**.
5. Select **Load unpacked**.
6. Choose the downloaded UniLaX project folder.
7. The UniLaX extension will appear in your browser.

## 📖 How to Use

### Full-Page Translation

1. Open any supported webpage.
2. Click the UniLaX extension icon.
3. Select your preferred target language.
4. Click **Translate Entire Page**.
5. The webpage content will be translated.

### Selected Text Translation

1. Select a sentence or paragraph on a webpage.
2. Open the UniLaX extension.
3. Select your target language.
4. Click **Translate Selected Text**.
5. View the translation in the floating popup.

### Restore Original Content

Click **Restore Original** to restore the original webpage text after full-page translation.

## 🔗 Backend API

UniLaX communicates with a Cloudflare Workers endpoint for translation processing.

The extension currently uses:

```text
POST /translate
```

The request contains:

```json
{
  "texts": ["Text to translate"],
  "targetLanguage": "Tamil"
}
```

The backend returns translated text to the extension.

## 🔮 Future Enhancements

- Support for additional languages.
- Improved dynamic webpage translation.
- Translation history.
- Improved translation accuracy and context preservation.
- Public Chrome Web Store distribution.
- Additional browser compatibility.

## 🤝 Contributions

Contributions, suggestions and feedback are welcome.

## 📄 License

A license will be added before public distribution.

---

**UniLaX – Making the web understandable in every language.**

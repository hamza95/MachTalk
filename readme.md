# WhatsApp Web Translator

**WhatsApp Web Translator** is a script that adds an **AI-powered contextual translator** to WhatsApp Web.

## ✨ Features
- **Contextual AI Translation**: Uses OpenAI's `gpt-4.1-nano` model.
- **Multiple Alternatives**: Provides 2–3 translation options with explanations.
- **Keyboard Shortcuts**:  
  - **Ctrl+A** → Translate selected text.  
  - **Ctrl+K** → Translate selected text or entire message.
- **Translation Buttons**: Adds a **🌐 button** to each message.
- **Overlay Interface**: Shows translations in a floating window with one-click insertion.

## 🚀 Installation
1. Add the script to your project.
2. Get an [OpenAI API Key](https://platform.openai.com/account/api-keys) and set `OPENAI_API_KEY` in the script.
3. Open [WhatsApp Web](https://web.whatsapp.com) and the script will run automatically.

## 🖱️ How to Use
- **Click the 🌐 button** to translate a message.
- **Ctrl+A** → Translate selected text.
- **Ctrl+K** → Translate selection or full message.

## ⚙️ Configuration
- Ajusta el modelo desde `TranslationService` (ver `src/infra/translation/openai-adapter.js`).
- Customize overlay and button styles via embedded CSS.

## 🛠️ Built With
- **OpenAI API**
- **Vanilla JavaScript**
- **MutationObserver** for DOM monitoring

## 📌 Roadmap
- Inline translations under messages.
- Translation history.
- Multi-language support.
- Dark mode for the overlay.

## 🧑‍💻 Desarrollo

El proyecto ahora utiliza una arquitectura por capas (dominio → aplicación → infraestructura → interfaz). Los servicios se resuelven vía contenedor (`window.WAT.resolve(...)`).

### Ejecutar tests

```bash
npm install   # solo la primera vez
npm test
```

Los tests (`node --test`) cubren las capas de dominio, servicios de autenticación/traducción y utilidades de storage.

### Flujo de trabajo

```bash
git checkout -b feature/your-feature
git commit -m "feat: describe your feature"
git push origin feature/your-feature
```
Luego abre un Pull Request.

## 📜 License
MIT License.

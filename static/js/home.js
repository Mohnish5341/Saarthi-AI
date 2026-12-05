document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("homeSearchForm");
    const input = document.getElementById("homeInput");
    if (!form || !input) {
        return;
    }
    form.addEventListener("submit", (event) => {
        event.preventDefault();
        const prompt = input.value.trim();
        if (!prompt) {
            return;
        }
        /*
         * For now, send the user to AI Assistant.
         *
         * Later this can become:
         * /ai-assistant?q=...
         *
         * and Flask can pass the query to
         * your LangGraph agent.
         */
        window.location.href =
            "/ai-assistant?q=" +
            encodeURIComponent(prompt);
    });
});
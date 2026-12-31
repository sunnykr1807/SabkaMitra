(() => {
    const storageKey = "sabkamitra-theme";
    const themeButtons = () => document.querySelectorAll("#themeToggle, #pageThemeToggle");
    const mobileThemeButton = () => document.getElementById("mobileThemeToggle");

    function applyTheme(theme) {
        const normalizedTheme = theme === "dark" ? "dark" : "light";
        document.documentElement.dataset.theme = normalizedTheme;

        if (document.body) {
            document.body.dataset.theme = normalizedTheme;
        }

        const themeColor = document.querySelector('meta[name="theme-color"]');
        if (themeColor) {
            themeColor.content = normalizedTheme === "dark" ? "#101522" : "#f7f8fc";
        }

        themeButtons().forEach(button => {
            const icon = button.querySelector("i");
            const text = button.querySelector("span");
            if (icon) {
                icon.className = normalizedTheme === "dark"
                    ? "bi bi-sun"
                    : "bi bi-moon-stars";
            }
            if (text) {
                text.textContent = normalizedTheme === "dark" ? "Light mode" : "Dark mode";
            }
        });

        const mobileButton = mobileThemeButton();
        if (mobileButton) {
            const icon = mobileButton.querySelector("i");
            if (icon) {
                icon.className = normalizedTheme === "dark"
                    ? "bi bi-sun"
                    : "bi bi-moon-stars";
            }
        }

    }

    function toggleTheme() {
        const currentTheme = document.body?.dataset.theme ||
            document.documentElement.dataset.theme;
        const nextTheme = currentTheme === "dark" ? "light" : "dark";
        localStorage.setItem(storageKey, nextTheme);
        applyTheme(nextTheme);
    }

    applyTheme(localStorage.getItem(storageKey));

    document.addEventListener("DOMContentLoaded", () => {
        applyTheme(localStorage.getItem(storageKey));
        document.getElementById("pageThemeToggle")?.addEventListener("click", toggleTheme);
    });

    window.addEventListener("storage", event => {
        if (event.key === storageKey) {
            applyTheme(event.newValue);
        }
    });
})();

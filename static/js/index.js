document.addEventListener("DOMContentLoaded", () => {

    const sidebar = document.getElementById("sidebar");
    const hamburger = document.getElementById("hamb");

    if (!sidebar || !hamburger) {
        return;
    }


    hamburger.addEventListener("click", () => {

        sidebar.classList.toggle("open");

    });


});